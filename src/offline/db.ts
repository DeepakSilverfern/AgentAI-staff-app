import Dexie, { type EntityTable } from 'dexie';
import type { Briefing, StaffTask } from '@/lib/api/types';

/** A task as last fetched from GET /v1/staff/me/work-orders, kept for offline use. */
export interface CachedTask {
  id: string;
  /** Position in the backend's order (open first, by priority then due time). */
  position: number;
  task: StaffTask;
  cachedAt: number;
}

/** When the technician first opened a task on this device (drives the "New" marker). */
export interface SeenTask {
  id: string;
  openedAt: number;
}

/** A write waiting to reach the backend (CLAUDE.md: save to IndexedDB first, send when online). */
export interface PendingAction {
  seq?: number;
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  /** Backend path under /v1, e.g. "/v1/work-orders/{id}/status". */
  path: string;
  body?: unknown;
  /** Work order the action belongs to, so the screen can show "Saved offline" on it. */
  taskId?: string;
  createdAt: number;
  attempts: number;
  lastError?: string;
}

export type EvidencePhotoKind = 'before_photo' | 'after_photo';

/**
 * A completion photo waiting to reach the backend: uploaded through POST /v1/files, then attached with
 * POST /v1/work-orders/{taskId}/evidence. Sent in createdAt order together with pendingActions.
 */
export interface PendingUpload {
  seq?: number;
  taskId: string;
  kind: EvidencePhotoKind;
  blob: Blob;
  fileName: string;
  /** Set once POST /v1/files succeeded, so a retry only repeats the attach step. */
  fileId?: string;
  createdAt: number;
  attempts: number;
  lastError?: string;
}

/** The technician's unsent completion form for one task, kept on the device until the job is done. */
export interface CompletionDraft {
  taskId: string;
  notes: string;
  parts: string;
  /** Photos taken on this device, for the preview tiles (the upload itself is a PendingUpload). */
  photos: Partial<Record<EvidencePhotoKind, Blob>>;
  /** Last answer from POST /complete with outcome "missing": the backend's list, shown as-is. */
  missing?: string[];
  /** Set when the backend accepted the completion (awaiting the resident's confirmation). */
  completedAt?: number;
  updatedAt: number;
}

/** What the technician did on this device, with when (the task timeline until the backend exposes one). */
export interface TaskActivity {
  seq?: number;
  taskId: string;
  at: number;
  text: string;
}

/** The Work Order agent's briefing as last fetched, for reading it offline. */
export interface CachedBriefing {
  id: string;
  briefing: Briefing;
  cachedAt: number;
}

/** Key/value facts about the store itself, e.g. which user it belongs to. */
export interface MetaRow {
  key: string;
  value: string;
}

export type StaffDb = Dexie & {
  tasks: EntityTable<CachedTask, 'id'>;
  seen: EntityTable<SeenTask, 'id'>;
  pendingActions: EntityTable<PendingAction, 'seq'>;
  pendingUploads: EntityTable<PendingUpload, 'seq'>;
  drafts: EntityTable<CompletionDraft, 'taskId'>;
  activity: EntityTable<TaskActivity, 'seq'>;
  briefings: EntityTable<CachedBriefing, 'id'>;
  meta: EntityTable<MetaRow, 'key'>;
};

export const DB_NAME = 'staff-portal';

function open(): StaffDb {
  const db = new Dexie(DB_NAME) as StaffDb;
  db.version(1).stores({
    tasks: 'id, position',
    seen: 'id',
    pendingActions: '++seq, taskId',
    pendingUploads: '++seq, taskId',
    meta: 'key',
  });
  db.version(2).stores({ drafts: 'taskId', activity: '++seq, taskId', briefings: 'id' });
  return db;
}

let instance: StaffDb | null = null;

/** The one IndexedDB store for this device. Holds only the signed-in technician's own tasks. */
export function offlineDb(): StaffDb {
  instance ??= open();
  return instance;
}

const OWNER = 'ownerId';

/** Empties every table. Called on sign-out (CLAUDE.md: offline storage is cleared on logout). */
export async function clearOfflineData(db = offlineDb()): Promise<void> {
  const tables = [db.tasks, db.seen, db.pendingActions, db.pendingUploads, db.drafts, db.activity, db.briefings, db.meta];
  await db.transaction('rw', tables, async () => {
    await Promise.all(tables.map((t) => t.clear()));
  });
}

/**
 * Makes sure the store belongs to `userId`. If someone else used this device last and didn't sign
 * out (session expired), their tasks and queued writes are dropped before anything is shown.
 */
export async function claimOfflineData(userId: string, db = offlineDb()): Promise<void> {
  const owner = await db.meta.get(OWNER);
  if (owner?.value === userId) return;
  if (owner) await clearOfflineData(db);
  await db.meta.put({ key: OWNER, value: userId });
}

/**
 * Replaces the cached task list with a fresh one. Anything kept per task (seen marks, briefings, drafts,
 * activity) is dropped for tasks no longer assigned, so the device only holds the technician's own jobs.
 */
export async function saveTasks(tasks: StaffTask[], db = offlineDb()): Promise<void> {
  const now = Date.now();
  const ids = new Set(tasks.map((t) => t.id));
  const gone = (keys: string[]) => keys.filter((id) => !ids.has(id));
  await db.transaction('rw', [db.tasks, db.seen, db.briefings, db.drafts, db.activity], async () => {
    await db.tasks.clear();
    await db.tasks.bulkPut(tasks.map((task, position) => ({ id: task.id, position, task, cachedAt: now })));
    await db.seen.bulkDelete(gone(await db.seen.toCollection().primaryKeys()));
    await db.briefings.bulkDelete(gone(await db.briefings.toCollection().primaryKeys()));
    await db.drafts.bulkDelete(gone(await db.drafts.toCollection().primaryKeys()));
    await db.activity.filter((a) => !ids.has(a.taskId)).delete();
  });
}

/** Cached tasks in the backend's order, with when they were saved (null if never). */
export async function loadTasks(db = offlineDb()): Promise<{ tasks: StaffTask[]; cachedAt: number | null }> {
  const rows = await db.tasks.orderBy('position').toArray();
  return { tasks: rows.map((r) => r.task), cachedAt: rows[0]?.cachedAt ?? null };
}

export async function markTaskSeen(id: string, db = offlineDb()): Promise<void> {
  if (!(await db.seen.get(id))) await db.seen.put({ id, openedAt: Date.now() });
}

/** Merges `patch` into the task's completion draft (created empty on first use). */
export async function updateDraft(taskId: string, patch: Partial<Omit<CompletionDraft, 'taskId'>>, db = offlineDb()): Promise<void> {
  await db.transaction('rw', db.drafts, async () => {
    const current = (await db.drafts.get(taskId)) ?? { taskId, notes: '', parts: '', photos: {}, updatedAt: 0 };
    await db.drafts.put({ ...current, ...patch, photos: { ...current.photos, ...patch.photos }, updatedAt: Date.now() });
  });
}

export async function logActivity(taskId: string, text: string, db = offlineDb()): Promise<void> {
  await db.activity.add({ taskId, text, at: Date.now() });
}

const OWNER_NAME = 'ownerName';

/** The signed-in technician's name, for timeline entries written when the service worker syncs with no page open. */
export async function setOwnerName(name: string, db = offlineDb()): Promise<void> {
  await db.meta.put({ key: OWNER_NAME, value: name });
}

export async function ownerName(db = offlineDb()): Promise<string | null> {
  return (await db.meta.get(OWNER_NAME))?.value ?? null;
}
