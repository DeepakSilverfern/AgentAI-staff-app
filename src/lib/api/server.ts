import 'server-only';
import createClient from 'openapi-fetch';
import { cookies } from 'next/headers';
import { ACCESS_COOKIE } from '../auth';
import { apiUrl } from '../env';
import type { paths } from './schema';

/** Typed resident-backend client for server components and route handlers. */
export function backend(accessToken?: string) {
  return createClient<paths>({
    baseUrl: apiUrl(),
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
    cache: 'no-store',
  });
}

/** Backend client authenticated with the access token cookie of the current request. */
export async function backendForRequest() {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  return backend(token);
}
