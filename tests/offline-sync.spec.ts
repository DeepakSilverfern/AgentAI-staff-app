import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
import { password, signIn } from './support';

/**
 * Offline work, then sync (the same network emulation as Chrome DevTools "Offline"): with no network the
 * technician starts work and adds both photos; everything shows "Saved offline"; back online, the queue is
 * sent in the order it was made: status changes, then each photo uploaded and attached.
 *
 * Needs the production build (service worker) and E2E_MUTATE=1: it moves a seeded job of Ravi's that is
 * Assigned, Reopened or Missed to In progress with two photos (the completion test reopens jobs again).
 */
const STARTABLE = ['Assigned', 'Reopened', 'Missed'];
type Task = { id: string; reference: string; status: string };

const photo = (background: string) => sharp({ create: { width: 640, height: 480, channels: 3, background } }).jpeg().toBuffer();

async function addPhoto(page: Page, kind: 'Before photo' | 'After photo', background: string) {
  await page.getByLabel(new RegExp(`^(Add ${kind.toLowerCase()}|✓ ${kind})`)).setInputFiles({ name: 'IMG_0001.jpg', mimeType: 'image/jpeg', buffer: await photo(background) });
  await expect(page.getByText(`✓ ${kind}`)).toBeVisible();
}

test.describe('offline sync', () => {
  test.skip(!password, 'E2E_PASSWORD not set');
  test.skip(process.env.E2E_PROD !== '1', 'Needs the service worker: E2E_PROD=1');
  test.skip(process.env.E2E_MUTATE !== '1', 'Set E2E_MUTATE=1: starts a seeded job and attaches photos');

  test('start work and add photos offline; back online everything syncs in order', async ({ page, context }) => {
    test.setTimeout(120_000);
    await signIn(page);
    const tasks: Task[] = await (await page.request.get('/api/v1/staff/me/work-orders')).json();
    const job = tasks.find((t) => STARTABLE.includes(t.status));
    test.skip(!job, 'No Assigned, Reopened or Missed job for Ravi');

    await page.goto(`/tasks/${job!.id}`);
    await expect(page.getByRole('heading', { level: 1, name: job!.reference })).toBeVisible();
    await page.evaluate(() => navigator.serviceWorker.ready);

    // Writes the backend answered, in order (sent by the page or the service worker). A request whose response
    // is lost (it happens when the network comes back) is sent again; the backend treats the replay as a no-op.
    const write = (url: URL) => /^\/api\/v1\/(files|work-orders\/)/.test(url.pathname);
    const attempted: string[] = [];
    const answered: string[] = [];
    context.on('request', (req) => {
      if (req.method() !== 'GET' && write(new URL(req.url()))) attempted.push(req.url());
    });
    context.on('requestfinished', async (req) => {
      const url = new URL(req.url());
      const res = await req.response();
      if (req.method() !== 'GET' && write(url) && res) answered.push(`${req.method()} ${url.pathname.replace(job!.id, ':id')} ${res.status()}`);
    });

    // --- Offline ---
    await context.setOffline(true);
    const status = page.getByRole('status').filter({ hasText: /Offline|Saved offline|Syncing/ }).first();
    await expect(status).toHaveText('Offline');

    await page.getByRole('button', { name: 'I’m on my way' }).click();
    await page.getByRole('button', { name: 'I’ve arrived, start work' }).click();
    await expect(page.getByRole('heading', { name: 'Complete the job' })).toBeVisible();
    await addPhoto(page, 'Before photo', '#7a8899');
    await addPhoto(page, 'After photo', '#99887a');

    // Saved on the device: header and the affected items say so; nothing reached the network.
    expect(attempted).toEqual([]);
    await expect(status).toHaveText('Saved offline (4)');
    await expect(page.getByText('Saved offline', { exact: true }).first()).toBeVisible();
    const queued = await page.evaluate(
      () =>
        new Promise<number>((resolve, reject) => {
          const open = indexedDB.open('staff-portal');
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const tx = open.result.transaction(['pendingActions', 'pendingUploads']);
            let n = 0;
            let left = 2;
            for (const name of ['pendingActions', 'pendingUploads']) {
              const count = tx.objectStore(name).count();
              count.onsuccess = () => {
                n += count.result;
                if (--left === 0) resolve(n);
              };
            }
          };
        }),
    );
    expect(queued).toBe(4);

    // --- Back online ---
    await context.setOffline(false);
    await expect(page.getByText(/Saved offline|Syncing/)).toHaveCount(0, { timeout: 30_000 });

    // Accepted in the order the technician made them, and nothing refused.
    await expect.poll(() => answered.filter((a) => !a.startsWith('PATCH')).length).toBe(4);
    const ok = answered.filter((a) => /20[01]$/.test(a)).map((a) => a.replace(/ \d+$/, ''));
    expect(answered.filter((a) => !/20[01]$/.test(a))).toEqual([]);
    // Consecutive repeats are replays of one write; both status changes went through (En route, In progress).
    expect(ok.filter((a, i) => a !== ok[i - 1])).toEqual([
      'PATCH /api/v1/work-orders/:id/status',
      'POST /api/v1/files',
      'POST /api/v1/work-orders/:id/evidence',
      'POST /api/v1/files',
      'POST /api/v1/work-orders/:id/evidence',
    ]);
    expect(ok.filter((a) => a.startsWith('PATCH')).length).toBeGreaterThanOrEqual(2);
    await expect(page.getByText(/^Not saved/)).toHaveCount(0);

    // The backend has the result.
    const after: Task[] = await (await page.request.get('/api/v1/staff/me/work-orders')).json();
    expect(after.find((t) => t.id === job!.id)!.status).toBe('In progress');
    const evidence = (await (await page.request.get(`/api/v1/work-orders/${job!.id}/evidence`)).json()) as { beforePhotoFileId: string | null; afterPhotoFileId: string | null };
    expect(evidence.beforePhotoFileId).toEqual(expect.any(String));
    expect(evidence.afterPhotoFileId).toEqual(expect.any(String));
    // Both changes are on the device timeline (written only when the backend accepted them).
    await expect(page.getByText('En route (Ravi Kumar)')).toBeVisible();
    await expect(page.getByText('In progress (Ravi Kumar)')).toBeVisible();
  });
});
