'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { ApiError, apiError } from '@/lib/api/api-error';
import type { Briefing } from '@/lib/api/types';
import { queryKeys } from '@/lib/query-client';
import { offlineDb } from '@/offline/db';

/**
 * GET /v1/work-orders/{id}/briefing, saved on the device so the technician can read access notes in a
 * basement with no signal. Without a network (or with the server down) the saved copy is returned.
 */
export async function fetchBriefing(id: string): Promise<Briefing> {
  const saved = async (cause?: ApiError) => {
    const row = await offlineDb().briefings.get(id);
    if (!row) throw cause ?? new ApiError(0, 'Offline');
    return row.briefing;
  };
  let result;
  try {
    result = await api.GET('/v1/work-orders/{id}/briefing', { params: { path: { id } } });
  } catch {
    return saved();
  }
  const { data, error, response } = result;
  if (data) {
    await offlineDb().briefings.put({ id, briefing: data, cachedAt: Date.now() });
    return data;
  }
  const err = apiError(response.status, error, 'Couldn’t load the briefing.');
  if (response.status >= 500) return saved(err);
  throw err;
}

/** The agent writes the briefing with a model (a few seconds), so it is kept for 10 minutes. */
export function useBriefing(id: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.briefing(id),
    queryFn: () => fetchBriefing(id),
    enabled,
    networkMode: 'always',
    staleTime: 10 * 60_000,
  });
}
