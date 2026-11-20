import { Card } from '@/components/ui/card';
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
      <ol className="m-0 list-none p-0">
        {entries.map((e, i) => (
          <li key={i} className="flex gap-3 border-t border-line py-2 text-small first:border-t-0">
            <time className="min-w-[42px] text-muted" dateTime={new Date(e.at).toISOString()}>
              {formatTime(new Date(e.at))}
            </time>
            <span>{e.text}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
