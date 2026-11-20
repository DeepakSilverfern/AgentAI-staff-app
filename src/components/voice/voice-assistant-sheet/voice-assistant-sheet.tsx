'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet } from '@/components/ui/sheet';
import { MicButton } from '../mic-button';
import { MuteToggle } from '../mute-toggle';
import { PlayButton } from '../play-button';

export type VoiceState = 'idle' | 'listening' | 'thinking';

export interface VoiceAssistantSheetLabels {
  title: string;
  subtitle: string;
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
  trySaying: string;
  repliesOn: string;
  repliesMuted: string;
  mute: string;
  unmute: string;
  play: string;
  stop: string;
}

export interface VoiceAssistantSheetProps {
  open: boolean;
  onClose: () => void;
  state: VoiceState;
  /** What the technician said (live while listening). */
  heard?: string | null;
  /** The assistant's answer, e.g. "Opened MNT-2384: Thermostat not responding in bedroom at A-0907." */
  reply?: string | null;
  error?: string | null;
  onMic: () => void;
  /** False when this browser can't record: the mic is hidden and typing is offered. Default true. */
  canSpeak?: boolean;
  /** A typed command or a tapped suggestion. Without it, the typing row and suggestions are hidden. */
  onCommand?: (text: string) => void;
  /** "Try saying" chips (mockup VSUG.staff). */
  suggestions?: readonly string[];
  /** Voice replies mute (mockup .vtoggle). Without onToggleMute the row is hidden. */
  muted?: boolean;
  onToggleMute?: () => void;
  muteDisabled?: boolean;
  /** Play / stop for the reply. Without onToggleReply there is no play button. */
  replyPlaying?: boolean;
  onToggleReply?: () => void;
  children?: ReactNode;
  labels?: Partial<VoiceAssistantSheetLabels>;
}

const defaultLabels: VoiceAssistantSheetLabels = {
  title: 'Voice assistant',
  subtitle: 'Staff portal',
  intro: 'Tap the microphone and speak. Everything you can tap in this portal, you can ask for here.',
  introTypeOnly: 'Type a command below. Everything you can tap in this portal, you can ask for here.',
  listening: 'Listening… pause when you’re done',
  thinking: 'Working on it…',
  close: 'Close',
  micStart: 'Speak',
  micStop: 'Stop listening',
  typePlaceholder: 'Type a command',
  send: 'Go',
  trySaying: 'Try saying',
  repliesOn: 'Replies are read aloud',
  repliesMuted: 'Voice replies are muted',
  mute: 'Mute voice replies',
  unmute: 'Unmute voice replies',
  play: 'Read this aloud',
  stop: 'Stop reading',
};

/**
 * Voice commands panel (mockup drawVoice .vpanel): status, what was heard, the reply with a play button, typing as
 * a fallback, "Try saying" chips, the mute row and a large mic button. Presentational.
 */
export function VoiceAssistantSheet({
  open,
  onClose,
  state,
  heard,
  reply,
  error,
  onMic,
  canSpeak = true,
  onCommand,
  suggestions = [],
  muted = false,
  onToggleMute,
  muteDisabled,
  replyPlaying = false,
  onToggleReply,
  children,
  labels: partial,
}: VoiceAssistantSheetProps) {
  const labels = { ...defaultLabels, ...partial };
  const [typed, setTyped] = useState('');
  const busy = state !== 'idle';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = typed.trim();
    if (!text || busy || !onCommand) return;
    setTyped('');
    onCommand(text);
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={labels.title}
      description={labels.subtitle}
      closeLabel={labels.close}
      footer={
        canSpeak ? (
          <div className="flex justify-center">
            <MicButton listening={state === 'listening'} onClick={onMic} disabled={state === 'thinking'} labels={{ start: labels.micStart, stop: labels.micStop }} />
          </div>
        ) : undefined
      }
    >
      <div aria-live="polite" className="min-h-touch-lg">
        {busy && <p className="text-small font-semibold text-agent-ink">{state === 'listening' ? labels.listening : labels.thinking}</p>}
        {heard && <p className="mt-2 text-body font-semibold">“{heard}”</p>}
        {reply && state === 'idle' && (
          <div className="mt-2 flex items-start gap-2 rounded-inner border border-inner-border bg-inner p-3 text-body">
            <p className="m-0 min-w-0 flex-1">{reply}</p>
            {onToggleReply && <PlayButton playing={replyPlaying} onToggle={onToggleReply} labels={{ play: labels.play, stop: labels.stop }} />}
          </div>
        )}
        {error && <p className="mt-2 text-small text-danger">{error}</p>}
        {!busy && !heard && !reply && !error && <p className="text-small text-muted">{canSpeak ? labels.intro : labels.introTypeOnly}</p>}
        {children}
      </div>

      {onCommand && (
        <>
          <form onSubmit={submit} className="mt-3 flex gap-2">
            <Input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={labels.typePlaceholder}
              aria-label={labels.typePlaceholder}
              autoComplete="off"
              enterKeyHint="go"
              maxLength={500}
              className="min-w-0 flex-1"
            />
            <Button type="submit" disabled={busy || !typed.trim()}>
              {labels.send}
            </Button>
          </form>
          {suggestions.length > 0 && (
            <>
              <p className="mb-1.5 mt-3 text-small font-semibold text-muted">{labels.trySaying}</p>
              <div className="flex flex-wrap gap-1.5">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onCommand(s)}
                    disabled={busy}
                    className="min-h-touch-lg rounded-full border border-chip-border bg-chip px-3 text-small font-semibold text-chip-ink hover:bg-chip-hover disabled:opacity-45"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {onToggleMute && (
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3 text-small">
          <span>{muted ? labels.repliesMuted : labels.repliesOn}</span>
          <MuteToggle muted={muted} onToggle={onToggleMute} disabled={muteDisabled} labels={{ mute: labels.mute, unmute: labels.unmute }} />
        </div>
      )}
    </Sheet>
  );
}
