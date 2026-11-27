import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { formatTime } from '@/lib/format';

export interface TimelineEntry {
  /** ISO time or ms. */
  at: string | number;
  text: string;
}

export interface TimelineProps {
  title: string;
  /** Newest first. */
  entries: TimelineEntry[];
}

/** What happened on the job, newest first, with Dubai times (mockup staffTask "Timeline"). */
export function Timeline({ title, entries }: TimelineProps) {
  if (!entries.length) return null;
  return (
    <Card title={title}>
      {/* Mockup .tl: dots on a line, newest highlighted, mono times. */}
      <ol className="m-0 list-none p-0">
        {entries.map((e, i) => (
          <li
            key={i}
            className={cn(
              'relative grid grid-cols-[46px_1fr] gap-3 pb-3 ps-4.5 text-small last:pb-0',
              "before:absolute before:start-0 before:top-[5px] before:h-[9px] before:w-[9px] before:rounded-full before:border-2 before:content-['']",
              i === 0 ? 'before:border-primary before:bg-primary before:shadow-[0_0_0_3px_var(--primary-soft)]' : 'before:border-primary-line before:bg-surface',
              "after:absolute after:-bottom-px after:start-[4px] after:top-[17px] after:w-[1.5px] after:bg-line after:content-[''] last:after:hidden",
            )}
          >
            <time className="font-mono text-count font-medium leading-[1.6] text-muted" dateTime={new Date(e.at).toISOString()}>
              {formatTime(new Date(e.at))}
            </time>
            <span>{e.text}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
