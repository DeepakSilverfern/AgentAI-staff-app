'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import type { Preferences } from '@/lib/api/types';
import { queryKeys } from '@/lib/query-client';
import { syncService } from '@/offline/sync-service';

/**
 * Voice replies mute, stored per user at the backend (applies in every app the user signs in to).
 * preferences:updated socket events invalidate the query, so other tabs and apps stay in step.
 */
export function useMute() {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.preferences,
    queryFn: async () => {
      const { data, error } = await api.GET('/v1/me/preferences');
      if (error || !data) throw new Error('Couldn’t load preferences');
      return data;
    },
  });

  const mutation = useMutation({
    // Saved on the device first and sent when online (offline/sync-service), like every write.
    mutationFn: async (muted: boolean) => {
      await syncService().enqueue({ method: 'PATCH', path: '/v1/me/preferences', body: { muted } });
      await syncService().flush();
    },
    onMutate: async (muted) => {
      await qc.cancelQueries({ queryKey: queryKeys.preferences });
      const previous = qc.getQueryData<Preferences>(queryKeys.preferences);
      qc.setQueryData<Preferences>(queryKeys.preferences, { muted });
      return { previous };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(queryKeys.preferences, ctx.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: queryKeys.preferences }),
  });

  const muted = query.data?.muted ?? false;
  return {
    muted,
    ready: query.isSuccess,
    setMuted: mutation.mutate,
    toggle: () => mutation.mutate(!muted),
    saving: mutation.isPending,
  };
}
