import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type PillTone = 'neutral' | 'info' | 'success' | 'danger' | 'warning' | 'agent' | 'sample';

export interface PillProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: PillTone;
}

/** Mockup .pill variants: neutral, info, ok, warn, amber, agent (navy, mono, green live dot), sample. */
const tones: Record<PillTone, string> = {
  neutral: 'bg-sunk border-line text-ink-2',
  info: 'bg-pill-info text-pill-info-ink border-transparent',
  success: 'bg-pill-success text-pill-success-ink border-transparent',
  danger: 'bg-pill-danger text-pill-danger-ink border-transparent',
  warning: 'bg-pill-warning text-pill-warning-ink border-transparent',
  agent:
    'bg-pill-agent text-pill-agent-ink border-transparent font-mono !text-tab !font-medium tracking-[0.02em] ' +
    "before:h-1.5 before:w-1.5 before:flex-none before:rounded-full before:bg-success-bright before:content-['']",
  sample: 'bg-transparent border-dashed border-line text-muted !font-medium',
};

/** Status pill. Use tone="agent" for anything an AI agent did; "warning" for waiting states; "sample" marks demo figures. */
export function Pill({ tone = 'neutral', className, ...rest }: PillProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-label font-semibold',
        tones[tone],
        className,
      )}
      {...rest}
    />
  );
}

/** "<Agent> agent" pill, as on approvals and the activity feed. */
export function AgentPill({ agent, suffix = false }: { agent: string; suffix?: boolean }) {
  return <Pill tone="agent">{suffix ? `${agent} agent` : agent}</Pill>;
}
