import { describe, expect, it } from 'vitest';
import { createTurnstileCheck, createTurnstileVerifier } from './turnstile';

// The Cloudflare endpoint is replaced by a recorded-answer function: what is tested is our request and our
// reading of the answer, not Cloudflare itself.
function fakeFetch(answer: unknown, status = 200, seen: URLSearchParams[] = []): typeof fetch {
  return (_url, init) => {
    if (init?.body instanceof URLSearchParams) seen.push(init.body);
    return Promise.resolve(Response.json(answer, { status }));
  };
}

describe('Turnstile verifier', () => {
  it('posts the secret, token and IP, and accepts a successful answer', async () => {
    const seen: URLSearchParams[] = [];
    const verify = createTurnstileVerifier('site-secret', fakeFetch({ success: true }, 200, seen));
    expect(await verify('client-token', '203.0.113.7')).toBe(true);
    expect(Object.fromEntries(seen[0] ?? [])).toEqual({
      secret: 'site-secret',
      response: 'client-token',
      remoteip: '203.0.113.7',
    });
  });

  it('fails closed on refusal, malformed answer, HTTP error, network error or empty token', async () => {
    const failing: typeof fetch = () => Promise.reject(new Error('network down'));
    expect(await createTurnstileVerifier('s', fakeFetch({ success: false }))('t', null)).toBe(
      false,
    );
    expect(await createTurnstileVerifier('s', fakeFetch({ ok: 'yes' }))('t', null)).toBe(false);
    expect(await createTurnstileVerifier('s', fakeFetch({ success: true }, 500))('t', null)).toBe(
      false,
    );
    expect(await createTurnstileVerifier('s', failing)('t', null)).toBe(false);
    expect(await createTurnstileVerifier('s', fakeFetch({ success: true }))('', null)).toBe(false);
  });
});

describe('Turnstile check (Cloudflare outage told apart from a bot)', () => {
  const reasons: string[] = [];
  const log = (reason: string) => {
    reasons.push(reason);
  };

  it('passes a successful answer and rejects a refused or empty token without logging', async () => {
    reasons.length = 0;
    expect(await createTurnstileCheck('s', fakeFetch({ success: true }), log)('t', null)).toBe(
      'passed',
    );
    expect(
      await createTurnstileCheck(
        's',
        fakeFetch({ success: false, 'error-codes': ['invalid-input-response'] }),
        log,
      )('t', null),
    ).toBe('rejected');
    expect(await createTurnstileCheck('s', fakeFetch({ success: true }), log)('', null)).toBe(
      'rejected',
    );
    expect(reasons).toEqual([]);
  });

  it('reports a network error, HTTP error, malformed answer or Cloudflare-side error as unavailable, logged', async () => {
    reasons.length = 0;
    const failing: typeof fetch = () => Promise.reject(new Error('network down'));
    const cases: (typeof fetch)[] = [
      failing,
      fakeFetch({ success: true }, 502),
      fakeFetch({ ok: 'yes' }),
      fakeFetch({ success: false, 'error-codes': ['internal-error'] }),
      fakeFetch({ success: false, 'error-codes': ['invalid-input-secret'] }),
    ];
    for (const fetchImpl of cases) {
      expect(await createTurnstileCheck('s', fetchImpl, log)('t', null)).toBe('unavailable');
    }
    expect(reasons).toHaveLength(cases.length);
    expect(reasons[0]).toContain('network down');
    expect(reasons[1]).toContain('502');
  });
});
