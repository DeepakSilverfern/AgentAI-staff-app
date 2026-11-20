import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useLiveEvents } from './use-live-events';

type Handler = (...args: unknown[]) => void;
const handlers: Record<string, Handler> = {};
let anyHandler: Handler | null = null;
const fakeSocket = {
  on: (e: string, h: Handler) => (handlers[e] = h),
  onAny: (h: Handler) => (anyHandler = h),
  removeAllListeners: vi.fn(),
  disconnect: vi.fn(),
};
vi.mock('@/lib/socket', () => ({ connectSocket: vi.fn(() => fakeSocket) }));

describe('useLiveEvents', () => {
  it('tracks connection state, invalidates queries and forwards events', () => {
    const qc = new QueryClient();
    const spy = vi.spyOn(qc, 'invalidateQueries');
    const onEvent = vi.fn();
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
    const { result, unmount } = renderHook(() => useLiveEvents(onEvent), { wrapper });

    expect(result.current).toBe('connecting');
    act(() => handlers.connect!());
    expect(result.current).toBe('connected');

    // A job assigned, reassigned or reopened for this technician refreshes My tasks.
    act(() => anyHandler!('work_order:assigned', { id: 'w1', reference: 'MNT-2384', status: 'Assigned' }));
    expect(spy).toHaveBeenCalledWith({ queryKey: ['tasks'] });
    expect(onEvent).toHaveBeenCalledWith('work_order:assigned', { id: 'w1', reference: 'MNT-2384', status: 'Assigned' });

    spy.mockClear();
    act(() => anyHandler!('work_order:reopened', { id: 'w1' }));
    expect(spy).toHaveBeenCalledWith({ queryKey: ['tasks'] });

    // Unrelated events refetch nothing.
    spy.mockClear();
    act(() => anyHandler!('visitor:updated', { id: 'v1' }));
    expect(spy).not.toHaveBeenCalled();

    act(() => anyHandler!('preferences:updated', { muted: true }));
    expect(spy).toHaveBeenCalledWith({ queryKey: ['preferences'] });

    act(() => handlers.disconnect!());
    expect(result.current).toBe('disconnected');
    unmount();
    expect(fakeSocket.disconnect).toHaveBeenCalled();
  });
});
