'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { TraceTrack } from '@/components/ui/agent-trace';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { AiOrb } from '../ai-orb';
import { AskAiMessageView, SparkIcon, type AskAiMessage, type AskAiMessageLabels } from '../ask-ai-message';
import { MicIcon } from '../mic-button';
import { MuteToggle } from '../mute-toggle';

export type VoiceState = 'idle' | 'listening' | 'thinking';

export interface AskAiDialogLabels extends AskAiMessageLabels {
  title: string;
  /** Header status line by state (mockup aiStatusTxt). */
  statusIdle: string;
  statusListening: string;
  statusThinking: string;
  statusSpeaking: string;
  /** Context pill beside the title, e.g. "Your tickets, briefings and job updates". */
  context: string;
  /** Empty-state heading, e.g. "How can I help, Ravi?". */
  greeting: string;
  intro: string;
  /** Intro when this browser can't record. */
  introTypeOnly: string;
  listening: string;
  thinking: string;
  close: string;
  micStart: string;
  micStop: string;
  typePlaceholder: string;
  send: string;
  /** "Try" before the suggestion chips. */
  trySaying: string;
  mute: string;
  unmute: string;
  yes: string;
  no: string;
  idChecked: string;
  cancel: string;
  /** "or say “yes” or “no”" */
  sayYesNo: string;
  /** "or say “ID checked”" */
  sayIdChecked: string;
}

export interface AskAiDialogProps {
  open: boolean;
  onClose: () => void;
  state: VoiceState;
  messages: readonly AskAiMessage[];
  error?: string | null;
  /** My initials for the avatar beside my messages. */
  initials: string;
  /** Recording works in this browser: shows Speak. Default true. */
  canSpeak?: boolean;
  /** Start, or stop and send now. */
  onMic: () => void;
  /** A typed command, a suggestion, or a confirmation answer ("yes", "no", "ID checked"). */
  onCommand: (text: string) => void;
  suggestions?: readonly string[];
  muted: boolean;
  onToggleMute: () => void;
  muteDisabled?: boolean;
  /** The message being read aloud. */
  playingId?: string | null;
  /** Without it replies have no play button (no speech synthesis). */
  onTogglePlay?: (id: string) => void;
  labels: AskAiDialogLabels;
}

function ArrowIcon({ size = 15 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="rtl:-scale-x-100">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5h16v11H9l-5 4z" />
      <path d="M9 10h6" />
    </svg>
  );
}

const CLOSE_ICON = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

/**
 * The Ask AI popup (mockup aiModal): a large centred dialog over a blurred scrim (full screen under 760px). Header:
 * orb, "Ask AI" with its status, the context pill, mute and close. Body: a dotted log with the greeting and
 * suggestion cards when empty, else the conversation. Footer: "Try" chips and the composer (spark, input, Speak,
 * round send). Native <dialog>, so focus trapping, Escape and the top layer come from the browser. Presentational.
 */
