import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { canUseStaffPortal, PATHNAME_HEADER, type Me } from '../auth';
import { backendForRequest } from './server';

/**
 * Current user for this request (deduplicated across layout and page). Redirects to refresh on an
 * expired session and ends the session for accounts without a staff role.
 */
export const getMe = cache(async (): Promise<Me> => {
  const client = await backendForRequest();
  const { data, response } = await client.GET('/v1/me');
  if (response.status === 401 || !data) {
    if (response.status !== 401) throw new Error(`GET /v1/me failed with ${response.status}`);
    const next = (await headers()).get(PATHNAME_HEADER) ?? '/';
    redirect(`/api/auth/refresh?next=${encodeURIComponent(next)}`);
  }
  if (!canUseStaffPortal(data.roles)) redirect('/api/auth/logout?reason=role');
  return data;
});
