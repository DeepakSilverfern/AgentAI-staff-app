import { NextResponse, type NextRequest } from 'next/server';
import { ACCESS_COOKIE, PATHNAME_HEADER } from '@/lib/auth';

/**
 * Without an access cookie, try a refresh (the refresh cookie is scoped to /api/auth, so it can
 * only be read there); that route sends the user to /login if it fails. The portal layout still
 * verifies the session and role with GET /v1/me.
 */
export function middleware(req: NextRequest) {
  const next = req.nextUrl.pathname + req.nextUrl.search;
  if (!req.cookies.has(ACCESS_COOKIE)) {
    return NextResponse.redirect(new URL(`/api/auth/refresh?next=${encodeURIComponent(next)}`, req.url));
  }
  const headers = new Headers(req.headers);
  headers.set(PATHNAME_HEADER, next);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Everything except login, offline, API routes, the socket proxy, the dev demo page, the service
  // worker, the manifest and static assets.
  matcher: ['/((?!login|offline|api/|socket\\.io|dev/|_next/|sw\\.js|swe-worker|manifest\\.webmanifest|icons/|favicon|.*\\.[a-z0-9]+$).*)'],
};
