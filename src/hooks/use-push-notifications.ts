'use client';

import { useCallback, useEffect, useState } from 'react';
import { pushSupport, subscribeToPush } from '@/lib/push';

/**
 * off: push isn't configured (no VAPID key) or the browser can't do it — nothing is shown.
 * ios-install: iPhone Safari: explain that notifications need the portal on the home screen.
 * ask: one tap turns them on (browsers only show the permission prompt after a tap).
 * on / denied / error: done, blocked in browser settings, or the subscription failed.
 */
export type PushState = 'off' | 'ios-install' | 'ask' | 'on' | 'denied' | 'error';

const DISMISS_KEY = 'rs-staff-push-hint';

function dismissed(): boolean {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Subscribes to task notifications after login: straight away if permission was already given, otherwise
 * after the technician taps "Turn on". Shown at most once per browser session when dismissed.
 */
export function usePushNotifications(userId: string, vapidPublicKey: string | null) {
  const [state, setState] = useState<PushState>('off');
  const [hidden, setHidden] = useState(true);

  const subscribe = useCallback(async () => {
    if (!vapidPublicKey) return;
    try {
      await subscribeToPush(userId, vapidPublicKey);
      setState('on');
    } catch {
      setState('error');
    }
  }, [userId, vapidPublicKey]);

  useEffect(() => {
    if (!vapidPublicKey) return;
    const support = pushSupport();
    setHidden(dismissed());
    if (support === 'unsupported') return;
    if (support === 'ios-install') return setState('ios-install');
    if (Notification.permission === 'granted') void subscribe();
    else setState(Notification.permission === 'denied' ? 'denied' : 'ask');
  }, [vapidPublicKey, subscribe]);

  const enable = useCallback(async () => {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') await subscribe();
    else setState(permission === 'denied' ? 'denied' : 'ask');
  }, [subscribe]);

  const dismiss = useCallback(() => {
    try {
      window.sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // still hidden for this page
    }
    setHidden(true);
  }, []);

  /** Whether the shell shows the notice (asking, or the iPhone explanation). */
  const visible = !hidden && (state === 'ask' || state === 'ios-install');
  return { state, visible, enable, dismiss };
}
