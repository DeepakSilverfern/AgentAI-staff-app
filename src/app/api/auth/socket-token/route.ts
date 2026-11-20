import { NextResponse, type NextRequest } from 'next/server';
import { ACCESS_COOKIE } from '@/lib/auth';

/**
 * GET /api/auth/socket-token: the Socket.IO handshake needs the access JWT in auth.token, and the
 * cookie is httpOnly. Same-origin only; the token is short-lived (15 min) and never stored by the client.
 */
export async function GET(req: NextRequest) {
  const fetchSite = req.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin') return new NextResponse(null, { status: 403 });
  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  if (!token) return NextResponse.json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in again.' } }, { status: 401 });
  return NextResponse.json({ token }, { headers: { 'Cache-Control': 'no-store' } });
}
