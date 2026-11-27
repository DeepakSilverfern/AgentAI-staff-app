import Link from 'next/link';
import { CategoryIcon } from '@/components/shared/category-icon';
import { Card } from '@/components/ui/card';
import type { StaffTask } from '@/lib/api/types';

export interface UpNextCardProps {
  task: StaffTask;
  href: string;
  /** The Work Order agent's summary, once the briefing has loaded. */
  briefing?: string | null;
  labels: { upNext: string; open: string; aiBriefing: string };
}

export function SparkIcon({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" />
    </svg>
  );
}

/** The next open job (mockup .upnext): eyebrow, category tile, title, place and window, Open task, AI briefing box. */
export function UpNextCard({ task, href, briefing, labels }: UpNextCardProps) {
  const where = task.unitCode ?? task.location;
  return (
    <Card aria-label={labels.upNext} className="!px-5.5 !py-5">
      <span className="mb-3 inline-block font-mono text-tab font-semibold uppercase tracking-[0.08em] text-primary">{labels.upNext}</span>
      <div className="flex flex-wrap items-center gap-4">
        <CategoryIcon category={task.category ?? ''} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="text-dialog tracking-[-0.02em]">{task.title}</h2>
          {(where || task.visitWindow) && <p className="mt-1 text-muted">{[where, task.visitWindow].filter(Boolean).join(' · ')}</p>}
        </div>
        <Link
          href={href}
          className="paint-primary inline-flex min-h-touch-lg items-center justify-center gap-2 rounded-control border border-[color:var(--primary-action-border)] px-5 text-ui font-semibold text-primary-action-ink no-underline shadow-primary hover:border-primary-hover hover:bg-primary-hover"
        >
          {labels.open}
          <span aria-hidden="true" className="rtl:-scale-x-100">→</span>
        </Link>
      </div>
      {briefing && (
        <p className="mt-4 flex gap-2.5 rounded-inner border border-line-2 bg-sunk px-3.5 py-3 text-meta text-ink-2">
          <span className="paint-orb grid h-6.5 w-6.5 flex-none place-items-center rounded-btn-sm text-white">
            <SparkIcon />
          </span>
          <span>
            <b className="mb-0.5 block text-small text-ink">{labels.aiBriefing}</b>
            {briefing}
          </span>
        </p>
      )}
    </Card>
  );
}
