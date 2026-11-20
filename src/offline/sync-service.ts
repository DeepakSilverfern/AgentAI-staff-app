import { refreshSession } from '@/lib/api/refresh';
import { offlineDb, type PendingAction, type PendingUpload, type StaffDb } from './db';

/**
 * A write the backend refused. `remote`: it was sent by the service worker (Background Sync), which has
 * already applied the IndexedDB side effects; the page only refreshes what it shows.
 */
export type Rejection = { action: PendingAction; status: number; message: string; remote?: boolean };
/** A write the backend accepted, with its JSON answer (e.g. the completion result or evidence summary). */
export type Acceptance = { action: PendingAction; body: unknown; remote?: boolean };
type RejectListener = (r: Rejection) => void | Promise<void>;
type AcceptListener = (a: Acceptance) => void | Promise<void>;

/** What the header shows besides the queue size. */
export interface SyncState {
  /** A send is in flight. */
  syncing: boolean;
  /** When the next automatic retry runs (backoff), or null when none is scheduled. */
  nextRetryAt: number | null;
}

/** Multipart kind for POST /v1/files (backend pattern ^[a-z0-9-]{1,40}$). */
export const EVIDENCE_FILE_KIND = 'work-order-evidence';
/** Background Sync tag registered by the page and handled in src/app/sw.ts. */
export const SYNC_TAG = 'staff-portal-sync';
/** Web Lock shared by the page and the service worker, so one queued write is never sent twice. */
export const SYNC_LOCK = 'staff-portal-sync';

const BACKOFF_BASE_MS = 2_000;
const BACKOFF_MAX_MS = 5 * 60_000;

/** Wait before retry number `attempts` (1-based): 2 s, 4 s, 8 s … capped at 5 min, ±20 % jitter. */
export function backoffMs(attempts: number, random: () => number = Math.random): number {
  const base = Math.min(BACKOFF_MAX_MS, BACKOFF_BASE_MS * 2 ** Math.max(0, attempts - 1));
  return Math.round(base * (0.8 + 0.4 * random()));
}

type Outcome = 'done' | 'retry' | 'rejected';
/** empty: everything was sent. stalled: something is still queued (no network, server trouble). */
export type FlushResult = 'empty' | 'stalled';

export interface SyncOptions {
  /** Whether the device thinks it has a network; no backoff timer runs while offline (the online event flushes). */
  isOnline?: () => boolean;
  /** Called when a flush ends with writes still queued, e.g. to register Background Sync. */
  onStalled?: () => void;
  /** Schedule automatic retries with backoff (the page). The service worker relies on the browser's Background Sync retries. */
  autoRetry?: boolean;
  random?: () => number;
}

function locks(): LockManager | undefined {
  return (globalThis.navigator as Navigator | undefined)?.locks;
}

/**
 * Every write goes through here (CLAUDE.md): it is saved to IndexedDB first, then sent to the backend
 * through the same-origin /api proxy, oldest first. A write stays queued while there is no network or
 * the server is down, and is dropped (with a Rejection the screen can show) when the backend refuses it,
 * e.g. 409 when the job was reassigned meanwhile. The backend stays the judge of every rule.
 *
 * Completion photos (pendingUploads) share the same order as the JSON writes, by createdAt: "I've arrived"
 * must reach the backend before a photo is attached, and every photo before "Mark complete".
 *
 * Runs in the page and in the service worker (Background Sync); a Web Lock keeps them from sending at once.
 * A write that failed is retried after backoffMs(attempts); coming back online or opening the app retries now.
 */
