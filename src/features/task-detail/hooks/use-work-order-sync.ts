'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import type { EvidenceSummary } from '@/lib/api/types';
import { queryKeys } from '@/lib/query-client';
import { syncService } from '@/offline/sync-service';
import { applyAccepted, applyRejected, parseWorkOrderPath } from '../work-order-results';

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
