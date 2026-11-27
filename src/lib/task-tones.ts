import type { PillTone } from '@/components/ui/pill';

/** Statuses where the technician's part is done (mockup: "Completed", not counted as open). */
const DONE = ['Closed', 'Awaiting confirmation'];

export const isDone = (status: string) => DONE.includes(status);

/** Mockup staffApp(): P1 coral, P2 amber (warning), others plain. */
export function priorityTone(priority: string): PillTone {
  if (priority === 'P1') return 'danger';
  if (priority === 'P2') return 'warning';
  return 'neutral';
}

/**
 * Mockup sTone: to do plain, on the way / in progress blue, reopened or missed coral, closed green. Waiting states
 * ("Awaiting …") are amber (design-tokens: warning = waiting states).
 */
export function statusTone(status: string): PillTone {
  if (status === 'Reopened' || status === 'Missed') return 'danger';
  if (status.startsWith('Awaiting')) return 'warning';
  if (status === 'Closed') return 'success';
  if (status === 'En route' || status === 'In progress') return 'info';
  return 'neutral';
}

/** Message key (messages `status.*`) for the label the design shows for each backend status (mockup SLABEL). */
const STATUS_KEYS: Record<string, StatusKey> = {
  Assigned: 'assigned',
  Reopened: 'reopened',
  Missed: 'missed',
  'En route': 'enRoute',
  'In progress': 'inProgress',
  'Awaiting confirmation': 'awaitingConfirmation',
  Closed: 'closed',
};
export type StatusKey = 'assigned' | 'reopened' | 'missed' | 'enRoute' | 'inProgress' | 'awaitingConfirmation' | 'closed';

/** The status's message key, or null for a status this app doesn't know yet (show it as sent). */
export const statusKey = (status: string): StatusKey | null => STATUS_KEYS[status] ?? null;

/** "New" until the technician first opens the task on this device; never on closed jobs. */
export const isNew = (task: { id: string; status: string }, seen: ReadonlySet<string>) => task.status !== 'Closed' && !seen.has(task.id);
