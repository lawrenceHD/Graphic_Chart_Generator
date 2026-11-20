import { NextResponse, type NextRequest } from 'next/server';

export type SecurityOptions = {
  readonly r2AccountId: string;
  /** Validated origin of a local S3-compatible storage; R2 when absent. */
  readonly storageEndpoint?: string | undefined;
  readonly development: boolean;
  /** APP_URL: in development, a page opened on another host is sent there (see secureResponse). */
  readonly appUrl?: string | undefined;
};

// In development a page opened on another host than APP_URL (127.0.0.1 for localhost) never works: Next serves
// its client chunks to localhost only, and SEC-06 refuses every mutation from a foreign Origin. The page is
// sent to APP_URL instead of failing silently. Production never redirects: there APP_URL is the only host.
// Not a 307: Next turns a Location it believes same-origin (127.0.0.1 counts as localhost) into a relative
// path, which loops. A Refresh header and a link are left as they are.
const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/gu, (char) => `&#${String(char.codePointAt(0))};`);

function developmentHostRedirect(
  request: NextRequest,
  options: SecurityOptions,
): NextResponse | null {
  if (!options.development || options.appUrl === undefined) return null;
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  const target = new URL(options.appUrl);
  // The Host header, not nextUrl: NextURL rewrites 127.0.0.1 and [::1] to "localhost".
  const host = request.headers.get('host');
  if (host === null || host === target.host) return null;
  const destination = new URL(`${request.nextUrl.pathname}${request.nextUrl.search}`, target.origin)
    .href;
  const link = escapeHtml(destination);
  return new NextResponse(
    `<!doctype html><meta charset="utf-8"><title>Charta</title><p>Charta runs on <a href="${link}">${link}</a> in development.</p>`,
    {
      status: 200,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        refresh: `0; url=${destination}`,
        'cache-control': 'no-store',
      },
    },
  );
}

const STATIC_HEADERS = {
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

// docs/08_SECURITY_PRIVACY.md §3 and ADR-024.
export function buildContentSecurityPolicy(nonce: string, options: SecurityOptions): string {
  const r2Origin =
    options.storageEndpoint ?? `https://${options.r2AccountId}.r2.cloudflarestorage.com`;
  // React needs eval in development only, to rebuild server error stacks in the browser.
  const developmentEval = options.development ? " 'unsafe-eval'" : '';

  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${developmentEval} https://challenges.cloudflare.com`,
    `style-src-elem 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    // Inspiration thumbnails and free photos, shown from their source and never copied (inspiration-service.ts,
    // photos/providers.ts).
    `img-src 'self' data: blob: ${r2Origin} https://images.are.na https://images.pexels.com https://images.unsplash.com`,
    "font-src 'self'",
    `connect-src 'self' ${r2Origin}`,
    'frame-src https://challenges.cloudflare.com',
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

export function secureResponse(request: NextRequest, options: SecurityOptions): NextResponse {
  const redirect = developmentHostRedirect(request, options);
  if (redirect !== null) return redirect;
  const nonce = btoa(crypto.randomUUID());
  const requestId = crypto.randomUUID();
  const policy = buildContentSecurityPolicy(nonce, options);

  // Next.js reads the nonce from the request CSP header while rendering.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('Content-Security-Policy', policy);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('x-request-id', requestId);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  for (const [name, value] of Object.entries(STATIC_HEADERS)) {
    response.headers.set(name, value);
  }
  response.headers.set('Content-Security-Policy', policy);
  response.headers.set('X-Request-Id', requestId);
  return response;
}
