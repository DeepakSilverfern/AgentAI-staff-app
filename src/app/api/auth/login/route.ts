import { NextResponse, type NextRequest } from 'next/server';
import { backend } from '@/lib/api/server';
import { canUseStaffPortal } from '@/lib/auth';
import { setSessionCookies } from '@/lib/session';

type ErrorBody = { error: { code: string; message: string; details?: { properties?: Array<{ id: string; name: string }> } } };
const fail = (status: number, code: string, message: string) => NextResponse.json<ErrorBody>({ error: { code, message } }, { status });

/**
 * POST /api/auth/login { email, password, propertyId? }
 * Logs in at the resident-backend (POST /v1/auth/login), refuses accounts without a staff role
 * (and revokes the session it just created), then stores both tokens in httpOnly cookies.
 * The tokens never reach browser JavaScript.
 */
export async function POST(req: NextRequest) {
  let body: { email?: unknown; password?: unknown; propertyId?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail(400, 'INVALID_REQUEST', 'Enter your email and password.');
  }
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const propertyId = typeof body.propertyId === 'string' && body.propertyId ? body.propertyId : undefined;
  if (!email || !password) return fail(400, 'INVALID_REQUEST', 'Enter your email and password.');

  let login;
  try {
    login = await backend().POST('/v1/auth/login', { body: { email, password, propertyId } });
  } catch {
    return fail(502, 'BACKEND_UNAVAILABLE', 'Can’t reach the server. Try again in a moment.');
  }
  if (!login.data) {
    const status = login.response.status;
    const err = login.error as ErrorBody | undefined;
    if (status === 401) return fail(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    if (err?.error?.code === 'PROPERTY_REQUIRED')
      // Only returned after the password is verified; the form asks which building.
      return NextResponse.json<ErrorBody>(
        { error: { code: 'PROPERTY_REQUIRED', message: 'Choose your building.', details: { properties: err.error.details?.properties ?? [] } } },
        { status: 400 },
      );
    if (err?.error?.code === 'UNIT_REQUIRED')
      return fail(400, 'UNIT_REQUIRED', 'Couldn’t sign you in. Ask your supervisor to check your account.');
    if (status === 429) return fail(429, 'RATE_LIMITED', 'Too many attempts. Wait a minute and try again.');
    return fail(status >= 500 ? 502 : status, err?.error?.code ?? 'LOGIN_FAILED', 'Couldn’t sign you in. Try again.');
  }

  const tokens = login.data;
  const me = await backend(tokens.accessToken).GET('/v1/me');
  if (!me.data) return fail(502, 'BACKEND_UNAVAILABLE', 'Couldn’t load your account. Try again.');

  if (!canUseStaffPortal(me.data.roles)) {
    // Don't leave a live session behind for an account that can't use this app.
    await backend(tokens.accessToken)
      .POST('/v1/auth/logout', { body: { refreshToken: tokens.refreshToken } })
      .catch(() => undefined);
    return fail(403, 'ROLE_NOT_ALLOWED', 'This account isn’t a staff account. Residents sign in to the resident app.');
  }

  const res = NextResponse.json({ user: { name: me.data.name } });
  setSessionCookies(res, tokens);
  return res;
}
