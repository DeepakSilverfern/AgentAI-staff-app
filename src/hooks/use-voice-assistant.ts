'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { briefingText, planStaffActions, staffScreenContext, type StaffStep } from '@/components/voice/staff-commands';
import type { VoiceState } from '@/components/voice/ask-ai-dialog';
import type { AskAiAgentMessage, AskAiMessage } from '@/components/voice/ask-ai-message';
import { fetchBriefing } from '@/features/task-detail/hooks/use-briefing';
import { applyVoiceChange } from '@/features/task-detail/voice-results';
import { api } from '@/lib/api/client';
import { ApiError, unwrap } from '@/lib/api/api-error';
import type { EvidenceSummary, VoiceResult, VoiceTranscript } from '@/lib/api/types';
import { queryKeys } from '@/lib/query-client';
import { agentName, traceSteps } from '@/lib/trace-steps';
import { fetchMyTasks, type MyTasks } from './use-my-tasks';
import { useAudioPlayer } from './use-audio-player';
import { requestVoiceFocus } from './use-voice-focus';
import { RecorderError, useVoiceRecorder, type RecorderErrorCode } from './use-voice-recorder';

let nextId = 0;
const messageId = () => `vm-${Date.now().toString(36)}-${(nextId++).toString(36)}`;

export interface VoiceMessages {
  nothingHeard: string;
  failed: string;
  recorder: Record<RecorderErrorCode, string>;
  /** By HTTP status from /v1/voice/transcribe and /v1/voice/command. */
  http: { forbidden: string; tooLong: string; unreadable: string; rateLimited: string; unavailable: string };
}

/** File name with an extension the backend's transcriber recognises. */
function audioName(blob: Blob): string {
  if (blob.type.includes('mp4')) return 'voice.m4a';
  if (blob.type.includes('ogg')) return 'voice.ogg';
  return 'voice.webm';
}

/** POST /v1/voice/transcribe: English or Arabic, up to 60 s. Empty text when no speech was heard. */
export async function transcribe(audio: Blob): Promise<VoiceTranscript> {
  return unwrap(
    await api.POST('/v1/voice/transcribe', {
      body: { audio: '' },
      bodySerializer: () => {
        const form = new FormData();
        form.append('audio', audio, audioName(audio));
        return form;
      },
    }),
    'Couldn’t hear that.',
  );
}

/** POST /v1/voice/command for the staff portal, with the task open on screen. */
export async function sendStaffCommand(text: string, pathname: string): Promise<VoiceResult> {
  return unwrap(
    await api.POST('/v1/voice/command', { body: { text, portal: 'staff', screenContext: staffScreenContext(pathname) } }),
    'Something went wrong running that command.',
  );
}

/** Which task a command was about: the one it opened, else the one on screen. */
function subjectTask(result: VoiceResult, pathname: string): string | null {
  for (const a of result.actions) if (a.type === 'open_task') return a.workOrderId;
  for (const a of result.actions) if (a.type === 'focus' && a.id) return a.id;
  return staffScreenContext(pathname).taskId ?? null;
}

export interface VoiceAssistantOptions {
  /** The signed-in technician: My tasks is reloaded for them after a command. */
  userId: string;
  muted: boolean;
  /** For timeline entries, e.g. "En route (Ravi Kumar)". */
  actorName: string;
  messages: VoiceMessages;
}

/**
 * The staff portal's voice assistant (mockup ACT.voice / runVoice / staffCmd). One tap: record until the speaker
 * pauses, transcribe, run the command at the backend with the open task, show and read the reply (unless muted),
 * then move the screen: open the task, return to My tasks, open the camera, show the notes.
 */
