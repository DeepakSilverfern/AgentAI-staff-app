import type { Briefing, VoiceAction, VoiceScreenContext } from '@/lib/api/types';

/** "Try saying" for the staff portal (mockup VSUG.staff). */
export const STAFF_SUGGESTIONS = [
  'Open my next task',
  'Read the briefing',
  'I’m on my way',
  'I’ve arrived',
  'Add before photo',
  'Add after photo',
  'Note: cleared the drain and topped up refrigerant, tested at 18 degrees',
  'Mark complete',
] as const;

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const sentence = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);

/**
 * The briefing as one spoken paragraph (mockup briefingText). Built from the Work Order agent's briefing; the SLA
 * wording is the backend's (slaText), never recalculated here. The agent's own summary is read when the agent wrote
 * it (it carries what the AI read from the resident's photo); a template summary only repeats the facts above.
 */
export function briefingText(b: Briefing): string {
  const parts = [sentence([b.title, `at ${b.where}`, b.when].filter(Boolean).join(', '))];
  parts.push(sentence(`Priority ${b.priority}${b.slaText ? `, ${lower(b.slaText)}` : ''}`));
  if (b.residentNotes) parts.push(`Resident says: ${sentence(b.residentNotes)}`);
  if (b.access) parts.push(`Access: ${sentence(b.access)}`);
  if (b.generatedBy === 'agent' && b.summary) parts.push(sentence(b.summary));
  if (b.isRepeat) parts.push('This is a repeat visit.');
  return parts.join(' ');
}

/** What the staff portal does on screen for one command (mockup staffCmd, its on-screen half). */
export type StaffStep =
  | { kind: 'go'; href: string }
  | { kind: 'photo'; taskId: string; photo: 'before' | 'after' }
  | { kind: 'notes'; taskId: string };

const TASK_PATH = /^\/tasks\/([0-9a-f-]{36})\/?$/i;

export const taskHref = (id: string) => `/tasks/${encodeURIComponent(id)}`;

/**
 * Turns the backend's actions into steps, in order. The backend has already run the command (status change, note,
 * completion); these only move the screen: open_task -> the task, navigate tasks -> My tasks, focus on evidence ->
 * that photo's camera, focus on work notes -> the notes field. Screens of other apps are ignored.
 */
export function planStaffActions(actions: readonly VoiceAction[]): StaffStep[] {
  const steps: StaffStep[] = [];
  for (const a of actions) {
    if (a.type === 'open_task') steps.push({ kind: 'go', href: taskHref(a.workOrderId) });
    else if (a.type === 'navigate' && a.screen === 'tasks') steps.push({ kind: 'go', href: '/' });
    else if (a.type === 'focus' && a.id && (a.target === 'evidence_before' || a.target === 'evidence_after'))
      steps.push({ kind: 'photo', taskId: a.id, photo: a.target === 'evidence_before' ? 'before' : 'after' });
    else if (a.type === 'focus' && a.id && a.target === 'work_notes') steps.push({ kind: 'notes', taskId: a.id });
  }
  return steps;
}

/** The task open on screen, from the path (/tasks/{id}); null elsewhere. */
export function openTaskId(pathname: string): string | null {
  return TASK_PATH.exec(pathname)?.[1] ?? null;
}

/** screenContext for POST /v1/voice/command: the screen, and the task open on it. */
export function staffScreenContext(pathname: string): VoiceScreenContext {
  const taskId = openTaskId(pathname);
  if (taskId) return { screen: 'task', taskId };
  const section = pathname.split('/')[1];
  return { screen: section ? section.slice(0, 60) : 'tasks' };
}
