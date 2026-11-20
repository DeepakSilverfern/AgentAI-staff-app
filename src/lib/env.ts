import 'server-only';

/** Server-side configuration. Never import from client components. */
export function apiUrl(): string {
  const url = process.env.API_URL;
  if (!url) throw new Error('API_URL is not set. Copy .env.example to .env.local.');
  return url.replace(/\/+$/, '');
}

/** Web Push public key (the backend's VAPID_PUBLIC_KEY), or null when push is off. Public, passed to the browser. */
export function vapidPublicKey(): string | null {
  const key = process.env.VAPID_PUBLIC_KEY?.trim();
  return key ? key : null;
}
