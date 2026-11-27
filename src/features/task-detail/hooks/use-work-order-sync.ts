'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import type { MyTasks } from '@/hooks/use-my-tasks';
import type { EvidenceSummary } from '@/lib/api/types';
import { queryKeys } from '@/lib/query-client';
import { syncService } from '@/offline/sync-service';
import { applyAccepted, applyRejected, parseWorkOrderPath } from '../work-order-results';

/** The status the backend set, from its answer to PATCH /v1/work-orders/{id}/status (the updated work order). */
function statusOf(path: string, body: unknown): { taskId: string; status: string } | null {
  const write = parseWorkOrderPath(path);
  if (write?.kind !== 'status' || !body || typeof body !== 'object') return null;
  const status = (body as { status?: unknown }).status;
  return typeof status === 'string' ? { taskId: write.taskId, status } : null;
}

/**
 * Applies the backend's answers to work order writes, whichever screen is open (mount once, in the shell):
 * the device store is updated by applyAccepted/applyRejected (already done by the service worker when it
 * sent the write: `remote`), then the screens are refreshed (evidence summary, My tasks).
 */
export function useWorkOrderSync(actorName: string) {
  const qc = useQueryClient();

  useEffect(() => {
    const sync = syncService();
    const offAccepted = sync.onAccepted(async (acceptance) => {
      // A status change: put the backend's answer into My tasks now, before anything is awaited, so the task screen
      // goes straight from the queued status to the confirmed one (useTaskStatus holds it until then). A My tasks
      // fetch already in flight may have started before the change reached the backend: cancel it, then refetch.
      const status = statusOf(acceptance.action.path, acceptance.body);
      if (status) {
        void qc.cancelQueries({ queryKey: queryKeys.tasks });
        qc.setQueryData<MyTasks>(queryKeys.tasks, (old) =>
          old ? { ...old, tasks: old.tasks.map((t) => (t.id === status.taskId ? { ...t, status: status.status } : t)) } : old,
        );
      }
      const write = acceptance.remote ? parseWorkOrderPath(acceptance.action.path) : await applyAccepted(acceptance, actorName);
      if (!write) return;
      if (write.kind === 'evidence') qc.setQueryData(queryKeys.evidence(write.taskId), acceptance.body as EvidenceSummary);
      if (write.kind === 'complete') void qc.invalidateQueries({ queryKey: queryKeys.evidence(write.taskId) });
      void qc.invalidateQueries({ queryKey: queryKeys.tasks });
    });
    const offRejected = sync.onRejected(async (rejection) => {
      const write = rejection.remote ? parseWorkOrderPath(rejection.action.path) : await applyRejected(rejection);
      if (write) void qc.invalidateQueries({ queryKey: queryKeys.tasks });
    });
    return () => {
      offAccepted();
      offRejected();
    };
  }, [qc, actorName]);
}
