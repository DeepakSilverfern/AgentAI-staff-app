'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect } from 'react';
import { markTaskSeen, offlineDb } from '@/offline/db';

/** Ids of tasks already opened on this device; null until IndexedDB has answered (avoids a "New" flash). */
export function useSeenTaskIds(): ReadonlySet<string> | null {
  return useLiveQuery(async () => new Set(await offlineDb().seen.toCollection().primaryKeys()), [], null) ?? null;
}

/** Marks a task as opened, which clears its "New" marker. */
export function useMarkTaskSeen(id: string | undefined) {
  useEffect(() => {
    if (id) void markTaskSeen(id);
  }, [id]);
}
