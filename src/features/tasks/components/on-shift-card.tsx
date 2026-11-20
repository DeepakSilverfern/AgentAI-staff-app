import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';

export interface OnShiftCardProps {
  /** Tasks not yet finished (assigned, en route, in progress, reopened, missed). */
  openCount: number;
  /** Shift and base, e.g. "07:00–16:00 · Tower A", when the backend provides them. */
  details?: string | null;
  labels: { title: string; open: (count: number) => string };
}

/** Top of My tasks (mockup staffApp): on-shift status and how many jobs are open. */
export function OnShiftCard({ openCount, details, labels }: OnShiftCardProps) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <b className="text-body font-bold">{labels.title}</b>
          {details && <div className="text-small text-muted">{details}</div>}
        </div>
        <Pill tone="success">{labels.open(openCount)}</Pill>
      </div>
    </Card>
  );
}
