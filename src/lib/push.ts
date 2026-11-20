import { isIos, isStandalone } from './pwa';

/**
 * Web Push for new and reassigned tasks. The subscription is stored by the backend
 * (POST /v1/me/push-subscriptions); the notification is shown by the service worker (src/app/sw.ts).
 */

/**
 * supported: can ask for permission. ios-install: iPhone/iPad Safari, where web push only works once the
 * portal is added to the home screen (iOS 16.4+). unsupported: no Push API (or no service worker yet).
 */
export type PushSupport = 'supported' | 'ios-install' | 'unsupported';

export function pushSupport(): PushSupport {
  if (typeof window === 'undefined') return 'unsupported';
  if (isIos() && !isStandalone()) return 'ios-install';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
  return 'supported';
}

/** VAPID public key (base64url) as the bytes PushManager.subscribe expects. */
export function urlBase64ToUint8Array(base64Url: string): Uint8Array<ArrayBuffer> {
  const padded = (base64Url + '='.repeat((4 - (base64Url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

const SAVED_KEY = 'rs-staff-push-endpoint';

function savedEndpoint(userId: string): string | null {
  try {
    return window.localStorage.getItem(`${SAVED_KEY}:${userId}`);
  } catch {
    return null;
  }
}

function rememberEndpoint(userId: string, endpoint: string | null) {
  try {
    if (endpoint) window.localStorage.setItem(`${SAVED_KEY}:${userId}`, endpoint);
    else window.localStorage.removeItem(`${SAVED_KEY}:${userId}`);
  } catch {
    // private mode: the backend upsert makes a repeat POST harmless
  }
}

/** Skipped when the key changed on the server: the old subscription can't be used with the new key. */
function sameKey(subscription: PushSubscription, key: Uint8Array): boolean {
  const current = subscription.options.applicationServerKey;
  if (!current) return false;
  const bytes = new Uint8Array(current);
  return bytes.length === key.length && bytes.every((b, i) => b === key[i]);
}

/**
 * Subscribes this browser (permission must already be granted) and stores it with the backend for `userId`.
 * Sends the subscription only when it is new for this user on this device.
 */
export async function subscribeToPush(userId: string, vapidPublicKey: string, send: typeof fetch = (...a) => fetch(...a)): Promise<PushSubscription> {
  const reg = await navigator.serviceWorker.ready;
  const key = urlBase64ToUint8Array(vapidPublicKey);
  let subscription = await reg.pushManager.getSubscription();
  if (subscription && !sameKey(subscription, key)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  if (savedEndpoint(userId) !== subscription.endpoint) {
    const res = await send('/api/v1/me/push-subscriptions', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...subscription.toJSON(), userAgent: navigator.userAgent.slice(0, 400) }),
    });
    if (!res.ok) throw new Error(`Couldn’t turn on notifications (${res.status})`);
    rememberEndpoint(userId, subscription.endpoint);
  }
  return subscription;
}

/** On sign-out: the backend forgets this device and the browser drops the subscription, so no one else's tasks arrive here. */
export async function unsubscribeFromPush(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const reg = await navigator.serviceWorker.getRegistration();
  const subscription = await reg?.pushManager?.getSubscription();
  if (!subscription) return;
  await fetch('/api/v1/me/push-subscriptions', {
    method: 'DELETE',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint: subscription.endpoint }),
  }).catch(() => undefined);
  await subscription.unsubscribe().catch(() => false);
  try {
    for (const k of Object.keys(window.localStorage)) if (k.startsWith(`${SAVED_KEY}:`)) window.localStorage.removeItem(k);
  } catch {
    // nothing stored
  }
}
