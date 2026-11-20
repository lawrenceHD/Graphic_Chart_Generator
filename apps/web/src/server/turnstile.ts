import { z } from 'zod';

// Cloudflare Turnstile server-side check (anti-bot on guest session creation, 04_API_CONTRACTS.md §3).
// `fetch` is injected: the external call is a boundary, and its answer is validated by Zod.
const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const Answer = z.object({
  success: z.boolean(),
  'error-codes': z.array(z.string()).default([]),
});
// Errors on our side (secret) or Cloudflare's (internal): no verdict about the visitor was reached.
const NOT_A_VERDICT = new Set([
  'missing-input-secret',
  'invalid-input-secret',
  'bad-request',
  'internal-error',
]);

/** passed: human; rejected: the token is bad (bot or expired); unavailable: no verdict could be reached. */
export type TurnstileOutcome = 'passed' | 'rejected' | 'unavailable';
export type TurnstileCheck = (token: string, remoteIp: string | null) => Promise<TurnstileOutcome>;
export type TurnstileVerifier = (token: string, remoteIp: string | null) => Promise<boolean>;

const describe = (cause: unknown): string =>
  cause instanceof Error ? `${cause.name}: ${cause.message}`.slice(0, 200) : 'unknown error';

/**
 * Three-way check. Every failure stays closed (never 'passed'); an outage or a misconfiguration is told apart
 * from a bot and its reason goes to `onUnavailable` (operator log, never shown to the visitor).
 */
export function createTurnstileCheck(
  secret: string,
  fetchImpl: typeof fetch = fetch,
  onUnavailable: (reason: string) => void = () => undefined,
): TurnstileCheck {
  const unavailable = (reason: string): TurnstileOutcome => {
    onUnavailable(reason);
    return 'unavailable';
  };
  return async (token, remoteIp) => {
    if (token.length === 0 || token.length > 2048) return 'rejected';
    const form = new URLSearchParams({ secret, response: token });
    if (remoteIp !== null) form.set('remoteip', remoteIp);
    let response: Response;
    let body: unknown;
    try {
      response = await fetchImpl(VERIFY_URL, {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(5_000),
      });
      if (!response.ok) return unavailable(`siteverify HTTP ${String(response.status)}`);
      body = await response.json();
    } catch (cause) {
      return unavailable(`siteverify unreachable: ${describe(cause)}`);
    }
    const answer = Answer.safeParse(body);
    if (!answer.success) return unavailable('siteverify answer malformed');
    if (answer.data.success) return 'passed';
    const codes = answer.data['error-codes'];
    const blocking = codes.filter((code) => NOT_A_VERDICT.has(code));
    return blocking.length > 0
      ? unavailable(`siteverify error: ${blocking.join(', ')}`)
      : 'rejected';
  };
}

/** Boolean form for callers that only need pass or fail: anything but 'passed' is false. */
export function createTurnstileVerifier(
  secret: string,
  fetchImpl: typeof fetch = fetch,
): TurnstileVerifier {
  const check = createTurnstileCheck(secret, fetchImpl);
  return async (token, remoteIp) => (await check(token, remoteIp)) === 'passed';
}
