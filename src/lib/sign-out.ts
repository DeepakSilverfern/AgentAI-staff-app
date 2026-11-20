'use client';

import { clearOfflineData } from '@/offline/db';
import { unsubscribeFromPush } from './push';
import { clearPageCache } from './pwa';

/**
 * Ends the session and removes everything this user left on the device: IndexedDB (tasks, queued
 * writes, seen marks) and the service worker's saved My tasks page (CLAUDE.md: cleared on logout).
 * The push subscription is removed first, while the session is still valid, so this device stops
 * getting this user's task notifications.
 */
export async function signOut(): Promise<void> {
  await unsubscribeFromPush().catch(() => undefined);
  await Promise.all([clearOfflineData().catch(() => undefined), clearPageCache()]);
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => undefined);
  window.location.assign('/login');
}