export function createSyncService(db: StaffDb, send: typeof fetch = (...a) => fetch(...a), options: SyncOptions = {}) {
  const { isOnline = () => globalThis.navigator?.onLine !== false, onStalled, autoRetry = false, random = Math.random } = options;
  let flushing: Promise<FlushResult> | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let state: SyncState = { syncing: false, nextRetryAt: null };
  const rejectListeners = new Set<RejectListener>();
  const acceptListeners = new Set<AcceptListener>();
  const stateListeners = new Set<() => void>();

  function setState(patch: Partial<SyncState>) {
    state = { ...state, ...patch };
    for (const l of stateListeners) l();
  }

  /** Sends once; on 401 refreshes the session and sends again. Throws without a network. */
  async function withRefresh(request: () => Promise<Response>): Promise<Response> {
    const res = await request();
    if (res.status === 401 && (await refreshSession())) return request();
    return res;
  }

  const sendJson = (path: string, method: string, body: unknown) =>
    withRefresh(() =>
      send(`/api${path}`, {
        method,
        credentials: 'same-origin',
        headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    );

  async function message(res: Response): Promise<string> {
    const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    return body?.error?.message ?? `Request failed (${res.status})`;
  }

  /** Keep (server trouble, signed out) or drop (the backend refused it). */
  const keep = (res: Response) => res.status === 401 || res.status === 408 || res.status === 429 || res.status >= 500;

  /** Listeners are awaited (the service worker must finish its IndexedDB updates) but can't stop the queue. */
  async function notify<T>(listeners: Set<(value: T) => void | Promise<void>>, value: T) {
    for (const l of listeners) {
      try {
        await l(value);
      } catch (error) {
        console.error('Sync listener failed', error);
      }
    }
  }

  const reject = (r: Rejection) => notify(rejectListeners, r);

  async function accept(action: PendingAction, res: Response) {
    const body = await res.json().catch(() => null);
    await notify(acceptListeners, { action, body });
  }

  async function sendAction(action: PendingAction): Promise<Outcome> {
    let res: Response;
    try {
      res = await sendJson(action.path, action.method, action.body);
    } catch {
      // No network (or the request died): keep it queued and back off.
      await db.pendingActions.update(action.seq!, { attempts: action.attempts + 1, lastError: 'No connection' });
      return 'retry';
    }
    if (res.ok) {
      await db.pendingActions.delete(action.seq!);
      await accept(action, res);
      return 'done';
    }
    if (keep(res)) {
      await db.pendingActions.update(action.seq!, { attempts: action.attempts + 1, lastError: await message(res) });
      return 'retry';
    }
    const text = await message(res);
    await db.pendingActions.delete(action.seq!);
    await reject({ action, status: res.status, message: text });
    return 'rejected';
  }

  async function sendUpload(upload: PendingUpload): Promise<Outcome> {
    const attach: PendingAction = {
      method: 'POST',
      path: `/v1/work-orders/${upload.taskId}/evidence`,
      body: { kind: upload.kind },
      taskId: upload.taskId,
      createdAt: upload.createdAt,
      attempts: upload.attempts,
    };
    const fail = async (res: Response): Promise<Outcome> => {
      const text = await message(res);
      if (keep(res)) {
        await db.pendingUploads.update(upload.seq!, { attempts: upload.attempts + 1, lastError: text });
        return 'retry';
      }
      await db.pendingUploads.delete(upload.seq!);
      await reject({ action: attach, status: res.status, message: text });
      return 'rejected';
    };
    try {
      let fileId = upload.fileId;
      if (!fileId) {
        const res = await withRefresh(() => {
          const form = new FormData();
          form.set('kind', EVIDENCE_FILE_KIND);
          form.set('file', upload.blob, upload.fileName);
          return send('/api/v1/files', { method: 'POST', credentials: 'same-origin', body: form });
        });
        if (!res.ok) return fail(res);
        fileId = ((await res.json()) as { id: string }).id;
        await db.pendingUploads.update(upload.seq!, { fileId });
      }
      const body = { kind: upload.kind, fileId };
      const res = await sendJson(attach.path, 'POST', body);
      if (!res.ok) return fail(res);
      await db.pendingUploads.delete(upload.seq!);
      await accept({ ...attach, body }, res);
      return 'done';
    } catch {
      await db.pendingUploads.update(upload.seq!, { attempts: upload.attempts + 1, lastError: 'No connection' });
      return 'retry';
    }
  }

  const head = () => Promise.all([db.pendingActions.orderBy('seq').first(), db.pendingUploads.orderBy('seq').first()]);

  /** Oldest write first (actions and photos interleaved by createdAt); stops at the first one that must wait. */
  async function run(): Promise<FlushResult> {
    for (;;) {
      const [action, upload] = await head();
      if (!action && !upload) return 'empty';
      const outcome = upload && (!action || upload.createdAt <= action.createdAt) ? await sendUpload(upload) : await sendAction(action!);
      if (outcome === 'retry') return 'stalled';
    }
  }

  async function locked(): Promise<FlushResult> {
    const lockManager = locks();
    return lockManager ? lockManager.request(SYNC_LOCK, run) : run();
  }

  function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  async function scheduleRetry() {
    clearTimer();
    if (!autoRetry || !isOnline()) return setState({ nextRetryAt: null });
    const [action, upload] = await head();
    const attempts = Math.max(action?.attempts ?? 0, upload?.attempts ?? 0, 1);
    const delay = backoffMs(attempts, random);
    timer = setTimeout(() => {
      timer = null;
      void service.flush();
    }, delay);
    setState({ nextRetryAt: Date.now() + delay });
  }

  const service = {
    /** Saves a write to IndexedDB and tries to send it straight away. */
    async enqueue(action: Omit<PendingAction, 'seq' | 'createdAt' | 'attempts'>): Promise<number> {
      const seq = (await db.pendingActions.add({ ...action, createdAt: Date.now(), attempts: 0 })) as number;
      void service.flush();
      return seq;
    },
    /** Saves a completion photo to IndexedDB and tries to upload and attach it straight away. */
    async enqueueUpload(upload: Omit<PendingUpload, 'seq' | 'createdAt' | 'attempts' | 'fileId'>): Promise<number> {
      const seq = (await db.pendingUploads.add({ ...upload, createdAt: Date.now(), attempts: 0 })) as number;
      void service.flush();
      return seq;
    },
    /**
     * Sends queued writes in order. Concurrent calls share one run; a scheduled backoff retry is replaced
     * by this one (e.g. the browser came back online). Without a network it doesn't try, it just waits.
     */
    flush(): Promise<FlushResult> {
      flushing ??= (async (): Promise<FlushResult> => {
        clearTimer();
        setState({ syncing: true, nextRetryAt: null });
        try {
          const [action, upload] = await head();
          if (!action && !upload) return 'empty';
          const result = isOnline() ? await locked() : 'stalled';
          if (result === 'stalled') {
            onStalled?.();
            await scheduleRetry();
          }
          return result;
        } finally {
          flushing = null;
          setState({ syncing: false });
        }
      })();
      return flushing;
    },
    onRejected(listener: RejectListener): () => void {
      rejectListeners.add(listener);
      return () => rejectListeners.delete(listener);
    },
    onAccepted(listener: AcceptListener): () => void {
      acceptListeners.add(listener);
      return () => acceptListeners.delete(listener);
    },
    /** Passes on a result the service worker sent (it already updated IndexedDB): listeners get remote: true. */
    async relay(result: { type: 'accepted'; acceptance: Acceptance } | { type: 'rejected'; rejection: Rejection }): Promise<void> {
      if (result.type === 'accepted') await notify(acceptListeners, { ...result.acceptance, remote: true });
      else await reject({ ...result.rejection, remote: true });
    },
    getState(): SyncState {
      return state;
    },
    subscribe(listener: () => void): () => void {
      stateListeners.add(listener);
      return () => stateListeners.delete(listener);
    },
    /** Stops the backoff timer (sign-out, tests). */
    dispose(): void {
      clearTimer();
    },
  };
  return service;
}

export type SyncService = ReturnType<typeof createSyncService>;

/** Asks the browser to wake the service worker when the network is back (Chrome/Edge/Android); a no-op elsewhere. */
export async function requestBackgroundSync(): Promise<boolean> {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    const sync = (reg as (ServiceWorkerRegistration & { sync?: { register(tag: string): Promise<void> } }) | undefined)?.sync;
    if (!sync) return false;
    await sync.register(SYNC_TAG);
    return true;
  } catch {
    return false; // not supported, or the worker isn't installed (dev)
  }
}

let instance: SyncService | null = null;

/** The page's sync service, bound to the device's offline store; registers Background Sync when writes must wait. */
export function syncService(): SyncService {
  instance ??= createSyncService(offlineDb(), undefined, {
    autoRetry: true,
    onStalled: () => void requestBackgroundSync(),
  });
  return instance;
}