export function useVoiceAssistant({ userId, muted, actorName, messages }: VoiceAssistantOptions) {
  const router = useRouter();
  const qc = useQueryClient();
  const recorder = useVoiceRecorder();
  const player = useAudioPlayer();
  const { record, stop: stopRecording } = recorder;
  const { speak, stop: stopSpeech, unlock } = player;

  const [open, setOpen] = useState(false);
  const [state, setState] = useState<VoiceState>('idle');
  // The conversation since the page loaded (mockup vthread): what was said or typed, and each reply.
  const [log, setLog] = useState<AskAiMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const language = useRef<'en' | 'ar'>('en');
  // Read inside async work, where values from the render that started it may be stale.
  const live = useRef({ userId, muted, open, actorName, messages });
  live.current = { userId, muted, open, actorName, messages };

  const errorText = useCallback((err: unknown): string => {
    const m = live.current.messages;
    if (err instanceof ApiError) {
      if (err.status === 403) return m.http.forbidden;
      if (err.status === 413) return m.http.tooLong;
      if (err.status === 422) return m.http.unreadable;
      if (err.status === 429) return m.http.rateLimited;
      if (err.status === 503) return m.http.unavailable;
      if (err.status === 0) return m.failed;
      return err.message;
    }
    return m.failed;
  }, []);

  const runStep = useCallback(
    (step: StaffStep) => {
      if (step.kind === 'go') {
        if (window.location.pathname !== step.href) router.push(step.href);
        return;
      }
      requestVoiceFocus({ taskId: step.taskId, target: step.kind === 'notes' ? 'notes' : step.photo === 'before' ? 'before_photo' : 'after_photo' });
      // The camera tile sits under the sheet: get out of the way, but let the reply finish.
      if (step.kind === 'photo') setOpen(false);
    },
    [router],
  );

  /** Reload what the command changed, and record it on the device (timeline, completion draft). */
  const refresh = useCallback(
    async (result: VoiceResult, taskId: string | null) => {
      const before = qc.getQueryData<MyTasks>(queryKeys.tasks)?.tasks;
      if (taskId) await qc.invalidateQueries({ queryKey: queryKeys.evidence(taskId) });
      // fetchQuery, not refetchQueries: it runs even when no screen is showing My tasks (e.g. Profile).
      const after = await qc.fetchQuery({ queryKey: queryKeys.tasks, queryFn: () => fetchMyTasks(live.current.userId), staleTime: 0 });
      if (after.source !== 'network') return;
      const missing = taskId ? qc.getQueryData<EvidenceSummary>(queryKeys.evidence(taskId))?.missing : undefined;
      await applyVoiceChange({ before, after: after.tasks, command: result.command, status: result.status, taskId, missing, actorName: live.current.actorName });
    },
    [qc],
  );

  /** Adds a reply to the log and reads it aloud unless muted. */
  const answer = useCallback(
    (message: Omit<AskAiAgentMessage, 'id' | 'from'>) => {
      const id = messageId();
      setLog((m) => [...m, { id, from: 'ai', ...message }]);
      if (!live.current.muted) speak(message.text, { id, language: language.current });
    },
    [speak],
  );

  const run = useCallback(
    async (text: string, voice = false) => {
      setOpen(true);
      setLog((m) => [...m, { id: messageId(), from: 'me', text, voice }]);
      setError(null);
      setState('thinking');
      stopSpeech();
      try {
        const where = window.location.pathname;
        const result = await sendStaffCommand(text, where);
        const taskId = subjectTask(result, where);
        let say = result.reply;
        // "Read the briefing": the full briefing, as the briefing card's play button reads it (mockup briefingText).
        if (result.command === 'read_briefing' && result.status === 'done' && taskId) {
          say = await qc
            .fetchQuery({ queryKey: queryKeys.briefing(taskId), queryFn: () => fetchBriefing(taskId), staleTime: 10 * 60_000 })
            .then(briefingText, () => result.reply);
        }
        // Steps carry their own sources; result.sources is shown under the list only when no step names one.
        const steps = traceSteps(result.trace ?? []);
        answer({
          text: say,
          agent: agentName(result.agent),
          steps,
          source: steps.length && !steps.some((x) => x.source) && result.sources.length ? result.sources.join(' · ') : null,
          confirm: result.status === 'needs_confirmation' ? (result.confirmation?.kind ?? 'access') : null,
        });
        if (result.error && result.error.message !== result.reply) setError(result.error.message);
        planStaffActions(result.actions).forEach(runStep);
        if (result.status === 'done' || result.status === 'needs_input') void refresh(result, taskId).catch(() => undefined);
      } catch (err) {
        setError(errorText(err));
      } finally {
        setState('idle');
      }
    },
    [qc, refresh, runStep, answer, stopSpeech, errorText],
  );

  const listen = useCallback(async () => {
    setOpen(true);
    setError(null);
    stopSpeech();
    unlock();
    setState('listening');
    let audio: Blob | null;
    try {
      audio = await record();
    } catch (err) {
      setState('idle');
      const m = live.current.messages.recorder;
      setError(err instanceof RecorderError ? m[err.code] : m.failed);
      return;
    }
    if (!live.current.open) return setState('idle');
    if (!audio) {
      setState('idle');
      answer({ text: live.current.messages.nothingHeard });
      return;
    }
    setState('thinking');
    try {
      const t = await transcribe(audio);
      language.current = t.language;
      const text = t.text.trim();
      if (!text) {
        setState('idle');
        answer({ text: live.current.messages.nothingHeard });
        return;
      }
      await run(text, true);
    } catch (err) {
      setState('idle');
      setError(errorText(err));
    }
  }, [record, run, answer, stopSpeech, unlock, errorText]);

  /** The sheet's mic: start, or stop and send now. */
  const onMic = useCallback(() => {
    if (state === 'listening') stopRecording();
    else if (state === 'idle') void listen();
  }, [state, listen, stopRecording]);

  /** The floating button: opens the sheet already listening (mockup ACT.voice). */
  const onFab = useCallback(() => {
    if (state === 'listening') stopRecording();
    else if (!open && recorder.supported && state === 'idle') {
      live.current.open = true;
      void listen();
    } else setOpen(true);
  }, [state, open, recorder.supported, listen, stopRecording]);

  const close = useCallback(() => {
    live.current.open = false;
    stopRecording();
    stopSpeech();
    setOpen(false);
  }, [stopRecording, stopSpeech]);

  // Muting mid-reply stops it.
  const replyPlaying = player.playingId !== null && log.some((m) => m.id === player.playingId);
  useEffect(() => {
    if (muted && replyPlaying) stopSpeech();
  }, [muted, replyPlaying, stopSpeech]);

  const lastReply = log.findLast((m) => m.from === 'ai');
  const togglePlay = (id: string) => {
    const m = log.find((x) => x.id === id);
    if (m) player.toggle(m.text, { id, language: language.current });
  };

  return {
    open,
    state,
    messages: log,
    /** What was said or typed last. */
    heard: log.findLast((m) => m.from === 'me')?.text ?? null,
    /** The latest reply. */
    reply: lastReply?.text ?? null,
    error,
    canSpeak: recorder.supported,
    canPlay: player.supported,
    /** The message being read aloud, if any. */
    playingId: replyPlaying ? player.playingId : null,
    togglePlay,
    /** Play or stop the latest reply. */
    toggleReply: () => lastReply && togglePlay(lastReply.id),
    stopSpeaking: stopSpeech,
    onMic,
    onFab,
    /** Opens the sheet without listening (the "Ask AI" label part of the floating pill). */
    show: () => setOpen(true),
    close,
    run: (text: string) => void run(text),
  };
}
