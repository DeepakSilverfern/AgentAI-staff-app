import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { SlaText } from '@/components/ui/sla-text';
import type { StaffTask } from '@/lib/api/types';
import { isDone, priorityTone, statusTone } from '@/lib/task-tones';

export interface TaskCardProps {
  task: StaffTask;
  isNew: boolean;
  /** A change or photo for this task is saved on the device and not yet synced. */
  savedOffline?: boolean;
  href: string;
  labels: { completed: string; new: string; savedOffline?: string };
  /** Fixed clock for the demo page and tests. */
  now?: Date;
}

/**
 * One job in My tasks (mockup staffApp): priority and status pills, title, place and visit window,
 * then the SLA countdown and a "New" marker until the task is first opened, and "Saved offline" while a change
 * made on this device hasn't reached the server. The whole card is the link.
 */
export function TaskCard({ task, isNew, savedOffline = false, href, labels, now }: TaskCardProps) {
  const where = task.unitCode ?? task.location;
  const done = isDone(task.status);
  return (
    <Card as="article" className="relative transition-colors hover:border-btn-hover" data-task={task.reference}>
      <div className="flex items-center justify-between gap-2">
        <Pill tone={priorityTone(task.priority)}>{task.priority}</Pill>
        <Pill tone={statusTone(task.status)}>{task.status}</Pill>
      </div>
      <h2 className="mt-2 text-card">
        <Link href={href} className="text-inherit no-underline after:absolute after:inset-0 after:rounded-[inherit] after:content-['']">
          {task.title}
        </Link>
      </h2>
      {(where || task.visitWindow) && <p className="mt-1 text-small text-muted">{[where, task.visitWindow].filter(Boolean).join(' · ')}</p>}
      <p className="mt-1 text-small">
        <SlaText dueAt={task.dueAt} doneLabel={done ? labels.completed : undefined} now={now} />
        {isNew && (
          <>
            {(task.dueAt || done) && <span className="text-muted"> · </span>}
            <b className="font-bold text-agent-ink">{labels.new}</b>
          </>
        )}
      </p>
      {savedOffline && (
        <p className="mt-2">
          <Pill tone="agent">{labels.savedOffline ?? 'Saved offline'}</Pill>
        </p>
      )}
    </Card>
  );
}
