'use client';

import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { queryKeys } from '@/lib/query-client';
import { connectSocket } from '@/lib/socket';

/**
 * Socket event -> queries to refetch (events in docs/api-contract/events.md and the backend's event list).
 * The backend sends work_order:assigned to the technician when a job is assigned, reassigned or reopened;
 * the others reach staff who also hold a supervisor or concierge role. Any of them may change My tasks.
 */
export const EVENT_INVALIDATIONS: Record<string, QueryKey[]> = {
  'work_order:assigned': [queryKeys.tasks],
  'work_order:updated': [queryKeys.tasks],
  'work_order:reopened': [queryKeys.tasks],
  'work_order:closed': [queryKeys.tasks],
  'work_order:missed': [queryKeys.tasks],
  'work_order:sla_at_risk': [queryKeys.tasks],
  'emergency:followup': [queryKeys.tasks],
  'preferences:updated': [queryKeys.preferences],
};

export type ConnectionState = 'connecting' | 'connected' | 'disconnected';
export type LiveEventHandler = (event: string, payload: unknown) => void;

/**
 * Opens one socket for the signed-in session and invalidates matching queries on each event.
 * onEvent sees every event too.
 */
export function useLiveEvents(onEvent?: LiveEventHandler): ConnectionState {
  const qc = useQueryClient();
  const [state, setState] = useState<ConnectionState>('connecting');
  const handler = useRef(onEvent);
  handler.current = onEvent;

  useEffect(() => {
    const socket = connectSocket();
    socket.on('connect', () => setState('connected'));
    socket.on('disconnect', () => setState('disconnected'));
    socket.on('connect_error', () => setState('disconnected'));
    socket.onAny((event: string, payload: unknown) => {
      for (const key of EVENT_INVALIDATIONS[event] ?? []) void qc.invalidateQueries({ queryKey: key });
      handler.current?.(event, payload);
    });
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [qc]);

  return state;
}
