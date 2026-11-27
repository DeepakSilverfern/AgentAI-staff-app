'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useState } from 'react';
import { offlineDb } from '@/offline/db';
import { syncService } from '@/offline/sync-service';

export const statusPath = (taskId: string) => `/v1/work-orders/${taskId}/status`;

export type StaffStatus = 'En route' | 'In progress';

/** The newest status change for this task still in the device queue. */
type Queued = { seq: number; status: StaffStatus };

/**
 * The job's status as the technician sees it: the backend's, or the last change saved on this device
 * and not yet sent ("Saved offline"). Changes go through the sync service (PATCH .../status).
 *
 * When the sync service sends a change it removes it from the queue first and only then hands the backend's
 * answer to its listeners (useWorkOrderSync writes it into My tasks). Between the two, `serverStatus` is still the
 * cached status from before the change, so falling back to it would flash the previous status and let a tap act on
 * it. The change is therefore held until the server status matches it, or the sync service reports that write as
 * accepted (the cache now has the backend's answer) or rejected (the cached status is the right one again).
 */
export function useTaskStatus(taskId: string, serverStatus: string | undefined) {
  const queued = useLiveQuery(
    async (): Promise<Queued | null> => {
      const rows = await offlineDb().pendingActions.where('taskId').equals(taskId).sortBy('seq');
      const last = rows.filter((r) => r.path === statusPath(taskId)).at(-1);
      const status = (last?.body as { status?: StaffStatus } | undefined)?.status;
      return last?.seq !== undefined && status ? { seq: last.seq, status } : null;
    },
    [taskId],
    null,
  );

  // Writes the sync service has finished with (accepted or rejected), by queue seq.
  const [settled, setSettled] = useState<ReadonlySet<number>>(() => new Set());
  useEffect(() => {
    const sync = syncService();
    const done = ({ action }: { action: { path: string; seq?: number } }) => {
      if (action.path !== statusPath(taskId) || action.seq === undefined) return;
      const seq = action.seq;
      setSettled((s) => (s.has(seq) ? s : new Set(s).add(seq)));
    };
    const offAccepted = sync.onAccepted(done);
    const offRejected = sync.onRejected(done);
    return () => {
      offAccepted();
      offRejected();
    };
  }, [taskId]);

  // Derived during render (not in an effect), so the render where the queue empties already shows the held status.
  const [prev, setPrev] = useState<Queued | null>(queued);
  const [held, setHeld] = useState<Queued | null>(null);
  if (queued?.seq !== prev?.seq) {
    setPrev(queued);
    setHeld(queued === null ? prev : null);
  }

  const holding = held && !settled.has(held.seq) && serverStatus !== held.status ? held.status : null;

  const setStatus = useCallback(
    async (status: StaffStatus) => {
      await syncService().enqueue({ method: 'PATCH', path: statusPath(taskId), body: { status }, taskId });
    },
    [taskId],
  );

  return { status: queued?.status ?? holding ?? serverStatus, savedOffline: queued !== null, setStatus };
}
