import 'server-only';
import type { NextResponse } from 'next/server';
import { ACCESS_COOKIE, REFRESH_COOKIE, REFRESH_MAX_AGE } from './auth';

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

const secure = process.env.NODE_ENV === 'production';

/** Stores both tokens in httpOnly cookies. The refresh cookie is only sent to /api/auth. */
export function setSessionCookies(res: NextResponse, tokens: Tokens) {
  res.cookies.set(ACCESS_COOKIE, tokens.accessToken, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: tokens.expiresIn,
  });
  res.cookies.set(REFRESH_COOKIE, tokens.refreshToken, {
    httpOnly: true,
    secure,
    sameSite: 'strict',
    path: '/api/auth',
    maxAge: REFRESH_MAX_AGE,
  });
}

export function clearSessionCookies(res: NextResponse) {
  res.cookies.set(ACCESS_COOKIE, '', { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, '', { httpOnly: true, secure, sameSite: 'strict', path: '/api/auth', maxAge: 0 });
}

/** Same-origin relative path, so ?next= can't redirect off-site. */
export function safeNext(next: string | null | undefined, fallback = '/'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback;
  return next;
}
