import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLIENT_IP_HEADER, trustClientIp } from './client-ip';

// In the Next dev server the global Request is another realisation (class _Request) than the base of the
// NextRequest handed to routes, and it reads the private #state of whatever it wraps. This stand-in has the same
// brand check, so wrapping a NextRequest throws the exact production error ("Cannot read private member #state").
class ForeignRequest {
  readonly #state: number;
  constructor(input: ForeignRequest) {
    this.#state = input.#state;
  }
}

describe('trustClientIp with a real NextRequest', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('forwards the resolved address, the method and the unread body, whatever Request realisation is global', async () => {
    vi.stubGlobal('Request', ForeignRequest);
    const request = new NextRequest('http://localhost:3001/api/auth/sign-in/email', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '203.0.113.9',
        [CLIENT_IP_HEADER]: '198.18.0.1',
      },
      body: JSON.stringify({ email: 'a@example.test' }),
    });
    let seen: { ip: string | null; body: string; method: string } | null = null;
    const response = await trustClientIp(async (inner) => {
      seen = {
        ip: inner.headers.get(CLIENT_IP_HEADER),
        body: await inner.text(),
        method: inner.method,
      };
      return new Response(null);
    }, 1)(request);
    expect(response.status).toBe(200);
    expect(seen).toEqual({
      ip: '203.0.113.9',
      body: '{"email":"a@example.test"}',
      method: 'POST',
    });
  });

  it('removes a client-written address header when no trusted address resolves', async () => {
    const request = new NextRequest('http://localhost:3001/api/auth/sign-out', {
      method: 'POST',
      headers: { [CLIENT_IP_HEADER]: '198.18.0.1', 'x-forwarded-for': '203.0.113.9' },
    });
    let seen: string | null = 'untouched';
    await trustClientIp((inner) => {
      seen = inner.headers.get(CLIENT_IP_HEADER);
      return Promise.resolve(new Response(null));
    }, 0)(request);
    expect(seen).toBeNull();
  });
});
