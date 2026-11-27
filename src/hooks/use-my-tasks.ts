'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { ApiError, apiError } from '@/lib/api/api-error';
import type { StaffTask } from '@/lib/api/types';
import { queryKeys } from '@/lib/query-client';
import { claimOfflineData, loadTasks, saveTasks } from '@/offline/db';

export interface MyTasks {
  /** In the backend's order: open first, by priority then due time. */
  tasks: StaffTask[];
  /** network: fresh from the backend. device: the copy saved on this phone (offline or server down). */
  source: 'network' | 'device';
  /** When this list was fetched from the backend (ms). */
  fetchedAt: number;
}

/**
 * Loads GET /v1/staff/me/work-orders and keeps a copy in IndexedDB for offline use. Without a network
 * (or when the backend is unreachable) it returns that copy instead. The store is first claimed for
 * `userId`, so a previous user's tasks are never shown.
 */
export async function fetchMyTasks(userId: string): Promise<MyTasks> {
  await claimOfflineData(userId);
  let result;
  try {
    result = await api.GET('/v1/staff/me/work-orders');
  } catch {
    return fromDevice();
  }
  const { data, error, response } = result;
  if (data) {
    await saveTasks(data);
    return { tasks: data, source: 'network', fetchedAt: Date.now() };
  }
  if (response.status >= 500) return fromDevice(apiError(response.status, error, 'Couldn’t load your tickets.'));
  throw apiError(response.status, error, 'Couldn’t load your tickets.');
}

async function fromDevice(cause?: ApiError): Promise<MyTasks> {
  const saved = await loadTasks();
  if (saved.cachedAt === null) throw cause ?? new ApiError(0, 'You’re offline and no tickets are saved on this phone yet.');
  return { tasks: saved.tasks, source: 'device', fetchedAt: saved.cachedAt };
}

/**
 * The signed-in technician's tasks. Socket events refresh it (use-live-events); it also re-checks
 * every minute because the backend does not yet tell the technician about a job the maintenance
 * agent has just allocated (work_order:assigned for new jobs goes to supervisors only).
 */
export function useMyTasks(userId: string) {
  return useQuery({
    queryKey: queryKeys.tasks,
    queryFn: () => fetchMyTasks(userId),
    // Run offline too, so the saved copy is shown instead of a paused query.
    networkMode: 'always',
    refetchInterval: 60_000,
  });
}
