/// <reference lib="webworker" />
import type { PrecacheEntry, SerwistGlobalConfig } from 'serwist';
import { CacheFirst, ExpirationPlugin, NetworkFirst, NetworkOnly, Serwist } from 'serwist';
import { applyAccepted, applyRejected } from '../features/task-detail/work-order-results';
import { PAGE_CACHE } from '../lib/pwa';
import { offlineDb, ownerName } from '../offline/db';
import { createSyncService, SYNC_TAG } from '../offline/sync-service';
import type { SwSyncMessage } from '../offline/use-offline-queue';

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

/**
 * App shell: build assets, icons, fonts and /offline are precached. The staff portal works offline,
 * so the My tasks page (/) is also kept, network first: the installed app opens without a signal and
 * reads the technician's tasks from IndexedDB. The page cache is deleted on sign-out with the rest of
 * the offline data. API responses are never cached here (tasks live in IndexedDB, see src/offline/).
 */
const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      // Hashed build assets (JS, CSS, self-hosted fonts) loaded later than the precache list.
      matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/_next/static/'),
      handler: new CacheFirst({
        cacheName: 'app-shell-static',
        plugins: [new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 30 * 24 * 60 * 60 })],
      }),
    },
    {
      matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/icons/'),
      handler: new CacheFirst({ cacheName: 'app-shell-icons' }),
    },
    {
      // My tasks: fresh when online (after 4 s on a weak signal, the saved copy), saved copy offline.
      matcher: ({ request, url, sameOrigin }) => sameOrigin && request.mode === 'navigate' && url.pathname === '/',
      handler: new NetworkFirst({
        cacheName: PAGE_CACHE,
        networkTimeoutSeconds: 4,
        plugins: [
          {
            // One entry for "/" whatever the query (?source=pwa from the home screen icon).
            cacheKeyWillBeUsed: async ({ request }) => new URL('/', request.url).href,
            // Only a real page: never a redirect to /login or an error.
            cacheWillUpdate: async ({ response }) => (response.ok && !response.redirected ? response : null),
          },
        ],
      }),
    },
    {
      // Other pages: network only. Offline -> /offline fallback.
      matcher: ({ request }) => request.mode === 'navigate',
      handler: new NetworkOnly(),
    },
    // Everything else (/api/*, /socket.io, uploads) is not handled: straight to the network.
  ],
  fallbacks: {
    entries: [{ url: '/offline', matcher: ({ request }) => request.destination === 'document' }],
  },
});

serwist.addEventListeners();

// ---------------------------------------------------------------------------------------------------------
// Background Sync (Chrome, Edge, Android): the page registers SYNC_TAG when writes had to wait. The browser
// wakes this worker once the network is back, even with the app closed, and the queue is sent here in the
// same order, under the same Web Lock as the page. Rejecting the event makes the browser retry later with
// its own backoff. Browsers without it (Safari, Firefox) send on the online event and when the app opens.
// ---------------------------------------------------------------------------------------------------------

interface SyncEvent extends ExtendableEvent {
  readonly tag: string;
}

async function tellPages(message: SwSyncMessage) {
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const page of pages) page.postMessage(message);
}

const backgroundSync = createSyncService(offlineDb(), (...a) => fetch(...a), { autoRetry: false, isOnline: () => true });
backgroundSync.onAccepted(async (acceptance) => {
  await applyAccepted(acceptance, (await ownerName()) ?? 'Technician');
  await tellPages({ source: 'staff-sync', type: 'accepted', acceptance });
});
backgroundSync.onRejected(async (rejection) => {
  await applyRejected(rejection);
  await tellPages({ source: 'staff-sync', type: 'rejected', rejection });
});

self.addEventListener('sync', (event) => {
  const e = event as SyncEvent;
  if (e.tag !== SYNC_TAG) return;
  e.waitUntil(
    backgroundSync.flush().then((result) => {
      if (result === 'stalled') throw new Error('Writes still queued; the browser will retry');
    }),
  );
});

// ---------------------------------------------------------------------------------------------------------
// Web Push: new, reassigned and reopened tasks (payload from the backend: { title, body, url, tag }).
// ---------------------------------------------------------------------------------------------------------

interface PushPayload {
  title?: string;
  body?: string;
  url?: string;
  tag?: string;
}

/** Only paths inside this app are opened from a notification. */
function safePath(url: unknown): string {
  return typeof url === 'string' && url.startsWith('/') && !url.startsWith('//') ? url : '/';
}

self.addEventListener('push', (event) => {
  let data: PushPayload = {};
  try {
    data = (event.data?.json() ?? {}) as PushPayload;
  } catch {
    data = { body: event.data?.text() };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Staff Portal', {
      body: data.body ?? '',
      tag: data.tag,
      icon: '/icons/icon-192.png',
      badge: '/icons/favicon-32.png',
      data: { url: safePath(data.url) },
      // A reassigned job replaces its earlier notification but still alerts the technician.
      ...(data.tag ? { renotify: true } : {}),
    } as NotificationOptions),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = safePath((event.notification.data as { url?: string } | null)?.url);
  event.waitUntil(
    (async () => {
      const target = new URL(path, self.location.origin).href;
      const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const page = pages.find((c) => new URL(c.url).origin === self.location.origin) as WindowClient | undefined;
      if (page) {
        await page.focus();
        if (page.url !== target) await page.navigate(target).catch(() => undefined);
        return;
      }
      await self.clients.openWindow(target);
    })(),
  );
});

// The browser replaced the subscription (expired keys): subscribe again with the same key and tell the backend.
self.addEventListener('pushsubscriptionchange', (event) => {
  const e = event as ExtendableEvent & { oldSubscription?: PushSubscription | null };
  const key = e.oldSubscription?.options.applicationServerKey;
  if (!key) return;
  e.waitUntil(
    (async () => {
      const subscription = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      await fetch('/api/v1/me/push-subscriptions', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription.toJSON()),
      });
    })().catch(() => undefined),
  );
});
