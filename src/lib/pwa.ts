/** Service worker cache holding the My tasks page for offline start (see src/app/sw.ts). */
export const PAGE_CACHE = 'staff-pages';

/** Removes the cached page on sign-out, so nothing of this user stays on the device. */
export async function clearPageCache(): Promise<void> {
  if (typeof caches === 'undefined') return;
  await caches.delete(PAGE_CACHE).catch(() => false);
}

export function isIos(): boolean {
  const ua = navigator.userAgent;
  // iPadOS reports a Mac user agent but has touch.
  return /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
}

/** Opened from the home screen (installed), not in a browser tab. */
export function isStandalone(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches === true || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
