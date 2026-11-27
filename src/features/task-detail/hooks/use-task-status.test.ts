import 'fake-indexeddb/auto';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { clearOfflineData, offlineDb, type PendingAction } from '@/offline/db';
import type { Acceptance, Rejection } from '@/offline/sync-service';
import { statusPath, useTaskStatus } from './use-task-status';

const W1 = '3f2b9c1e-7a6d-4c1b-9e2f-0a1b2c3d4e5f';

// The sync service's listeners, driven by hand: the test plays the part of a send.
const accepted = new Set<(a: Acceptance) => void>();
const rejected = new Set<(r: Rejection) => void>();
vi.mock('@/offline/sync-service', () => ({
  syncService: () => ({
    enqueue: vi.fn(),
    onAccepted: (l: (a: Acceptance) => void) => (accepted.add(l), () => accepted.delete(l)),
    onRejected: (l: (r: Rejection) => void) => (rejected.add(l), () => rejected.delete(l)),
  }),
}));

async function queue(status: string): Promise<PendingAction> {
  const action: PendingAction = { method: 'PATCH', path: statusPath(W1), body: { status }, taskId: W1, createdAt: Date.now(), attempts: 0 };
  const seq = (await offlineDb().pendingActions.add(action)) as number;
  return { ...action, seq };
}

/** Every status the screen showed (committed renders), in order. */
function track(serverStatus: string) {
  const seen: string[] = [];
  const hook = renderHook(
    ({ server }) => {
      const r = useTaskStatus(W1, server);
      useEffect(() => {
        if (r.status && seen.at(-1) !== r.status) seen.push(r.status);
      });
      return r;
    },
    { initialProps: { server: serverStatus } },
  );
  return { seen, ...hook };
}

beforeEach(async () => {
  await clearOfflineData(offlineDb());
  accepted.clear();
  rejected.clear();
});

describe('useTaskStatus', () => {
  it('shows a queued change as saved offline', async () => {
    const { result } = track('Assigned');
    expect(result.current.status).toBe('Assigned');
    await act(async () => void (await queue('En route')));
    await waitFor(() => expect(result.current.status).toBe('En route'));
    expect(result.current.savedOffline).toBe(true);
  });

  // Regression: the queue row is deleted before the backend's answer reaches My tasks. The previous status used to
  // flash in between, and a tap in that moment ("I'm on my way" again) acted on it.
  it('never falls back to the previous status while a sent change is on its way to the cache', async () => {
    const { result, rerender, seen } = track('Assigned');
    const action = await act(() => queue('En route'));
    await waitFor(() => expect(result.current.status).toBe('En route'));

    // Sent: the row leaves the queue, My tasks still says Assigned.
    await act(async () => void (await offlineDb().pendingActions.delete(action.seq!)));
    await waitFor(() => expect(result.current.savedOffline).toBe(false));
    expect(result.current.status).toBe('En route');

    // The answer arrives: the cache is patched, then the listeners hear about it.
    rerender({ server: 'En route' });
    act(() => accepted.forEach((l) => l({ action, body: { id: W1, status: 'En route' } })));
    expect(result.current.status).toBe('En route');
    expect(seen).toEqual(['Assigned', 'En route']);
  });

  it('goes back to the server status when the backend refuses the change', async () => {
    const { result } = track('Assigned');
    const action = await act(() => queue('En route'));
    await waitFor(() => expect(result.current.status).toBe('En route'));
    await act(async () => void (await offlineDb().pendingActions.delete(action.seq!)));
    await waitFor(() => expect(result.current.savedOffline).toBe(false));
    act(() => rejected.forEach((l) => l({ action, status: 409, message: 'Reassigned' })));
    expect(result.current.status).toBe('Assigned');
  });

  it('does not hold a change the backend answered before the queue update was seen', async () => {
    const { result } = track('Assigned');
    const action = await act(() => queue('En route'));
    await waitFor(() => expect(result.current.status).toBe('En route'));
    act(() => rejected.forEach((l) => l({ action, status: 409, message: 'Reassigned' })));
    await act(async () => void (await offlineDb().pendingActions.delete(action.seq!)));
    await waitFor(() => expect(result.current.status).toBe('Assigned'));
  });
});
