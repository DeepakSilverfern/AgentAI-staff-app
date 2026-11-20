// @vitest-environment node
import 'fake-indexeddb/auto';
import type { StaffTask } from '@/lib/api/types';
import { clearOfflineData, offlineDb, updateDraft } from '@/offline/db';
import { applyVoiceChange } from './voice-results';

const task = (id: string, status: string) => ({ id, reference: `MNT-${id}`, title: id, status, priority: 'P2' }) as StaffTask;
const db = offlineDb();
const base = { command: 'update_task_status', status: 'done', taskId: 'w1', actorName: 'Ravi Kumar' };

beforeEach(() => clearOfflineData(db));

describe('applyVoiceChange', () => {
  it('adds the status change to the timeline and starts a new visit’s form on "on my way"', async () => {
    await updateDraft('w1', { notes: 'old visit' }, db);
    await applyVoiceChange({ ...base, before: [task('w1', 'Assigned'), task('w2', 'Assigned')], after: [task('w1', 'En route'), task('w2', 'Assigned')] }, db);
    expect((await db.activity.toArray()).map((a) => [a.taskId, a.text])).toEqual([['w1', 'En route (Ravi Kumar)']]);
    expect(await db.drafts.get('w1')).toBeUndefined();
  });

  it('marks the job done when the backend accepted "mark complete"', async () => {
    await applyVoiceChange({ ...base, command: 'complete_task', before: [task('w1', 'In progress')], after: [task('w1', 'Awaiting confirmation')] }, db);
    expect((await db.drafts.get('w1'))?.completedAt).toBeGreaterThan(0);
    expect((await db.activity.toArray())[0]!.text).toBe('Completed with evidence; awaiting resident confirmation');
  });

  it('keeps the backend’s missing list when it refused to complete', async () => {
    await applyVoiceChange(
      { ...base, command: 'complete_task', status: 'needs_input', missing: ['After photo', 'Work notes'], before: [task('w1', 'In progress')], after: [task('w1', 'In progress')] },
      db,
    );
    expect((await db.drafts.get('w1'))?.missing).toEqual(['After photo', 'Work notes']);
    expect((await db.activity.toArray())[0]!.text).toBe('Evidence check: missing after photo, work notes');
  });

  it('writes nothing when nothing changed', async () => {
    await applyVoiceChange({ ...base, command: 'open_task', before: [task('w1', 'Assigned')], after: [task('w1', 'Assigned')] }, db);
    expect(await db.activity.count()).toBe(0);
  });
});
