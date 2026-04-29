import { NextRequest, NextResponse } from 'next/server';

// Valid theme values — the only two allowed.
const VALID_THEMES = ['theme-classic', 'theme-modern'] as const;
type Theme = typeof VALID_THEMES[number];
const DEFAULT_THEME: Theme = 'theme-classic';
const COOKIE_NAME = 'rimss-theme';

// Routes where theme cookie matters (all HTML routes).
// Static assets and API routes are excluded — they need no theme header.
function isHtmlRoute(pathname: string): boolean {
  return (
    !pathname.startsWith('/api/') &&
    !pathname.startsWith('/_next/') &&
    !pathname.startsWith('/images/') &&
    !pathname.endsWith('.js') &&
    !pathname.endsWith('.css') &&
    !pathname.endsWith('.ico') &&
    !pathname.endsWith('.json')
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip non-HTML routes — no theme work needed
  if (!isHtmlRoute(pathname)) {
    return NextResponse.next();
  }

  const response = NextResponse.next();

  // Read existing theme cookie
  const existingTheme = request.cookies.get(COOKIE_NAME)?.value;
  const resolvedTheme: Theme =
    existingTheme && (VALID_THEMES as readonly string[]).includes(existingTheme)
      ? (existingTheme as Theme)
      : DEFAULT_THEME;

  // First-time visitor: set default cookie so SSR sees it on next request.
  // SameSite=Lax is correct — no cross-origin theme concern.
  // httpOnly: false — ThemeSwitcher client JS must read/write this cookie.
  if (!existingTheme) {
    response.cookies.set(COOKIE_NAME, resolvedTheme, {
      path:     '/',
      maxAge:   60 * 60 * 24 * 365, // 1 year
      sameSite: 'lax',
      secure:   process.env.NODE_ENV === 'production',
      httpOnly: false, // MUST be false — client JS writes this cookie
    });
  }

  /*
   * EDGE CACHING — Theme-Aware Cache Vary
   *
   * Problem: CDN (CloudFront / Vercel Edge Network) caches HTML responses.
   *   Without vary, a user requesting theme-modern receives the cached
   *   theme-classic HTML → FOUC at CDN layer, not fixable by SSR.
   *
   * Solution: set Vary: Cookie on all HTML responses.
   *   CDN creates separate cache entries per cookie value.
   *   theme-classic users get theme-classic HTML from cache.
   *   theme-modern users get theme-modern HTML from cache.
   *
   * Cost: cache hit rate halves (2 themes = 2 cache buckets per URL).
   *   For a product catalogue this is acceptable.
   *   If hit rate becomes a concern: use a surrogate key approach
   *   (CloudFront Lambda@Edge that strips the cookie and adds a custom
   *   cache key header — deferred to v1.5 per infra constraints).
   *
   * Note: 'Vary: Cookie' is a blunt instrument. A tighter approach
   *   uses 'Cache-Tag' or surrogate keys, but requires CDN config
   *   outside this codebase. Vary: Cookie works out of the box.
   */
  response.headers.set('Vary', 'Cookie');

  // Forward the resolved theme to the SSR layer via a request header.
  // layout.tsx reads this header as a fallback if cookies() is unavailable
  // (e.g., during static export or edge runtime).
  // NOTE: This header is for SSR consumption only. Never expose it to the client.
  const requestWithTheme = NextResponse.next({
    request: {
      headers: new Headers({
        ...Object.fromEntries(request.headers.entries()),
        'x-rimss-theme': resolvedTheme,
      }),
    },
  });

  requestWithTheme.headers.set('Vary', 'Cookie');

  if (!existingTheme) {
    requestWithTheme.cookies.set(COOKIE_NAME, resolvedTheme, {
      path:     '/',
      maxAge:   60 * 60 * 24 * 365,
      sameSite: 'lax',
      secure:   process.env.NODE_ENV === 'production',
      httpOnly: false,
    });
  }

  return requestWithTheme;
}

export const config = {
  // Run middleware on all routes except Next.js internals and static files.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
