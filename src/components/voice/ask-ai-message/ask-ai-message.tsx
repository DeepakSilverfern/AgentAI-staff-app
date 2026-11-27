import type { ReactNode } from 'react';
import { AgentTrace, type AgentTraceStep } from '@/components/ui/agent-trace';
import { cn } from '@/lib/cn';
import { MicIcon } from '../mic-button';
import { PlayButton } from '../play-button';

/** What the next command must confirm (POST /v1/voice/command needs_confirmation). */
export type AskAiConfirm = 'approval' | 'access' | 'policy' | 'id_check';

export interface AskAiUserMessage {
  id: string;
  from: 'me';
  text: string;
  /** Said rather than typed: shows "Sent by voice". */
  voice?: boolean;
}

export interface AskAiAgentMessage {
  id: string;
  from: 'ai';
  text: string;
  /** Agent display name, e.g. "Work Order agent". Without it the bubble has no name row. */
  agent?: string | null;
  /** How the agent handled it. Without steps there is no "Completed N steps" pill. */
  steps?: AgentTraceStep[];
  source?: string | null;
  /** The command is waiting for a yes / no (or "ID checked"). */
  confirm?: AskAiConfirm | null;
}

export type AskAiMessage = AskAiUserMessage | AskAiAgentMessage;

export interface AskAiMessageLabels {
  sentByVoice: string;
  /** "Completed {count} steps" */
  completedSteps: (count: number) => string;
  play: string;
  stop: string;
}

export interface AskAiMessageProps {
  message: AskAiMessage;
  /** Initials for my avatar, e.g. "RK". */
  initials: string;
  labels: AskAiMessageLabels;
  /** This message is being read aloud. */
  playing?: boolean;
  /** Without it there is no play button (no speech synthesis). */
  onTogglePlay?: () => void;
  /** Under the reply, e.g. the confirm buttons. */
  children?: ReactNode;
}

export function SparkIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M11 3l1.9 6.1L19 11l-6.1 1.9L11 19l-1.9-6.1L3 11l6.1-1.9zM19 15l.8 1.9 1.7.8-1.7.8-.8 1.9-.8-1.9-1.7-.8 1.7-.8z" />
    </svg>
  );
}

/**
 * One message in the Ask AI log (mockup .msg). Mine: a surface card (18/6/18/18 corners) with my initials beside it.
 * The agent's: a square spark avatar and a bubble (6/20/20/20) with the agent's name, the "✓ Completed N steps"
 * pill that opens the steps, then the reply. Both have a meta row; replies get a play button. Presentational.
 */
export function AskAiMessageView({ message, initials, labels, playing = false, onTogglePlay, children }: AskAiMessageProps) {
  if (message.from === 'me') {
    return (
      <div className="flex max-w-[min(78%,620px)] items-start gap-2.5 self-end" data-from="me">
        <div className="flex min-w-0 flex-1 flex-col items-end gap-1.5">
          <p className="m-0 rounded-bubble rounded-se-tail border border-line bg-surface px-4 py-3 font-medium text-ink shadow-card">{message.text}</p>
          {message.voice && (
            <p className="m-0 flex items-center gap-1 px-1 text-label text-muted">
              <MicIcon size={12} />
              {labels.sentByVoice}
            </p>
          )}
        </div>
        <span aria-hidden="true" className="mt-0.5 grid h-avatar w-avatar flex-none place-items-center rounded-full bg-primary-soft text-label font-bold text-primary">
          {initials}
        </span>
      </div>
    );
  }

  const steps = message.steps ?? [];
  return (
    <div className="flex max-w-[min(86%,720px)] items-start gap-3 self-start" data-from="ai">
      <span aria-hidden="true" className="paint-mark grid h-mark w-mark flex-none place-items-center rounded-inner text-white shadow-mark">
        <SparkIcon />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div
          className={cn(
            'rounded-bubble rounded-ss-tail border bg-ai-bubble px-4.5 pb-4 pt-3.5 shadow-card transition-shadow',
            playing ? 'border-primary-line shadow-[0_0_0_4px_var(--primary-soft)]' : 'border-ai-bubble-border',
          )}
        >
          {message.agent && <p className="mb-2 font-display text-body font-bold tracking-[-0.01em] text-ink">{message.agent}</p>}
          {steps.length > 0 && <AgentTrace steps={steps} source={message.source} live={false} variant="steps" summary={labels.completedSteps(steps.length)} />}
          <p className="m-0 whitespace-pre-line text-body text-ink">{message.text}</p>
          {children && <div className="mt-3">{children}</div>}
        </div>
        {onTogglePlay && (
          <div className="flex min-h-touch items-center px-1">
            <PlayButton playing={playing} onToggle={onTogglePlay} labels={{ play: labels.play, stop: labels.stop }} />
          </div>
        )}
      </div>
    </div>
  );
}
