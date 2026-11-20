import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { Pill } from '@/components/ui/pill';
import { SlaText } from '@/components/ui/sla-text';
import { priorityTone } from '@/lib/task-tones';

export interface BriefingHistoryItem {
  reference: string;
  title: string;
  status: string;
}

export interface BriefingCardLabels {
  badge: string;
  where: string;
  when: string;
  sla: string;
  access: string;
  resident: string;
  residentSays: string;
  photoCaption: string;
  history: string;
  noHistory: string;
  repeat: string;
  completed: string;
  /** Shown while the agent's part (access, resident, history) is still loading. */
  preparing: string;
}

export interface BriefingCardProps {
  title: string;
  priority: string;
  where: string;
  when: string | null;
  dueAt: string | null;
  /** The technician's part is done: the SLA line shows labels.completed. */
  done?: boolean;
  /** Access instructions from the agent, including any pet warning. Null until the briefing has loaded. */
  access: string | null;
  residentName: string | null;
  residentNotes: string | null;
  /** The agent's written summary. */
  summary?: string | null;
  /** Resident's photo and what the AI read from it. */
  photo?: { src: string; aiRead: string } | null;
  /** Previous jobs at this location; null until the briefing has loaded. */
  history: BriefingHistoryItem[] | null;
  isRepeat: boolean;
  labels: BriefingCardLabels;
  /** Beside the priority, e.g. a PlayButton that reads the briefing aloud. */
  action?: ReactNode;
  /** Fixed clock for the demo page and tests. */
  now?: Date;
}

function Inner({ children }: { children: ReactNode }) {
  return <div className="mt-2 rounded-inner border border-inner-border bg-inner p-2.5 text-small">{children}</div>;
}

/**
 * The Work Order agent's briefing (mockup staffTask): where, when, SLA, access, resident, what the
 * resident said, their photo with the AI read, and earlier jobs at the same place.
 */
export function BriefingCard(props: BriefingCardProps) {
  const { labels } = props;
  const history = props.history;
  return (
    <Card highlight="agent" aria-label={labels.badge}>
      <div className="flex items-center justify-between gap-2">
        <Pill tone="agent">{labels.badge}</Pill>
        <div className="flex items-center gap-2">
          <Pill tone={priorityTone(props.priority)}>{props.priority}</Pill>
          {props.action}
        </div>
      </div>
      <h2 className="mt-2 text-card">{props.title}</h2>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-small">
        <dt className="text-muted">{labels.where}</dt>
        <dd className="font-semibold">{props.where}</dd>
        {props.when && (
          <>
            <dt className="text-muted">{labels.when}</dt>
            <dd className="font-semibold">{props.when}</dd>
          </>
        )}
        <dt className="text-muted">{labels.sla}</dt>
        <dd className="font-semibold">
          <SlaText dueAt={props.dueAt} doneLabel={props.done ? labels.completed : undefined} now={props.now} />
        </dd>
        {props.access && (
          <>
            <dt className="text-muted">{labels.access}</dt>
            <dd className="font-medium">{props.access}</dd>
          </>
        )}
        {props.residentName && (
          <>
            <dt className="text-muted">{labels.resident}</dt>
            <dd className="font-semibold">{props.residentName}</dd>
          </>
        )}
      </dl>
      {props.summary && <p className="mt-2 text-small text-muted">{props.summary}</p>}
      {props.residentNotes && (
        <Inner>
          <b>{labels.residentSays}</b> {props.residentNotes}
        </Inner>
      )}
      {props.photo && (
        <figure className="m-0 mt-2">
          {/* Signed or local URL: next/image can't optimise it. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={props.photo.src} alt={labels.photoCaption} className="max-h-60 w-auto max-w-full rounded-inner object-cover" />
          <figcaption className="mt-1 text-small text-muted">
            {labels.photoCaption} {props.photo.aiRead}
          </figcaption>
        </figure>
      )}
      {history ? (
        <Inner>
          <b>{labels.history}</b>{' '}
          {history.length ? `${history.map((h) => `${h.reference} ${h.title} (${h.status})`).join('; ')}.` : labels.noHistory}
          {props.isRepeat && ` ${labels.repeat}`}
        </Inner>
      ) : (
        <>
          {props.isRepeat && <Inner>{labels.repeat}</Inner>}
          <p className="mt-2 text-small text-muted" role="status">
            {labels.preparing}
          </p>
        </>
      )}
    </Card>
  );
}
