'use client';

import { useEffect, useRef } from 'react';

export type VoiceFocus = { taskId: string; target: 'before_photo' | 'after_photo' | 'notes' };
type Listener = (focus: VoiceFocus) => boolean;

/** A request waits this long for its screen to mount (the voice command also navigates there). */
const MAX_WAIT_MS = 10_000;

let pending: (VoiceFocus & { at: number }) | null = null;
const listeners = new Set<Listener>();

/**
 * Asks the screen for `taskId` to bring a control forward (a voice "Add before photo" or "Note: …"). Handled now if
 * that screen is mounted, otherwise when it mounts within a few seconds.
 */
export function requestVoiceFocus(focus: VoiceFocus): void {
  for (const l of listeners) if (l(focus)) return void (pending = null);
  pending = { ...focus, at: Date.now() };
}

/** Test helper. */
export function resetVoiceFocus(): void {
  pending = null;
  listeners.clear();
}

/** Receives voice focus requests for one task. Return true from the handler when it was handled. */
export function useVoiceFocus(taskId: string, handler: (target: VoiceFocus['target']) => boolean): void {
  const ref = useRef(handler);
  ref.current = handler;

  useEffect(() => {
    const listener: Listener = (f) => f.taskId === taskId && ref.current(f.target);
    listeners.add(listener);
    if (pending && pending.taskId === taskId && Date.now() - pending.at < MAX_WAIT_MS && ref.current(pending.target)) pending = null;
    return () => void listeners.delete(listener);
  }, [taskId]);
}
