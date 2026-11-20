// @vitest-environment node
// Node: native Blob/FormData that fake-indexeddb can store (jsdom Blobs lose their data when cloned).
import 'fake-indexeddb/auto';
import type { StaffTask } from '@/lib/api/types';
import { claimOfflineData, clearOfflineData, loadTasks, logActivity, markTaskSeen, offlineDb, saveTasks, updateDraft } from './db';

const task = (id: string) => ({ id, reference: `MNT-${id}`, title: id, status: 'Assigned', priority: 'P3' }) as StaffTask;
const db = offlineDb();

beforeEach(() => clearOfflineData(db));

describe('offline db', () => {
  it('keeps the backend’s order and drops seen marks for tasks no longer assigned', async () => {
    await saveTasks([task('b'), task('a')]);
    await markTaskSeen('a');
    await markTaskSeen('b');
    expect((await loadTasks()).tasks.map((t) => t.id)).toEqual(['b', 'a']);

    await saveTasks([task('a')]);
    expect((await loadTasks()).tasks.map((t) => t.id)).toEqual(['a']);
    expect(await db.seen.toCollection().primaryKeys()).toEqual(['a']);
  });

  it('keeps the first time a task was opened', async () => {
    await markTaskSeen('a');
    const first = (await db.seen.get('a'))!.openedAt;
    await new Promise((r) => setTimeout(r, 5));
    await markTaskSeen('a');
    expect((await db.seen.get('a'))!.openedAt).toBe(first);
  });

  it('clears another user’s data when someone else signs in', async () => {
    await claimOfflineData('ravi');
    await saveTasks([task('a')]);
    await db.pendingActions.add({ method: 'PATCH', path: '/v1/x', createdAt: 1, attempts: 0 });

    await claimOfflineData('ravi');
    expect((await loadTasks()).tasks).toHaveLength(1);

    await claimOfflineData('hassan');
    expect((await loadTasks()).tasks).toHaveLength(0);
    expect(await db.pendingActions.count()).toBe(0);
    expect((await db.meta.get('ownerId'))?.value).toBe('hassan');
  });

  it('empties everything on sign-out', async () => {
    await claimOfflineData('ravi');
    await saveTasks([task('a')]);
    await markTaskSeen('a');
    await clearOfflineData();
    expect((await loadTasks()).cachedAt).toBeNull();
    expect(await db.seen.count()).toBe(0);
    expect(await db.meta.count()).toBe(0);
  });

  it('merges draft changes and keeps photos already taken', async () => {
    const photo = new Blob(['x']);
    await updateDraft('a', { notes: 'Cleared drain' });
    await updateDraft('a', { photos: { before_photo: photo } });
    await updateDraft('a', { parts: 'R32' });
    expect(await db.drafts.get('a')).toMatchObject({ notes: 'Cleared drain', parts: 'R32', photos: { before_photo: expect.any(Blob) } });
  });

  it('drops drafts, briefings and activity for tasks no longer assigned, and everything on sign-out', async () => {
    await saveTasks([task('a'), task('b')]);
    await updateDraft('a', { notes: 'x' });
    await updateDraft('b', { notes: 'y' });
    await logActivity('a', 'En route');
    await logActivity('b', 'En route');
    await db.briefings.put({ id: 'b', briefing: {} as never, cachedAt: 1 });

    await saveTasks([task('a')]);
    expect(await db.drafts.toCollection().primaryKeys()).toEqual(['a']);
    expect((await db.activity.toArray()).map((r) => r.taskId)).toEqual(['a']);
    expect(await db.briefings.count()).toBe(0);

    await clearOfflineData(db);
    expect(await db.drafts.count()).toBe(0);
    expect(await db.activity.count()).toBe(0);
  });
});
