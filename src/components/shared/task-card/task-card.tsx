import Link from 'next/link';
import { Pill } from '@/components/ui/pill';
import { SlaText } from '@/components/ui/sla-text';
import type { StaffTask } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { isDone, priorityTone, statusTone } from '@/lib/task-tones';
import { CategoryIcon } from '../category-icon';

export interface TaskCardProps {
  task: StaffTask;
  isNew: boolean;
  /** A change or photo for this task is saved on the device and not yet synced. */
  savedOffline?: boolean;
  href: string;
  /** The task open beside the list (mockup .sitem[aria-current]). */
  current?: boolean;
  labels: { completed: string; new: string; savedOffline?: string };
  /** The status as the design names it, e.g. "To do" for Assigned. Default: the backend's status. */
  statusLabel?: string;
  /** Fixed clock for the demo page and tests. */
  now?: Date;
}

/**
 * One job in the task list (mockup .sitem): category tile, title, place and visit window, priority and SLA,
 * the status pill on the end side with a badge dot while the task is new (not yet opened on this device), and
 * "Saved offline" while a change made on this device hasn't reached the server. The whole row is the link.
 */
export function TaskCard({ task, isNew, savedOffline = false, href, current = false, labels, statusLabel, now }: TaskCardProps) {
  const where = task.unitCode ?? task.location;
  const done = isDone(task.status);
  return (
    <article
      className={cn(
        'relative flex items-center gap-3 rounded-inner border px-2.5 py-3 transition-colors',
        current ? 'border-primary-line bg-primary-soft' : 'border-transparent hover:bg-sunk',
      )}
      data-task={task.reference}
    >
      <CategoryIcon category={task.category ?? ''} />
      <div className="min-w-0 flex-1">
        <h2 className="text-ui font-bold leading-[1.3]">
          <Link
            href={href}
            aria-current={current ? 'page' : undefined}
            className="text-inherit no-underline after:absolute after:inset-0 after:rounded-[inherit] after:content-['']"
          >
            {task.title}
          </Link>
        </h2>
        {(where || task.visitWindow) && <p className="mt-0.5 text-caption text-muted">{[where, task.visitWindow].filter(Boolean).join(' · ')}</p>}
        <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-caption">
          <Pill tone={priorityTone(task.priority)} className="!px-1.5 font-mono !text-tab">
            {task.priority}
          </Pill>
          <SlaText dueAt={task.dueAt} doneLabel={done ? labels.completed : undefined} now={now} />
          {savedOffline && <Pill tone="warning">{labels.savedOffline ?? 'Saved offline'}</Pill>}
        </p>
      </div>
      <div className="flex flex-none flex-col items-end gap-1.5 self-start">
        <Pill tone={statusTone(task.status)} className="font-bold">
          {statusLabel ?? task.status}
        </Pill>
        {isNew && (
          <span title={labels.new} className="flex items-center">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-badge shadow-[0_0_0_3px_color-mix(in_srgb,var(--badge)_20%,transparent)]" />
            <span className="sr-only">{labels.new}</span>
          </span>
        )}
      </div>
    </article>
  );
}
