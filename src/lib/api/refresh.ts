/**
 * Refreshes the session cookie once, shared across concurrent callers. No window or React here: the
 * service worker uses it too when it sends queued writes (Background Sync).
 */
let refreshing: Promise<boolean> | null = null;

export function refreshSession(): Promise<boolean> {
  refreshing ??= fetch('/api/auth/refresh', { method: 'POST', credentials: 'same-origin' })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}
