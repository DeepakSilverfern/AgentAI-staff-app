import { NextResponse, type NextRequest } from 'next/server';
import { backend } from '@/lib/api/server';
import { REFRESH_COOKIE } from '@/lib/auth';
import { clearSessionCookies, safeNext, setSessionCookies } from '@/lib/session';

async function rotate(req: NextRequest) {
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return null;
  try {
    const { data } = await backend().POST('/v1/auth/refresh', { body: { refreshToken } });
    return data ?? null;
  } catch {
    return null;
  }
}

/** POST /api/auth/refresh: used by the browser client on 401. */
export async function POST(req: NextRequest) {
  const tokens = await rotate(req);
  if (!tokens) {
    const res = NextResponse.json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in again.' } }, { status: 401 });
    clearSessionCookies(res);
    return res;
  }
  const res = new NextResponse(null, { status: 204 });
  setSessionCookies(res, tokens);
  return res;
}

/**
 * GET /api/auth/refresh?next=/path: used by server components, which can't set cookies.
 * Refreshes and redirects back, or sends the user to /login.
 */
export async function GET(req: NextRequest) {
  const next = safeNext(req.nextUrl.searchParams.get('next'));
  const tokens = await rotate(req);
  if (!tokens) {
    const res = NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(next)}`, req.url));
    clearSessionCookies(res);
    return res;
  }
  const res = NextResponse.redirect(new URL(next, req.url));
  setSessionCookies(res, tokens);
  return res;
}
