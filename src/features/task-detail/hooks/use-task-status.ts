'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback } from 'react';
import { offlineDb } from '@/offline/db';
import { syncService } from '@/offline/sync-service';

export const statusPath = (taskId: string) => `/v1/work-orders/${taskId}/status`;

export type StaffStatus = 'En route' | 'In progress';

/**
 * The job's status as the technician sees it: the backend's, or the last change saved on this device
 * and not yet sent ("Saved offline"). Changes go through the sync service (PATCH .../status).
 */
export function useTaskStatus(taskId: string, serverStatus: string | undefined) {
  const queued = useLiveQuery(
    async () => {
      const rows = await offlineDb().pendingActions.where('taskId').equals(taskId).sortBy('seq');
      const last = rows.filter((r) => r.path === statusPath(taskId)).at(-1);
      return (last?.body as { status?: StaffStatus } | undefined)?.status ?? null;
    },
    [taskId],
    null,
  );

  const setStatus = useCallback(
    async (status: StaffStatus) => {
      await syncService().enqueue({ method: 'PATCH', path: statusPath(taskId), body: { status }, taskId });
    },
    [taskId],
  );

  return { status: queued ?? serverStatus, savedOffline: queued !== null, setStatus };
}