export function AskAiDialog({
  open,
  onClose,
  state,
  messages,
  error,
  initials,
  canSpeak = true,
  onMic,
  onCommand,
  suggestions = [],
  muted,
  onToggleMute,
  muteDisabled,
  playingId = null,
  onTogglePlay,
  labels,
}: AskAiDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const inputId = useId();
  const [typed, setTyped] = useState('');
  const listening = state === 'listening';
  const busy = state !== 'idle';
  const speaking = playingId !== null;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal?.();
    if (!open && el.open) el.close?.();
  }, [open]);

  // Keep the newest message in view.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages.length, state, error]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = typed.trim();
    if (!text || busy) return;
    setTyped('');
    onCommand(text);
  };

  const empty = messages.length === 0 && !busy && !error;
  const last = messages.at(-1);
  const confirm = !busy && last?.from === 'ai' ? last.confirm : null;
  const status = listening ? labels.statusListening : busy ? labels.statusThinking : speaking ? labels.statusSpeaking : labels.statusIdle;

  const confirmRow = confirm ? (
    // The words the backend's confirmation step matches, whatever the screen language.
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="primary" onClick={() => onCommand(confirm === 'id_check' ? 'ID checked' : 'yes')}>
        {confirm === 'id_check' ? labels.idChecked : labels.yes}
      </Button>
      <Button size="sm" onClick={() => onCommand('no')}>
        {confirm === 'id_check' ? labels.cancel : labels.no}
      </Button>
      <span className="text-small text-muted">{confirm === 'id_check' ? labels.sayIdChecked : labels.sayYesNo}</span>
    </div>
  ) : null;

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-modal="true"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // Clicks on the ::backdrop land on the <dialog> itself.
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn(
        'z-sheet m-0 h-dvh max-h-none w-screen max-w-none flex-col overflow-hidden border-0 bg-surface p-0 text-ink @container open:flex',
        'backdrop:bg-scrim backdrop:backdrop-blur-[6px]',
        'min-[760px]:m-auto min-[760px]:h-[min(840px,calc(100dvh-40px))] min-[760px]:w-[min(1000px,calc(100vw-40px))] min-[760px]:rounded-sheet min-[760px]:shadow-float',
      )}
    >
      {open && (
        <>
          {/* Mockup .aim-h */}
          <header className="flex flex-none items-center gap-3 border-b border-line-2 bg-surface px-3.5 pb-3 pt-[max(12px,env(safe-area-inset-top))] @tablet:px-5 @tablet:py-3.5">
            <AiOrb state={listening ? 'listening' : busy ? 'thinking' : speaking ? 'speaking' : 'idle'} />
            <div className="min-w-0 flex-none">
              <h2 id={titleId} className="font-display text-section font-extrabold tracking-[-0.02em]">
                {labels.title}
              </h2>
              <p
                className={cn('m-0 mt-0.5 flex items-center gap-1.5 text-caption', listening ? 'text-danger' : busy || speaking ? 'text-primary' : 'text-muted')}
                aria-live="polite"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-1.5 w-1.5 flex-none rounded-full',
                    listening ? 'bg-danger' : busy ? 'animate-seg-pulse bg-primary motion-reduce:animate-none' : speaking ? 'bg-primary' : 'bg-success-bright',
                  )}
                />
                {status}
              </p>
            </div>
            <span className="ms-2.5 hidden min-w-0 shrink truncate rounded-full border border-line-2 bg-sunk px-2.5 py-1 text-caption text-muted @tablet:inline">
              {labels.context}
            </span>
            <div className="ms-auto flex flex-none items-center gap-2">
              <MuteToggle muted={muted} onToggle={onToggleMute} disabled={muteDisabled} labels={{ mute: labels.mute, unmute: labels.unmute }} />
              <Button iconOnly onClick={onClose} aria-label={labels.close} title={labels.close}>
                {CLOSE_ICON}
              </Button>
            </div>
          </header>

          {/* Mockup .aim-b: sunk, with a faint primary dot grid. */}
          <div
            ref={logRef}
            role="log"
            aria-live="polite"
            className="min-h-0 flex-1 overflow-y-auto bg-sunk bg-[radial-gradient(color-mix(in_srgb,var(--primary)_16%,transparent)_1px,transparent_1.3px)] bg-[length:22px_22px] px-3.5 py-5 @tablet:px-[34px] @tablet:pb-5 @tablet:pt-7"
          >
            {empty ? (
              // Mockup .aiempty: hero orb, greeting, suggestion cards.
              <div className="mx-auto flex w-full max-w-[640px] flex-col items-center py-5 text-center">
                <AiOrb size="lg" />
                <h3 className="mb-1.5 mt-5.5 font-display text-heading font-extrabold tracking-[-0.03em] @tablet:text-hero">{labels.greeting}</h3>
                <p className="mb-5.5 text-muted">{canSpeak ? labels.intro : labels.introTypeOnly}</p>
                <div className="grid w-full grid-cols-1 gap-2.5 @tablet:grid-cols-2">
                  {suggestions.slice(0, 6).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => onCommand(s)}
                      className="group flex min-h-touch-lg items-center gap-2.5 rounded-inner border border-line bg-surface p-3 text-start text-meta font-semibold text-ink shadow-card transition hover:-translate-y-px hover:border-primary-line motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                    >
                      <span aria-hidden="true" className="grid h-7 w-7 flex-none place-items-center rounded-btn-sm bg-primary-soft text-primary">
                        <ChatIcon />
                      </span>
                      <span className="min-w-0 flex-1">{s}</span>
                      <span aria-hidden="true" className="text-muted opacity-50 group-hover:text-primary group-hover:opacity-100">
                        <ArrowIcon />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto flex w-full max-w-[860px] flex-col gap-5">
                {messages.map((m) => (
                  <AskAiMessageView
                    key={m.id}
                    message={m}
                    initials={initials}
                    labels={labels}
                    playing={playingId === m.id}
                    onTogglePlay={onTogglePlay && m.from === 'ai' ? () => onTogglePlay(m.id) : undefined}
                  >
                    {m === last ? confirmRow : null}
                  </AskAiMessageView>
                ))}
                {busy && (
                  // Mockup pending reply: the trace track pulsing and what is happening.
                  <div className="flex items-center gap-3 self-start" role="status">
                    <span aria-hidden="true" className="paint-mark grid h-mark w-mark flex-none place-items-center rounded-inner text-white shadow-mark">
                      <SparkIcon />
                    </span>
                    <span className="flex items-center gap-2.5 rounded-bubble rounded-ss-tail border border-ai-bubble-border bg-ai-bubble px-4 py-3 font-mono text-count font-medium text-agent-ink">
                      <TraceTrack filled={listening ? 1 : 3} live />
                      {listening ? labels.listening : labels.thinking}
                    </span>
                  </div>
                )}
                {error && (
                  <p role="alert" className="m-0 self-start rounded-inner border border-banner-border bg-banner px-3.5 py-2.5 text-small font-semibold text-danger">
                    {error}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Mockup .aim-f */}
          <footer className="flex-none border-t border-line-2 bg-surface px-3 pb-[max(14px,env(safe-area-inset-bottom))] pt-2 @tablet:px-5 @tablet:pb-4.5 @tablet:pt-2.5">
            {!empty && suggestions.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-2.5 [scrollbar-width:none]">
                <span className="flex-none font-mono text-tab font-semibold uppercase tracking-[0.06em] text-muted">{labels.trySaying}</span>
                {suggestions.slice(0, 5).map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={busy}
                    onClick={() => onCommand(s)}
                    className="min-h-touch flex-none whitespace-nowrap rounded-full border border-line bg-surface px-3 text-caption font-semibold text-ink-2 transition-colors hover:border-primary-line hover:bg-primary-soft hover:text-primary disabled:opacity-45"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            {/* Mockup .aicomp: input row with the spark, then Speak and the round send. */}
            <form
              onSubmit={submit}
              className="rounded-bubble border border-line bg-surface py-2.5 pe-2.5 ps-3.5 shadow-card transition-shadow focus-within:border-primary focus-within:shadow-focus"
            >
              <div className="mb-1.5 flex items-center gap-2.5">
                <span aria-hidden="true" className="flex-none text-primary">
                  <SparkIcon size={18} />
                </span>
                <label htmlFor={inputId} className="sr-only">
                  {labels.typePlaceholder}
                </label>
                <input
                  id={inputId}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder={labels.typePlaceholder}
                  autoComplete="off"
                  enterKeyHint="send"
                  maxLength={500}
                  disabled={busy}
                  className="min-h-touch min-w-0 flex-1 border-0 bg-transparent text-body text-ink outline-none placeholder:text-muted"
                />
              </div>
              <div className="flex items-center justify-end gap-2 border-t border-line-2 pt-2">
                {canSpeak && (
                  <button
                    type="button"
                    onClick={onMic}
                    disabled={state === 'thinking'}
                    aria-pressed={listening}
                    className={cn(
                      'inline-flex min-h-touch items-center gap-1.5 rounded-full border px-3.5 text-ui font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45',
                      listening
                        ? 'animate-ring border-danger bg-danger text-white motion-reduce:animate-none'
                        : 'border-primary-line bg-primary-soft text-primary hover:border-primary',
                    )}
                  >
                    <MicIcon size={16} />
                    {listening ? labels.micStop : labels.micStart}
                  </button>
                )}
                <button
                  type="submit"
                  aria-label={labels.send}
                  title={labels.send}
                  disabled={busy || !typed.trim()}
                  className="paint-primary grid h-touch w-touch flex-none place-items-center rounded-full text-primary-action-ink shadow-primary disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ArrowIcon size={17} />
                </button>
              </div>
            </form>
          </footer>
        </>
      )}
    </dialog>
  );
}
