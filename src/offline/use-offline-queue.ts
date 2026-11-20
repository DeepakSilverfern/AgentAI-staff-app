'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useSyncExternalStore } from 'react';
import { offlineDb } from './db';
import { syncService, type SyncState, type Acceptance, type Rejection } from './sync-service';

/** Message the service worker posts to open pages after it sent a queued write (Background Sync). */
export type SwSyncMessage = { source: 'staff-sync'; type: 'accepted'; acceptance: Acceptance } | { source: 'staff-sync'; type: 'rejected'; rejection: Rejection };

const idle: SyncState = { syncing: false, nextRetryAt: null };

/**
 * Writes (including completion photos) saved on this device and not yet accepted by the backend ("Saved offline"),
 * and whether they are being sent. Mount once in the shell: it sends the queue when the app opens, when the
 * browser comes back online and when the app returns to the foreground, and passes on what the service worker
 * synced in the background.
 */
export function useOfflineQueue(): { pending: number } & SyncState {
  useEffect(() => {
    const sync = syncService();
    const flush = () => void sync.flush();
    const onVisible = () => {
      if (document.visibilityState === 'visible') flush();
    };
    const onMessage = (event: MessageEvent<SwSyncMessage>) => {
      const data = event.data;
      if (data?.source !== 'staff-sync') return;
      void sync.relay(data.type === 'accepted' ? { type: 'accepted', acceptance: data.acceptance } : { type: 'rejected', rejection: data.rejection });
    };
    flush();
    window.addEventListener('online', flush);
    document.addEventListener('visibilitychange', onVisible);
    navigator.serviceWorker?.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('online', flush);
      document.removeEventListener('visibilitychange', onVisible);
      navigator.serviceWorker?.removeEventListener('message', onMessage);
    };
  }, []);

  const state = useSyncExternalStore(
    (cb) => syncService().subscribe(cb),
    () => syncService().getState(),
    () => idle,
  );

  const pending = useLiveQuery(async () => {
    const db = offlineDb();
    return (await db.pendingActions.count()) + (await db.pendingUploads.count());
  }, [], 0);
  return { pending, ...state };
}

/** Tasks with a write or photo saved on this device and not yet synced (the "Saved offline" mark on each card). */
export function usePendingTaskIds(): ReadonlySet<string> {
  return useLiveQuery(
    async () => {
      const db = offlineDb();
      const [actions, uploads] = await Promise.all([db.pendingActions.toArray(), db.pendingUploads.toArray()]);
      return new Set([...actions.map((a) => a.taskId), ...uploads.map((u) => u.taskId)].filter((id): id is string => Boolean(id)));
    },
    [],
    new Set<string>(),
  );
}
