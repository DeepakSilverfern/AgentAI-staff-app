'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type RecorderErrorCode = 'unsupported' | 'not_granted' | 'no_device' | 'failed';

export class RecorderError extends Error {
  constructor(readonly code: RecorderErrorCode) {
    super(code);
    this.name = 'RecorderError';
  }
}

export interface VoiceRecorderOptions {
  /** Hard cap: the backend accepts up to 60 s. */
  maxMs?: number;
  /** Stop this long after speech was heard and has gone quiet. */
  silenceMs?: number;
  /** Stop if nothing is said at all for this long. */
  noSpeechMs?: number;
}

/** RMS level (0..1) above which a frame counts as speech. */
const SPEECH_LEVEL = 0.03;

export function recorderSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
}

function preferredMime(): string | undefined {
  const options = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return options.find((m) => MediaRecorder.isTypeSupported?.(m));
}

function toRecorderError(err: unknown): RecorderError {
  const name = (err as { name?: string } | null)?.name;
  if (name === 'NotAllowedError' || name === 'SecurityError') return new RecorderError('not_granted');
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return new RecorderError('no_device');
  return new RecorderError('failed');
}

/**
 * Records one utterance from the microphone. record() resolves with the audio when stop() is called, when the
 * speaker pauses (simple level-based silence detection, where Web Audio is available), or at maxMs.
 * Resolves null when nothing was recorded. Rejects with RecorderError when the microphone can't be used.
 */
export function useVoiceRecorder({ maxMs = 60_000, silenceMs = 1_500, noSpeechMs = 7_000 }: VoiceRecorderOptions = {}) {
  const [recording, setRecording] = useState(false);
  // Known only in the browser; false during server render so markup matches on hydration.
  const [supported, setSupported] = useState(false);
  useEffect(() => setSupported(recorderSupported()), []);
  const stopRef = useRef<(() => void) | null>(null);

  const stop = useCallback(() => stopRef.current?.(), []);

  // Release the microphone if the component goes away mid-recording.
  useEffect(() => () => stopRef.current?.(), []);

  const record = useCallback(async (): Promise<Blob | null> => {
    if (!recorderSupported()) throw new RecorderError('unsupported');
    if (stopRef.current) return null;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      throw toRecorderError(err);
    }

    const mime = preferredMime();
    const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    const timeouts: number[] = [];
    const intervals: number[] = [];
    let audio: AudioContext | null = null;

    return new Promise<Blob | null>((resolve) => {
      const finish = () => {
        if (recorder.state !== 'inactive') recorder.stop();
      };
      stopRef.current = finish;

      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onstop = () => {
        timeouts.forEach((t) => window.clearTimeout(t));
        intervals.forEach((t) => window.clearInterval(t));
        stream.getTracks().forEach((t) => t.stop());
        void audio?.close().catch(() => undefined);
        stopRef.current = null;
        setRecording(false);
        resolve(chunks.length ? new Blob(chunks, { type: recorder.mimeType || mime || 'audio/webm' }) : null);
      };

      recorder.start(250);
      setRecording(true);
      timeouts.push(window.setTimeout(finish, maxMs));

      // Silence detection: stop once the speaker has talked and then paused.
      const Ctx = typeof window.AudioContext !== 'undefined' ? window.AudioContext : null;
      if (!Ctx) return;
      try {
        audio = new Ctx();
        const analyser = audio.createAnalyser();
        analyser.fftSize = 1024;
        audio.createMediaStreamSource(stream).connect(analyser);
        const frame = new Uint8Array(analyser.fftSize);
        const started = Date.now();
        let heardAt: number | null = null;
        intervals.push(
          window.setInterval(() => {
            analyser.getByteTimeDomainData(frame);
            let sum = 0;
            for (const v of frame) sum += ((v - 128) / 128) ** 2;
            const level = Math.sqrt(sum / frame.length);
            const now = Date.now();
            if (level > SPEECH_LEVEL) heardAt = now;
            if (heardAt ? now - heardAt > silenceMs : now - started > noSpeechMs) finish();
          }, 100),
        );
      } catch {
        // No level metering: the user stops it, or maxMs does.
      }
    });
  }, [maxMs, silenceMs, noSpeechMs]);

  return { record, stop, recording, supported };
}
