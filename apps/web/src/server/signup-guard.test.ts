import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { RateLimiter } from './rate-limiter';
import {
  isCloudflareTestSecret,
  isProductionRuntime,
  type SignupGuardEvent,
  signupVerifier,
  TURNSTILE_HEADER,
  turnstileSignup,
} from './signup-guard';
import type { TurnstileCheck, TurnstileVerifier } from './turnstile';

const codeOf = async (response: Response): Promise<string> =>
  z.object({ code: z.string() }).parse(await response.json()).code;

const UPSTREAM = 'upstream reached';
const upstream = (calls: string[]) => (request: Request) => {
  calls.push(new URL(request.url).pathname);
  return Promise.resolve(new Response(UPSTREAM));
};
const limiterOf = (wait: number): RateLimiter => ({ hit: () => Promise.resolve(wait) });
const accept: TurnstileVerifier = (token) => Promise.resolve(token === 'good');

const signUp = (headers: Record<string, string> = {}, path = '/api/auth/sign-up/email') =>
  new Request(`http://localhost:3000${path}`, { method: 'POST', headers, body: '{}' });

function guard(verify: TurnstileVerifier | null, wait = 0) {
  const calls: string[] = [];
  const handler = turnstileSignup(upstream(calls), {
    verify,
    limiter: limiterOf(wait),
    trustedProxyHops: 0,
  });
  return { handler, calls };
}

describe('Turnstile on sign-up (SEC-25)', () => {
  it('lets a valid token through to Better Auth', async () => {
    const { handler, calls } = guard(accept);
    const response = await handler(signUp({ [TURNSTILE_HEADER]: 'good' }));
    expect(await response.text()).toBe(UPSTREAM);
    expect(calls).toHaveLength(1);
  });

  it('refuses a missing or wrong token with 403 and never reaches Better Auth', async () => {
    const { handler, calls } = guard(accept);
    for (const headers of [{}, { [TURNSTILE_HEADER]: 'bad' }]) {
      const response = await handler(signUp(headers));
      expect(response.status).toBe(403);
      expect(await codeOf(response)).toBe('TURNSTILE_FAILED');
    }
    expect(calls).toHaveLength(0);
  });

  it('is closed, not open, when no verifier is configured (503)', async () => {
    const { handler, calls } = guard(null);
    const response = await handler(signUp({ [TURNSTILE_HEADER]: 'good' }));
    expect(response.status).toBe(503);
    expect(await codeOf(response)).toBe('TURNSTILE_NOT_CONFIGURED');
    expect(calls).toHaveLength(0);
  });

  it('limits sign-ups per address before verifying (429 + Retry-After)', async () => {
    const { handler, calls } = guard(accept, 42);
    const response = await handler(signUp({ [TURNSTILE_HEADER]: 'good' }));
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('42');
    expect(calls).toHaveLength(0);
  });

  it('also guards a variant spelling of the path (trailing slash, case)', async () => {
    const { handler, calls } = guard(accept);
    for (const path of ['/api/auth/sign-up/email/', '/api/auth/Sign-Up/Email']) {
      expect((await handler(signUp({}, path))).status).toBe(403);
    }
    expect(calls).toHaveLength(0);
  });

  it('leaves the other Better Auth routes alone', async () => {
    const { handler, calls } = guard(null, 99);
    for (const path of ['/api/auth/sign-in/email', '/api/auth/get-session']) {
      expect((await handler(signUp({}, path))).status).toBe(200);
    }
    expect(calls).toHaveLength(2);
  });
});

