import { z } from 'zod';
import { appLogger } from '../logger';
import { problemResponse, clientIp, tooManyRequests } from './http';
import type { RateLimiter } from './rate-limiter';
import type { TurnstileCheck, TurnstileOutcome, TurnstileVerifier } from './turnstile';

// SEC-25: anti-bot check on account creation, enforced on the server before Better Auth sees the request.
// The widget token travels in a header so that the Better Auth body contract stays untouched.
export const TURNSTILE_HEADER = 'x-turnstile-token';
const SIGN_UP_PATH = '/sign-up/email';
const SIGN_UPS_PER_IP = { max: 10, windowMs: 3_600_000 };

/**
 * Cloudflare's documented dummy secrets (always pass / always fail / token spent) start with 1x, 2x or 3x and
 * 31 zeros. They exist for local development; accepted on a public https deployment they would switch the check off.
 */
export function isCloudflareTestSecret(secret: string): boolean {
  return /^[123]x0{28,}/u.test(secret);
}

// NODE_ENV read through a schema. Only 'development' and 'test' are non-production: an unset, mistyped or
// unknown value (staging, prod…) gets the strict rules, never the lenient ones.
const RuntimeEnv = z.object({ NODE_ENV: z.string().optional() });

export function isProductionRuntime(env: unknown = process.env): boolean {
  const parsed = RuntimeEnv.safeParse(env);
  const mode = parsed.success ? parsed.data.NODE_ENV : undefined;
  return mode !== 'development' && mode !== 'test';
}

/**
 * Verifier for the sign-up check, or null when none can be trusted: no secret, or a dummy secret on https or in
 * production. Null is not a bypass: the guard then refuses every sign-up (503) instead of letting bots through.
 */
export function signupVerifier<V>(
  secret: string | undefined,
  appUrl: string,
  create: (secret: string) => V,
  production: boolean = isProductionRuntime(),
): V | null {
  if (secret === undefined || secret.trim() === '') return null;
  if ((production || appUrl.startsWith('https://')) && isCloudflareTestSecret(secret)) return null;
  return create(secret);
}

export interface SignupGuardEvent {
  readonly event:
    'signup_rate_limiter_failed' | 'signup_client_ip_unresolved' | 'signup_turnstile_unavailable';
  readonly reason?: string;
}

export interface SignupGuardDeps {
  /** Three-way check preferred: a boolean verifier cannot tell a Cloudflare outage from a bot. */
  readonly verify: TurnstileCheck | TurnstileVerifier | null;
  readonly limiter: RateLimiter;
  readonly trustedProxyHops: number;
  /** Defaults to NODE_ENV (unknown values count as production). */
  readonly production?: boolean;
  /** Operator log; defaults to the application logger at error level. */
  readonly log?: (entry: SignupGuardEvent) => void;
}

const describe = (cause: unknown): string =>
  cause instanceof Error ? `${cause.name}: ${cause.message}`.slice(0, 200) : 'unknown error';

const outcomeOf = (answer: boolean | TurnstileOutcome): TurnstileOutcome =>
  answer === true ? 'passed' : answer === false ? 'rejected' : answer;

/** Wraps the Better Auth handler: POST /sign-up/email needs a valid Turnstile token, other paths pass through. */
export function turnstileSignup(
  handler: (request: Request) => Promise<Response>,
  deps: SignupGuardDeps,
) {
  const production = deps.production ?? isProductionRuntime();
  const log =
    deps.log ??
    ((entry: SignupGuardEvent) => {
      appLogger().error(entry);
    });
  return async (request: Request): Promise<Response> => {
    // Case and trailing slashes are normalised so that a variant spelling cannot dodge the check.
    const path = new URL(request.url).pathname.toLowerCase().replace(/\/+$/u, '');
    if (!path.endsWith(SIGN_UP_PATH)) return handler(request);
    const ip = clientIp(request, deps.trustedProxyHops);
    // In production every visitor sharing one 'unknown' bucket would let one bot lock sign-up for all:
    // an address that cannot be resolved is a deployment error (TRUSTED_PROXY_HOPS), refused loudly.
    if (ip === null && production) {
      log({
        event: 'signup_client_ip_unresolved',
        reason: `hops=${String(deps.trustedProxyHops)}`,
      });
      return problemResponse(
        request,
        503,
        'CLIENT_IP_UNRESOLVED',
        'sign-up is closed: client address unknown',
      );
    }
    // Before the verification call, so that a flood costs neither Cloudflare calls nor rows.
    let wait: number;
    try {
      wait = await deps.limiter.hit([
        { key: `sign-up:${ip ?? 'unknown'}`, limit: SIGN_UPS_PER_IP },
      ]);
    } catch (cause) {
      log({ event: 'signup_rate_limiter_failed', reason: describe(cause) });
      return problemResponse(
        request,
        503,
        'SIGNUP_GUARD_UNAVAILABLE',
        'sign-up is temporarily closed',
      );
    }
    if (wait > 0) return tooManyRequests(request, wait);
    if (deps.verify === null) {
      return problemResponse(
        request,
        503,
        'TURNSTILE_NOT_CONFIGURED',
        'sign-up is closed: anti-bot check not configured',
      );
    }
    const token = request.headers.get(TURNSTILE_HEADER) ?? '';
    const outcome = outcomeOf(await deps.verify(token, ip));
    if (outcome === 'unavailable') {
      log({ event: 'signup_turnstile_unavailable' });
      return problemResponse(request, 503, 'TURNSTILE_UNAVAILABLE', 'anti-bot check unavailable');
    }
    if (outcome !== 'passed') {
      return problemResponse(request, 403, 'TURNSTILE_FAILED', 'anti-bot check failed');
    }
    return handler(request);
  };
}
