'use client';

import { useCallback, useEffect, useState } from 'react';
import type { InstallPlatform } from '@/components/layout/install-hint';
import { isIos, isStandalone } from '@/lib/pwa';

/** Chrome's install event (not in the DOM typings). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const INSTALL_HINT_KEY = 'rs-staff-install-hint';
const SHOWING_KEY = 'rs-staff-install-hint-showing';

function isPhone(): boolean {
  return window.matchMedia?.('(pointer: coarse)').matches === true && window.matchMedia?.('(max-width: 1023px)').matches === true;
}

function storage(kind: 'local' | 'session'): Storage | null {
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * "Add to home screen" hint for a phone's first visit. Shown once: the first visit marks it seen,
 * and it stays up for that browser session until dismissed or installed. Never shown on desktop or
 * inside the installed app.
 */
export function useInstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [platform, setPlatform] = useState<InstallPlatform>('manual');
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (!isPhone() || isStandalone()) return;
    const local = storage('local');
    const session = storage('session');
    const seen = local?.getItem(INSTALL_HINT_KEY);
    const showing = session?.getItem(SHOWING_KEY) === '1';
    if (seen && !showing) return;
    local?.setItem(INSTALL_HINT_KEY, 'seen');
    session?.setItem(SHOWING_KEY, '1');
    setPlatform(isIos() ? 'ios' : 'manual');
    setVisible(true);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setPlatform('prompt');
    };
    const onInstalled = () => {
      session?.removeItem(SHOWING_KEY);
      setVisible(false);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const dismiss = useCallback(() => {
    storage('session')?.removeItem(SHOWING_KEY);
    setVisible(false);
  }, []);

  const install = useCallback(async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice.catch(() => undefined);
    setDeferred(null);
    dismiss();
  }, [deferred, dismiss]);

  return { visible, platform, install, dismiss };
}
