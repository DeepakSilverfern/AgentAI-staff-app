import { type NextRequest } from 'next/server';
import { ACCESS_COOKIE } from '@/lib/auth';
import { apiUrl } from '@/lib/env';

/**
 * Same-origin proxy: /api/v1/* -> {API_URL}/v1/* with the access token from the httpOnly cookie.
 * No logic here; the backend validates and authorises every call.
 */
const FORWARD_REQUEST_HEADERS = ['content-type', 'accept', 'accept-language', 'if-none-match'];
const FORWARD_RESPONSE_HEADERS = ['content-type', 'content-disposition', 'etag', 'cache-control', 'retry-after', 'x-row-count', 'x-truncated'];

async function proxy(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const target = new URL(`${apiUrl()}/v1/${path.map(encodeURIComponent).join('/')}`);
  target.search = req.nextUrl.search;

  const headers = new Headers();
  for (const h of FORWARD_REQUEST_HEADERS) {
    const v = req.headers.get(h);
    if (v) headers.set(h, v);
  }
  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  if (token) headers.set('authorization', `Bearer ${token}`);

  const hasBody = !['GET', 'HEAD'].includes(req.method);
  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: req.method,
      headers,
      body: hasBody ? req.body : undefined,
      // Required by Node fetch when streaming a request body.
      ...(hasBody ? { duplex: 'half' } : {}),
      cache: 'no-store',
      redirect: 'manual',
    } as RequestInit);
  } catch {
    return Response.json({ error: { code: 'BACKEND_UNAVAILABLE', message: 'Can’t reach the server.' } }, { status: 502 });
  }

  const out = new Headers();
  for (const h of FORWARD_RESPONSE_HEADERS) {
    const v = upstream.headers.get(h);
    if (v) out.set(h, v);
  }
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
