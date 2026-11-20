import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { buildContentSecurityPolicy, secureResponse } from './security-headers';

const options = { r2AccountId: 'acme', development: false };

function nonceOf(policy: string | null): string | undefined {
  return policy?.match(/'nonce-([^']+)'/)?.[1];
}

describe('buildContentSecurityPolicy', () => {
  it('follows the ADR-024 policy with the nonce and the R2 endpoint', () => {
    const policy = buildContentSecurityPolicy('abc123', options);

    expect(policy.split('; ')).toEqual([
      "default-src 'self'",
      "script-src 'self' 'nonce-abc123' 'strict-dynamic' https://challenges.cloudflare.com",
      "style-src-elem 'self' 'nonce-abc123'",
      "style-src-attr 'unsafe-inline'",
      "img-src 'self' data: blob: https://acme.r2.cloudflarestorage.com https://images.are.na https://images.pexels.com https://images.unsplash.com",
      "font-src 'self'",
      "connect-src 'self' https://acme.r2.cloudflarestorage.com",
      'frame-src https://challenges.cloudflare.com',
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ]);
  });

  it('allows a configured local storage endpoint instead of R2', () => {
    const policy = buildContentSecurityPolicy('n', {
      ...options,
      storageEndpoint: 'http://localhost:9000',
    });
    expect(policy).toContain("connect-src 'self' http://localhost:9000");
    expect(policy).toContain(
      "img-src 'self' data: blob: http://localhost:9000 https://images.are.na https://images.pexels.com https://images.unsplash.com",
    );
    expect(policy).not.toContain('r2.cloudflarestorage.com');
  });

  it('never allows eval outside development', () => {
    expect(buildContentSecurityPolicy('n', options)).not.toContain('unsafe-eval');
    expect(buildContentSecurityPolicy('n', { ...options, development: true })).toContain(
      "'strict-dynamic' 'unsafe-eval'",
    );
  });
});

describe('secureResponse', () => {
  it('sets the security headers with a distinct nonce on every request', () => {
    const first = secureResponse(new NextRequest('http://localhost:3000/'), options);
    const second = secureResponse(new NextRequest('http://localhost:3000/any/route'), options);
    const firstNonce = nonceOf(first.headers.get('content-security-policy'));
    const secondNonce = nonceOf(second.headers.get('content-security-policy'));

    expect(first.headers.get('strict-transport-security')).toBe(
      'max-age=63072000; includeSubDomains',
    );
    expect(first.headers.get('x-content-type-options')).toBe('nosniff');
    expect(first.headers.get('x-frame-options')).toBe('DENY');
    expect(first.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(first.headers.get('permissions-policy')).toBe(
      'camera=(), microphone=(), geolocation=()',
    );
    expect(first.headers.get('cross-origin-opener-policy')).toBe('same-origin');
    expect(first.headers.get('x-xss-protection')).toBeNull();
    expect(first.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/i);
    expect(firstNonce).toMatch(/^[A-Za-z0-9+/=]{16,}$/);
    expect(secondNonce).toMatch(/^[A-Za-z0-9+/=]{16,}$/);
    expect(secondNonce).not.toBe(firstNonce);
  });
});

describe('development host redirect', () => {
  const dev = { ...options, development: true, appUrl: 'http://localhost:3000' };
  // A browser always sends Host; NextRequest built from a URL does not.
  const visit = (url: string, method = 'GET'): NextRequest =>
    new NextRequest(url, { method, headers: { host: new URL(url).host } });

  const refresh = (response: Response): string | null => response.headers.get('refresh');

  it('sends a page opened on another host to APP_URL, path and query kept, without a Location', async () => {
    const response = secureResponse(visit('http://127.0.0.1:3000/start?from="x"'), dev);
    expect(refresh(response)).toBe('0; url=http://localhost:3000/start?from=%22x%22');
    // Next would turn a Location to "localhost" into a relative path seen from 127.0.0.1: a loop.
    expect(response.headers.get('location')).toBeNull();
    const body = await response.text();
    expect(body).toContain('href="http://localhost:3000/start?from=%22x%22"');
    expect(body).not.toContain('"x"');
  });

  it('leaves APP_URL itself, non-GET requests and production untouched', () => {
    expect(refresh(secureResponse(visit('http://localhost:3000/start'), dev))).toBeNull();
    expect(
      refresh(secureResponse(visit('http://127.0.0.1:3000/api/v1/projects', 'POST'), dev)),
    ).toBeNull();
    expect(
      refresh(secureResponse(visit('http://127.0.0.1:3000/start'), { ...dev, development: false })),
    ).toBeNull();
  });
});

describe('crawler files and JSON-LD nonce', () => {
  it('lets /robots.txt and /sitemap.xml through: the proxy only adds headers, it never rewrites or blocks', () => {
    for (const path of ['/robots.txt', '/sitemap.xml']) {
      const response = secureResponse(new NextRequest(`http://localhost:3000${path}`), options);
      expect(response.status).toBe(200);
      expect(response.headers.get('x-middleware-next')).toBe('1');
      expect(response.headers.get('location')).toBeNull();
      expect(response.headers.get('x-middleware-rewrite')).toBeNull();
    }
  });

  it('hands the nonce to the render through the request headers, the same one the CSP announces', () => {
    const response = secureResponse(new NextRequest('http://localhost:3000/'), options);
    const forwarded = response.headers.get('x-middleware-request-x-nonce');
    expect(forwarded).not.toBeNull();
    expect(nonceOf(response.headers.get('content-security-policy'))).toBe(forwarded);
    expect(response.headers.get('x-middleware-request-content-security-policy')).toContain(
      `'nonce-${forwarded ?? ''}'`,
    );
  });
});
