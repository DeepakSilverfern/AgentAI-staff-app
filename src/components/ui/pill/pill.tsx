import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type PillTone = 'neutral' | 'info' | 'success' | 'danger' | 'agent' | 'sample';

export interface PillProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: PillTone;
}

const tones: Record<PillTone, string> = {
  neutral: 'bg-sunk border-line',
  info: 'bg-pill-info text-pill-info-ink border-transparent',
  success: 'bg-pill-success text-pill-success-ink border-transparent',
  danger: 'bg-pill-danger text-pill-danger-ink border-transparent',
  agent: 'bg-pill-agent text-pill-agent-ink border-transparent',
  sample: 'bg-transparent border-dashed border-line text-muted font-medium',
};

/** Status pill. Use tone="agent" for anything an AI agent did; "sample" marks demo figures. */
export function Pill({ tone = 'neutral', className, ...rest }: PillProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-label font-semibold',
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