describe('sign-up guard failures are explicit and logged', () => {
  const passing: TurnstileCheck = () => Promise.resolve('passed');
  function failing(options: {
    readonly limiter?: RateLimiter;
    readonly verify?: TurnstileCheck;
    readonly production: boolean;
    readonly hops?: number;
  }) {
    const calls: string[] = [];
    const logged: SignupGuardEvent[] = [];
    const hits: string[] = [];
    const handler = turnstileSignup(upstream(calls), {
      verify: options.verify ?? passing,
      limiter: options.limiter ?? {
        hit: (keys) => {
          hits.push(...keys.map((entry) => entry.key));
          return Promise.resolve(0);
        },
      },
      trustedProxyHops: options.hops ?? 0,
      production: options.production,
      log: (entry) => {
        logged.push(entry);
      },
    });
    return { handler, calls, logged, hits };
  }
  const behindProxy = { [TURNSTILE_HEADER]: 'good', 'x-forwarded-for': '203.0.113.9' };

  it('refuses with 503 and logs when the rate limiter fails, never reaching Better Auth', async () => {
    const broken: RateLimiter = { hit: () => Promise.reject(new Error('database down')) };
    const { handler, calls, logged } = failing({ limiter: broken, production: true, hops: 1 });
    const response = await handler(signUp(behindProxy));
    expect(response.status).toBe(503);
    expect(await codeOf(response)).toBe('SIGNUP_GUARD_UNAVAILABLE');
    expect(calls).toHaveLength(0);
    expect(logged.map((entry) => entry.event)).toEqual(['signup_rate_limiter_failed']);
    expect(logged[0]?.reason).toContain('database down');
  });

  it('in production, an unresolvable client address is a configuration error, not a shared bucket', async () => {
    const { handler, calls, logged, hits } = failing({ production: true, hops: 0 });
    const response = await handler(signUp({ [TURNSTILE_HEADER]: 'good' }));
    expect(response.status).toBe(503);
    expect(await codeOf(response)).toBe('CLIENT_IP_UNRESOLVED');
    expect(hits).toEqual([]);
    expect(calls).toHaveLength(0);
    expect(logged.map((entry) => entry.event)).toEqual(['signup_client_ip_unresolved']);
  });

  it('outside production, the unknown address keeps its local bucket', async () => {
    const { handler, calls, hits } = failing({ production: false, hops: 0 });
    expect((await handler(signUp({ [TURNSTILE_HEADER]: 'good' }))).status).toBe(200);
    expect(hits).toEqual(['sign-up:unknown']);
    expect(calls).toHaveLength(1);
  });

  it('a Cloudflare outage is a 503 TURNSTILE_UNAVAILABLE, logged, not a 403 bot verdict', async () => {
    const { handler, calls, logged } = failing({
      verify: () => Promise.resolve('unavailable'),
      production: true,
      hops: 1,
    });
    const response = await handler(signUp(behindProxy));
    expect(response.status).toBe(503);
    expect(await codeOf(response)).toBe('TURNSTILE_UNAVAILABLE');
    expect(calls).toHaveLength(0);
    expect(logged.map((entry) => entry.event)).toEqual(['signup_turnstile_unavailable']);
  });

  it('a rejected token stays a 403 TURNSTILE_FAILED', async () => {
    const { handler } = failing({
      verify: () => Promise.resolve('rejected'),
      production: true,
      hops: 1,
    });
    const response = await handler(signUp(behindProxy));
    expect(response.status).toBe(403);
    expect(await codeOf(response)).toBe('TURNSTILE_FAILED');
  });
});

describe('signupVerifier (no silent bypass)', () => {
  it('refuses the dummy secret as soon as NODE_ENV is production, even on http', () => {
    const create = () => accept;
    const dummy = '1x0000000000000000000000000000000AA';
    expect(signupVerifier(dummy, 'http://10.0.0.5:3000', create, true)).toBeNull();
    expect(signupVerifier(dummy, 'http://localhost:3000', create, false)).toBe(accept);
    expect(signupVerifier('0x4AAAAreal', 'http://10.0.0.5:3000', create, true)).toBe(accept);
  });

  it('reads NODE_ENV through a schema and treats an unknown value as production', () => {
    expect(isProductionRuntime({ NODE_ENV: 'production' })).toBe(true);
    expect(isProductionRuntime({ NODE_ENV: 'staging' })).toBe(true);
    expect(isProductionRuntime({ NODE_ENV: 'development' })).toBe(false);
    expect(isProductionRuntime({ NODE_ENV: 'test' })).toBe(false);
    expect(isProductionRuntime({})).toBe(true);
  });

  const create = () => accept;
  it('is null without a secret, and for a Cloudflare dummy secret on https', () => {
    expect(signupVerifier(undefined, 'https://charta.example', create)).toBeNull();
    expect(signupVerifier('  ', 'https://charta.example', create)).toBeNull();
    expect(
      signupVerifier('1x0000000000000000000000000000000AA', 'https://charta.example', create),
    ).toBeNull();
  });

  it('accepts a real secret anywhere and the dummy secret on local http only', () => {
    expect(signupVerifier('0x4AAAAreal', 'https://charta.example', create)).toBe(accept);
    expect(
      signupVerifier('1x0000000000000000000000000000000AA', 'http://localhost:3000', create),
    ).toBe(accept);
    expect(isCloudflareTestSecret('1x0000000000000000000000000000000AA')).toBe(true);
    expect(isCloudflareTestSecret('0x4AAAAreal')).toBe(false);
  });
});
