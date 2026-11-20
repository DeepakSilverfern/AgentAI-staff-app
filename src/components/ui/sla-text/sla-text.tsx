'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { slaLabel } from '@/lib/format';

export interface SlaTextProps {
  /** Due time from the backend (ISO). Nothing is shown without one. */
  dueAt: string | null;
  /** Finished jobs show this instead of a countdown, e.g. "Completed". */
  doneLabel?: string;
  /** Fixed clock for tests and the demo page; otherwise the label refreshes every minute. */
  now?: Date;
  className?: string;
}

/** Re-renders once a minute so "Due in 3 h" keeps counting on a screen left open. */
function useMinuteClock(fixed?: Date): Date {
  const [now, setNow] = useState(() => fixed ?? new Date());
  useEffect(() => {
    if (fixed) return;
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, [fixed]);
  return fixed ?? now;
}

/** "Due in 3 h" in muted text, or "Overdue by 2 h" in coral (danger) when the due time has passed. */
export function SlaText({ dueAt, doneLabel, now, className }: SlaTextProps) {
  const clock = useMinuteClock(now);
  if (doneLabel) return <span className={cn('text-muted', className)}>{doneLabel}</span>;
  if (!dueAt) return null;
  const { text, overdue } = slaLabel(dueAt, clock);
  return (
    <time dateTime={dueAt} className={cn(overdue ? 'font-semibold text-danger' : 'text-muted', className)} data-overdue={overdue || undefined}>
      {text}
    </time>
  );
}
