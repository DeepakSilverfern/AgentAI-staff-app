import type { StaffTask } from '@/lib/api/types';
import { logActivity, offlineDb, updateDraft } from '@/offline/db';

export interface VoiceChange {
  /** My tasks before the command ran, and as reloaded after it. */
  before: readonly StaffTask[] | undefined;
  after: readonly StaffTask[];
  /** From POST /v1/voice/command. */
  command: string | null;
  status: string;
  /** The task the command was about (screen or open_task). */
  taskId: string | null;
  /** GET .../evidence `missing` after a "Mark complete" the backend refused. */
  missing?: readonly string[];
  actorName: string;
}

/**
 * A voice command changes the job at the backend directly, not through the sync service, so this writes to the
 * device store what applyAccepted writes for a tapped change: the timeline entry, a new visit's cleared form,
 * the completion (or the evidence still missing). Driven by the reloaded statuses, not by the reply wording.
 */
export async function applyVoiceChange(change: VoiceChange, db = offlineDb()): Promise<void> {
  const previous = new Map((change.before ?? []).map((t) => [t.id, t.status]));
  for (const task of change.after) {
    const was = previous.get(task.id);
    if (was === undefined || was === task.status) continue;
    if (task.status === 'En route' || task.status === 'In progress') {
      await logActivity(task.id, `${task.status} (${change.actorName})`, db);
      if (task.status === 'En route') await db.drafts.delete(task.id);
    } else if (task.status === 'Awaiting confirmation') {
      await updateDraft(task.id, { missing: [], completedAt: Date.now() }, db);
      await logActivity(task.id, 'Completed with evidence; awaiting resident confirmation', db);
    }
  }
  if (change.command === 'complete_task' && change.status === 'needs_input' && change.taskId && change.missing?.length) {
    await updateDraft(change.taskId, { missing: [...change.missing] }, db);
    await logActivity(change.taskId, `Evidence check: missing ${change.missing.join(', ').toLowerCase()}`, db);
  }
}
