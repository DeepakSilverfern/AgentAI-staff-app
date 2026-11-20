import type { PillTone } from '@/components/ui/pill';

/** Statuses where the technician's part is done (mockup: "Completed", not counted as open). */
const DONE = ['Closed', 'Awaiting confirmation'];

export const isDone = (status: string) => DONE.includes(status);

/** Mockup staffApp(): P1 coral, P2 saffron, others plain. */
export function priorityTone(priority: string): PillTone {
  if (priority === 'P1') return 'danger';
  if (priority === 'P2') return 'agent';
  return 'neutral';
}

/** Mockup staffApp(): reopened or missed coral, finished green, everything else blue. */
export function statusTone(status: string): PillTone {
  if (status === 'Reopened' || status === 'Missed') return 'danger';
  if (isDone(status)) return 'success';
  return 'info';
}

/** "New" until the technician first opens the task on this device; never on closed jobs. */
export const isNew = (task: { id: string; status: string }, seen: ReadonlySet<string>) => task.status !== 'Closed' && !seen.has(task.id);
