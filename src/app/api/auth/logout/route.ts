import { NextResponse, type NextRequest } from 'next/server';
import { backend } from '@/lib/api/server';
import { ACCESS_COOKIE, REFRESH_COOKIE } from '@/lib/auth';
import { clearSessionCookies } from '@/lib/session';

/** POST /api/auth/logout: revokes the refresh token at the backend and clears cookies. */
export async function POST(req: NextRequest) {
  const access = req.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value;
  if (access && refresh) {
    await backend(access)
      .POST('/v1/auth/logout', { body: { refreshToken: refresh } })
      .catch(() => undefined);
  }
  const res = new NextResponse(null, { status: 204 });
  clearSessionCookies(res);
  return res;
}

/** GET /api/auth/logout?reason=role: used by server layouts to end a session and return to /login. */
export async function GET(req: NextRequest) {
  const access = req.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value;
  if (access && refresh) {
    await backend(access)
      .POST('/v1/auth/logout', { body: { refreshToken: refresh } })
      .catch(() => undefined);
  }
  const reason = req.nextUrl.searchParams.get('reason') === 'role' ? '?error=role' : '';
  const res = NextResponse.redirect(new URL(`/login${reason}`, req.url));
  clearSessionCookies(res);
  return res;
}
