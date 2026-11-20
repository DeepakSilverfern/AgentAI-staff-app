'use client';

import { cn } from '@/lib/cn';
import { AGENT_STAGES, stageIndex, stageLabel } from './stages';

export interface AgentTraceStep {
  stage: string;
  text: string;
}

export interface AgentTraceProps {
  steps: AgentTraceStep[];
  /** Policy or data source the agent used, e.g. "Community Handbook v3.2, §7.1". */
  source?: string | null;
  /** True while the run is in progress: segments pulse left to right and the current stage is shown. */
  live: boolean;
  /** Summary text when finished. */
  summary?: string;
  className?: string;
}

/** Number of segments to fill: furthest known stage reached, else one per step. */
function reached(steps: AgentTraceStep[]): number {
  const known = steps.map((s) => stageIndex(s.stage)).filter((i) => i >= 0);
  const n = known.length ? Math.max(...known) + 1 : steps.length;
  return Math.min(n, AGENT_STAGES.length);
}

/** The five-segment track on its own, e.g. the voice assistant's listening indicator (all lit, pulsing). */
export function TraceTrack({ filled, live }: { filled: number; live: boolean }) {
  // While live the current stage counts as reached, so at least one segment is lit.
  const lit = live ? Math.max(filled, 1) : filled;
  return (
    <span className="inline-flex gap-[3px]" aria-hidden="true" data-testid="trace-track">
      {AGENT_STAGES.map((stage, i) => (
        <span
          key={stage}
          data-on={i < lit ? 'true' : 'false'}
          className={cn(
            'h-seg w-seg rounded-seg transition-colors duration-200 motion-reduce:transition-none',
            i < lit ? 'bg-agent' : 'bg-line',
            live && 'animate-seg-pulse motion-reduce:animate-none motion-reduce:opacity-70',
          )}
          style={live ? { animationDelay: `${i * 150}ms` } : undefined}
        />
      ))}
    </span>
  );
}

/**
 * The signature agent trace: five segments for Understand, Check, Decide, Execute, Follow through.
 * Live: pulses and names the current stage. Done: expands to show each step and the source.
 */
export function AgentTrace({ steps, source, live, summary = 'How this was handled', className }: AgentTraceProps) {
  const filled = reached(steps);

  if (live) {
    const current = steps.length ? stageLabel(steps[steps.length - 1]!.stage) : AGENT_STAGES[0];
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn('mb-2 flex items-center gap-2 text-caption font-semibold text-agent-ink', className)}
      >
        <TraceTrack filled={filled} live />
        <span>{current}…</span>
      </div>
    );
  }

  return (
    <details className={cn('group mb-2', className)}>
      <summary className="flex cursor-pointer list-none items-center gap-2 text-label font-semibold text-agent-ink [&::-webkit-details-marker]:hidden">
        <TraceTrack filled={filled} live={false} />
        <span>{summary}</span>
      </summary>
      <ol className="mt-2 list-decimal rounded-control bg-trace-box py-2.5 pe-3 ps-7 text-caption text-ink">
        {steps.map((step, i) => (
          <li key={`${step.stage}-${i}`} className="my-0.5">
            <b className="text-agent-ink">{stageLabel(step.stage)}:</b> {step.text}
          </li>
        ))}
      </ol>
      {source && <p className="mt-1.5 text-label text-agent-ink">Source: {source}</p>}
    </details>
  );
}
