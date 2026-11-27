'use client';

import { useState } from 'react';
import type { StaffTask } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { isDone } from '@/lib/task-tones';
import { OnShiftCard } from '../on-shift-card';
import { TaskCard } from '../task-card';

export interface TaskListPanelLabels {
  /** Accessible name of the list, e.g. "My tasks". */
  title: string;
  onShift: string;
  offShift?: string;
  openTab: string;
  closedTab: string;
  emptyOpen: string;
  emptyClosed: string;
  completed: string;
  new: string;
  savedOffline: string;
}

export interface TaskListPanelProps {
  /** In the backend's order. */
  tasks: StaffTask[];
  /** Signed-in technician for the panel head. */
  name: string;
  details?: string | null;
  /** From GET /v1/me staffProfile.onShift; null or undefined hides the pill. */
  onShift?: boolean | null;
  /** The task shown beside the list; its row is highlighted and its tab is selected first. */
  currentId?: string;
  /** Ids already opened on this device; null while unknown (no "New" markers yet). */
  isNew: (task: StaffTask) => boolean;
  /** Ids with a change saved on the device and not yet synced. */
  unsynced: ReadonlySet<string>;
  labels: TaskListPanelLabels;
  /** The status as the design names it ("Assigned" -> "To do"). Default: the backend's status. */
  statusLabel?: (status: string) => string;
  className?: string;
  /** Fixed clock for the demo page and tests. */
  now?: Date;
}

/**
 * The technician's task list (mockup .slist): on-shift head, a segmented Open / Closed switch with counts,
 * then the tasks. Sticky beside the detail from 1024px of shell width. Presentational.
 */
export function TaskListPanel({ tasks, name, details, onShift, currentId, isNew, unsynced, labels, statusLabel, className, now }: TaskListPanelProps) {
  const open = tasks.filter((t) => !isDone(t.status));
  const closed = tasks.filter((t) => isDone(t.status));
  const current = tasks.find((t) => t.id === currentId);
  const [tab, setTab] = useState<'open' | 'closed'>(current && isDone(current.status) ? 'closed' : 'open');
  const shown = tab === 'open' ? open : closed;

  const tabButton = (value: 'open' | 'closed', label: string, count: number) => {
    const on = tab === value;
    return (
      <button
        type="button"
        aria-pressed={on}
        onClick={() => setTab(value)}
        className={cn(
          'flex min-h-touch items-center justify-center gap-2 rounded-btn-sm px-1.5 text-meta font-semibold transition-colors',
          on ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink',
        )}
      >
        {label}
        <span
          className={cn(
            'grid h-count min-w-count place-items-center rounded-full px-1.5 text-count font-bold',
            on ? 'bg-primary text-on-primary' : 'bg-line text-ink-2',
          )}
        >
          {count}
        </span>
      </button>
    );
  };

  return (
    <section
      aria-label={labels.title}
      className={cn('flex flex-col overflow-hidden rounded-bubble border border-card-border bg-surface shadow-card', className)}
    >
      <OnShiftCard name={name} details={details} onShift={onShift} labels={{ title: labels.onShift, offShift: labels.offShift }} />
      <div className="mx-3 mb-1.5 mt-3 grid grid-cols-2 gap-1 rounded-inner border border-line-2 bg-sunk p-1">
        {tabButton('open', labels.openTab, open.length)}
        {tabButton('closed', labels.closedTab, closed.length)}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-2.5 pb-3 pt-1.5">
        {shown.length === 0 ? (
          <p className="px-4 py-7 text-center text-meta text-muted">{tab === 'open' ? labels.emptyOpen : labels.emptyClosed}</p>
        ) : (
          shown.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              href={`/tasks/${task.id}`}
              current={task.id === currentId}
              isNew={isNew(task)}
              savedOffline={unsynced.has(task.id)}
              labels={{ completed: labels.completed, new: labels.new, savedOffline: labels.savedOffline }}
              statusLabel={statusLabel?.(task.status)}
              now={now}
            />
          ))
        )}
      </div>
    </section>
  );
}
