// @vitest-environment node
// Node: native Blob/FormData that fake-indexeddb can store (jsdom Blobs lose their data when cloned).
import 'fake-indexeddb/auto';
import { clearOfflineData, offlineDb } from './db';
import { backoffMs, createSyncService } from './sync-service';

vi.mock('@/lib/api/refresh', () => ({ refreshSession: vi.fn(async () => true) }));

const db = offlineDb();
const json = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

beforeEach(() => clearOfflineData(db));

describe('sync service', () => {
  it('saves the write first, then sends it through the /api proxy and forgets it', async () => {
    const send = vi.fn(async () => json(200));
    const sync = createSyncService(db, send);
    await db.pendingActions.add({ method: 'PATCH', path: '/v1/me/preferences', body: { muted: true }, createdAt: 1, attempts: 0 });
    await sync.flush();
    expect(send).toHaveBeenCalledWith('/api/v1/me/preferences', expect.objectContaining({ method: 'PATCH', body: '{"muted":true}' }));
    expect(await db.pendingActions.count()).toBe(0);
  });

  it('keeps writes queued without a network and sends them in order later', async () => {
    const sent: string[] = [];
    let online = false;
    const send = vi.fn(async (url: RequestInfo | URL) => {
      if (!online) throw new TypeError('Failed to fetch');
      sent.push(String(url));
      return json(200);
    });
    const sync = createSyncService(db, send as typeof fetch);
    await sync.enqueue({ method: 'PATCH', path: '/v1/a' });
    await sync.enqueue({ method: 'PATCH', path: '/v1/b' });
    await sync.flush();
    expect(await db.pendingActions.count()).toBe(2);

    online = true;
    await sync.flush();
    expect(sent).toEqual(['/api/v1/a', '/api/v1/b']);
    expect(await db.pendingActions.count()).toBe(0);
  });

  it('keeps a write when the server fails, and stops there', async () => {
    const send = vi.fn(async () => json(503, { error: { message: 'Down' } }));
    const sync = createSyncService(db, send);
    await db.pendingActions.add({ method: 'PATCH', path: '/v1/a', createdAt: 1, attempts: 0 });
    await db.pendingActions.add({ method: 'PATCH', path: '/v1/b', createdAt: 2, attempts: 0 });
    await sync.flush();
    expect(send).toHaveBeenCalledTimes(1);
    const first = await db.pendingActions.orderBy('seq').first();
    expect(first).toMatchObject({ path: '/v1/a', attempts: 1, lastError: 'Down' });
  });

  it('drops a write the backend refuses and reports it', async () => {
    const send = vi.fn(async () => json(409, { error: { message: 'Cannot mark a work order that is closed as en route' } }));
    const sync = createSyncService(db, send);
    const rejected = vi.fn();
    sync.onRejected(rejected);
    await db.pendingActions.add({ method: 'PATCH', path: '/v1/work-orders/w1/status', body: { status: 'En route' }, taskId: 'w1', createdAt: 1, attempts: 0 });
    await sync.flush();
    expect(await db.pendingActions.count()).toBe(0);
    expect(rejected).toHaveBeenCalledWith(expect.objectContaining({ status: 409, message: 'Cannot mark a work order that is closed as en route' }));
  });

  it('refreshes the session once on 401 and retries', async () => {
    const send = vi.fn().mockResolvedValueOnce(json(401)).mockResolvedValueOnce(json(200));
    const sync = createSyncService(db, send);
    await db.pendingActions.add({ method: 'POST', path: '/v1/a', createdAt: 1, attempts: 0 });
    await sync.flush();
    expect(send).toHaveBeenCalledTimes(2);
    expect(await db.pendingActions.count()).toBe(0);
  });

  describe('completion photos', () => {
    const blob = new Blob(['jpeg'], { type: 'image/jpeg' });

    it('uploads through /v1/files, attaches the file as evidence and reports the summary', async () => {
      const calls: { url: string; body: unknown }[] = [];
      const send = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
        calls.push({ url: String(url), body: init?.body });
        return String(url) === '/api/v1/files' ? json(201, { id: 'f1' }) : json(201, { missing: ['After photo'] });
      });
      const sync = createSyncService(db, send as typeof fetch);
      const accepted = vi.fn();
      sync.onAccepted(accepted);
      await db.pendingUploads.add({ taskId: 'w1', kind: 'before_photo', blob, fileName: 'before-photo.jpg', createdAt: 1, attempts: 0 });
      await sync.flush();

      expect(calls.map((c) => c.url)).toEqual(['/api/v1/files', '/api/v1/work-orders/w1/evidence']);
      const form = calls[0]!.body as FormData;
      expect(form.get('kind')).toBe('work-order-evidence');
      expect((form.get('file') as File).name).toBe('before-photo.jpg');
      expect(calls[1]!.body).toBe('{"kind":"before_photo","fileId":"f1"}');
      expect(await db.pendingUploads.count()).toBe(0);
      expect(accepted).toHaveBeenCalledWith(
        expect.objectContaining({ action: expect.objectContaining({ path: '/v1/work-orders/w1/evidence', taskId: 'w1' }), body: { missing: ['After photo'] } }),
      );
    });

    it('keeps the uploaded file id when attaching fails, so a retry does not upload again', async () => {
      let online = true;
      const send = vi.fn(async (url: RequestInfo | URL) => {
        if (String(url) === '/api/v1/files') return json(201, { id: 'f1' });
        if (!online) throw new TypeError('Failed to fetch');
        return json(201, {});
      });
      const sync = createSyncService(db, send as typeof fetch);
      await db.pendingUploads.add({ taskId: 'w1', kind: 'after_photo', blob, fileName: 'a.jpg', createdAt: 1, attempts: 0 });
      online = false;
      await sync.flush();
      expect((await db.pendingUploads.toArray())[0]).toMatchObject({ fileId: 'f1' });

      online = true;
      send.mockClear();
      await sync.flush();
      expect(send.mock.calls.map((c) => String(c[0]))).toEqual(['/api/v1/work-orders/w1/evidence']);
      expect(await db.pendingUploads.count()).toBe(0);
    });

    it('sends photos and writes in the order the technician made them', async () => {
      const sent: string[] = [];
      const send = vi.fn(async (url: RequestInfo | URL) => {
        sent.push(String(url));
        return String(url) === '/api/v1/files' ? json(201, { id: 'f1' }) : json(200, {});
      });
      const sync = createSyncService(db, send as typeof fetch);
      await db.pendingActions.add({ method: 'PATCH', path: '/v1/work-orders/w1/status', body: { status: 'In progress' }, taskId: 'w1', createdAt: 1, attempts: 0 });
      await db.pendingActions.add({ method: 'POST', path: '/v1/work-orders/w1/complete', body: {}, taskId: 'w1', createdAt: 3, attempts: 0 });
      await db.pendingUploads.add({ taskId: 'w1', kind: 'after_photo', blob, fileName: 'a.jpg', createdAt: 2, attempts: 0 });
      await sync.flush();
      expect(sent).toEqual(['/api/v1/work-orders/w1/status', '/api/v1/files', '/api/v1/work-orders/w1/evidence', '/api/v1/work-orders/w1/complete']);
    });

    it('drops a photo the backend refuses and says which one', async () => {
      const send = vi.fn(async () => json(400, { error: { message: 'Unsupported file format' } }));
      const sync = createSyncService(db, send);
      const rejected = vi.fn();
      sync.onRejected(rejected);
      await db.pendingUploads.add({ taskId: 'w1', kind: 'after_photo', blob, fileName: 'a.heic', createdAt: 1, attempts: 0 });
      await sync.flush();
      expect(await db.pendingUploads.count()).toBe(0);
      expect(rejected).toHaveBeenCalledWith(
        expect.objectContaining({ status: 400, message: 'Unsupported file format', action: expect.objectContaining({ body: { kind: 'after_photo' }, taskId: 'w1' }) }),
      );
    });
  });

  it('hands the backend’s answer to listeners when a write is accepted', async () => {
    const send = vi.fn(async () => json(200, { outcome: 'missing', missing: ['After photo'] }));
    const sync = createSyncService(db, send);
    const accepted = vi.fn();
    sync.onAccepted(accepted);
    await sync.enqueue({ method: 'POST', path: '/v1/work-orders/w1/complete', body: { notes: 'x' }, taskId: 'w1' });
    await sync.flush();
    expect(accepted).toHaveBeenCalledWith(expect.objectContaining({ body: { outcome: 'missing', missing: ['After photo'] } }));
  });

  describe('retries', () => {
    afterEach(() => vi.useRealTimers());

    it('backs off 2 s, 4 s, 8 s … up to 5 minutes, with jitter', () => {
      const mid = () => 0.5;
      expect([1, 2, 3, 4].map((n) => backoffMs(n, mid))).toEqual([2000, 4000, 8000, 16000]);
      expect(backoffMs(20, mid)).toBe(300_000);
      expect(backoffMs(1, () => 0)).toBe(1600);
      expect(backoffMs(1, () => 1)).toBe(2400);
    });

    it('counts failed attempts without a network too, and retries on its own after the backoff', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
      let up = false;
      const send = vi.fn(async () => {
        if (!up) throw new TypeError('Failed to fetch');
        return json(200);
      });
      const sync = createSyncService(db, send as typeof fetch, { autoRetry: true, random: () => 0.5 });
      await db.pendingActions.add({ method: 'PATCH', path: '/v1/a', createdAt: 1, attempts: 0 });
      expect(await sync.flush()).toBe('stalled');
      expect(await db.pendingActions.toArray()).toEqual([expect.objectContaining({ attempts: 1, lastError: 'No connection' })]);
      expect(sync.getState().nextRetryAt).toBe(Date.now() + 2000);

      up = true;
      await vi.advanceTimersByTimeAsync(2000);
      await vi.waitFor(async () => expect(await db.pendingActions.count()).toBe(0));
      await vi.waitFor(() => expect(sync.getState()).toEqual({ syncing: false, nextRetryAt: null }));
      expect(send).toHaveBeenCalledTimes(2);
      sync.dispose();
    });

    it('does not try while the device is offline, and asks for Background Sync', async () => {
      const send = vi.fn(async () => json(200));
      const onStalled = vi.fn();
      const sync = createSyncService(db, send, { isOnline: () => false, autoRetry: true, onStalled });
      await db.pendingActions.add({ method: 'PATCH', path: '/v1/a', createdAt: 1, attempts: 0 });
      expect(await sync.flush()).toBe('stalled');
      expect(send).not.toHaveBeenCalled();
      expect(onStalled).toHaveBeenCalledTimes(1);
      expect(sync.getState().nextRetryAt).toBeNull(); // the online event sends it, not a timer
    });

    it('reports syncing while sending', async () => {
      let release!: () => void;
      const send = vi.fn(() => new Promise<Response>((r) => (release = () => r(json(200)))));
      const sync = createSyncService(db, send);
      const states: boolean[] = [];
      sync.subscribe(() => states.push(sync.getState().syncing));
      await db.pendingActions.add({ method: 'PATCH', path: '/v1/a', createdAt: 1, attempts: 0 });
      const done = sync.flush();
      await vi.waitFor(() => expect(send).toHaveBeenCalled());
      expect(sync.getState().syncing).toBe(true);
      release();
      await done;
      expect(states.at(-1)).toBe(false);
    });
  });

  it('keeps sending when a listener fails', async () => {
    const send = vi.fn(async () => json(200));
    const sync = createSyncService(db, send);
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    sync.onAccepted(() => {
      throw new Error('boom');
    });
    await sync.enqueue({ method: 'PATCH', path: '/v1/a' });
    await sync.enqueue({ method: 'PATCH', path: '/v1/b' });
    await sync.flush();
    expect(await db.pendingActions.count()).toBe(0);
    spy.mockRestore();
  });

  it('passes on what the service worker synced, marked remote', async () => {
    const sync = createSyncService(db, vi.fn());
    const accepted = vi.fn();
    const rejected = vi.fn();
    sync.onAccepted(accepted);
    sync.onRejected(rejected);
    const action = { method: 'PATCH' as const, path: '/v1/work-orders/w1/status', body: { status: 'En route' }, taskId: 'w1', createdAt: 1, attempts: 0 };
    await sync.relay({ type: 'accepted', acceptance: { action, body: {} } });
    await sync.relay({ type: 'rejected', rejection: { action, status: 409, message: 'Reassigned' } });
    expect(accepted).toHaveBeenCalledWith(expect.objectContaining({ remote: true }));
    expect(rejected).toHaveBeenCalledWith(expect.objectContaining({ remote: true, message: 'Reassigned' }));
  });
});
