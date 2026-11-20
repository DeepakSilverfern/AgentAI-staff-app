import type { CompletionResult } from '@/lib/api/types';
import { logActivity, offlineDb, updateDraft } from '@/offline/db';
import type { Acceptance, Rejection } from '@/offline/sync-service';

/** No React here: also run by the service worker when it syncs with no page open (src/app/sw.ts). */
const ref = /^\/v1\/work-orders\/([^/]+)\/(status|evidence|complete)$/;
const PHOTO_TEXT = { before_photo: 'Before photo added', after_photo: 'After photo added' } as const;

export type WorkOrderWrite = { taskId: string; kind: 'status' | 'evidence' | 'complete' };

export function parseWorkOrderPath(path: string): WorkOrderWrite | null {
  const m = ref.exec(path);
  return m ? { taskId: m[1]!, kind: m[2] as WorkOrderWrite['kind'] } : null;
}

/**
 * Applies the backend's answer to a work order write to the device store:
 * - status: timeline entry; "En route" starts a new visit, so last visit's form (after a reopen) is cleared;
 * - evidence: timeline entry;
 * - complete: the "missing" list exactly as returned, or the job marked done and its draft closed.
 * Timeline entries use the time the technician acted, which may be earlier than when it synced.
 */
export async function applyAccepted({ action, body }: Acceptance, actorName: string, db = offlineDb()): Promise<WorkOrderWrite | null> {
  const write = parseWorkOrderPath(action.path);
  if (!write) return null;
  const id = write.taskId;
  if (write.kind === 'status') {
    const status = (action.body as { status: string }).status;
    await db.activity.add({ taskId: id, at: action.createdAt, text: `${status} (${actorName})` });
    if (status === 'En route') await db.drafts.delete(id);
  } else if (write.kind === 'evidence') {
    const photo = (action.body as { kind?: keyof typeof PHOTO_TEXT }).kind;
    if (photo && PHOTO_TEXT[photo]) await db.activity.add({ taskId: id, at: action.createdAt, text: PHOTO_TEXT[photo] });
  } else {
    const result = body as CompletionResult;
    if (result.outcome === 'missing') {
      await updateDraft(id, { missing: result.missing }, db);
      await db.activity.add({ taskId: id, at: action.createdAt, text: `Evidence check: missing ${result.missing.join(', ').toLowerCase()}` });
    } else {
      await updateDraft(id, { missing: [], completedAt: Date.now() }, db);
      await logActivity(id, 'Completed with evidence; awaiting resident confirmation', db);
    }
  }
  return write;
}

/** A refused photo is taken off its tile. */
export async function applyRejected({ action }: Rejection, db = offlineDb()): Promise<WorkOrderWrite | null> {
  const write = parseWorkOrderPath(action.path);
  if (!write) return null;
  const photo = (action.body as { kind?: string } | undefined)?.kind;
  if (write.kind === 'evidence' && (photo === 'before_photo' || photo === 'after_photo')) await updateDraft(write.taskId, { photos: { [photo]: undefined } }, db);
  return write;
}
