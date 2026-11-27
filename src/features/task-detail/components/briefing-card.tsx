import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';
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
  return <div className="mt-2.5 rounded-inner border border-inner-border bg-inner px-3.5 py-3 text-meta">{children}</div>;
}

/** Field tile (mockup .ft): mono uppercase label over a 15px value. amber: access notes (often a pet or key warning). */
function Tile({ label, children, wide, tone }: { label: string; children: ReactNode; wide?: boolean; tone?: 'amber' }) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col gap-1 rounded-inner border px-3 py-2.5',
        wide && 'col-span-full',
        tone === 'amber' ? 'border-[color-mix(in_srgb,var(--warning)_35%,transparent)] bg-warning-soft' : 'border-line-2 bg-sunk',
      )}
    >
      <dt className="font-mono text-eyebrow font-medium uppercase text-muted">{label}</dt>
      <dd className={cn('m-0 text-card font-semibold', tone === 'amber' && 'text-warning-ink')}>{children}</dd>
    </div>
  );
}

/**
 * The Work Order agent's briefing (mockup .card.brief with .ftiles): where, when, SLA, access, resident as
 * field tiles, the agent's summary, what the resident said, their photo with the AI read, and earlier jobs.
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
      <h2 className="mt-3 text-card">{props.title}</h2>
      <dl className="m-0 mt-3.5 grid grid-cols-1 gap-2.5 @tablet:grid-cols-2 @desk:grid-cols-3">
        <Tile label={labels.where}>{props.where}</Tile>
        {props.when && <Tile label={labels.when}>{props.when}</Tile>}
        <Tile label={labels.sla}>
          <SlaText dueAt={props.dueAt} doneLabel={props.done ? labels.completed : undefined} now={props.now} />
        </Tile>
        {props.access && (
          <Tile label={labels.access} wide tone="amber">
            {props.access}
          </Tile>
        )}
        {props.residentName && (
          <Tile label={labels.resident} wide>
            {props.residentName}
          </Tile>
        )}
      </dl>
      {props.summary && <p className="mt-3 text-ui text-ink-2">{props.summary}</p>}
      {props.residentNotes && (
        <Inner>
          <b>{labels.residentSays}</b> {props.residentNotes}
        </Inner>
      )}
      {props.photo && (
        <figure className="m-0 mt-3 flex flex-wrap items-center gap-3.5">
          {/* Signed or local URL: next/image can't optimise it. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={props.photo.src} alt={labels.photoCaption} className="max-h-60 w-auto max-w-[180px] rounded-inner object-cover" />
          <figcaption className="min-w-0 flex-1 text-small text-muted">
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
          <p className="mt-2.5 font-mono text-count font-medium text-agent-ink" role="status">
            {labels.preparing}
          </p>
        </>
      )}
    </Card>
  );
}
