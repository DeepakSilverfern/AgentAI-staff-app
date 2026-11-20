import type { Briefing } from '@/lib/api/types';
import { briefingText, planStaffActions, staffScreenContext } from './staff-commands';

const id = '3f2b9c1e-7a6d-4c1b-9e2f-0a1b2c3d4e5f';

const briefing: Briefing = {
  workOrderId: id,
  reference: 'MNT-2442',
  title: 'Split AC not cooling',
  priority: 'P2',
  status: 'Assigned',
  where: 'A-1204',
  when: 'tomorrow, 9 AM–12 PM',
  dueAt: '2026-11-20T05:00:00Z',
  slaText: 'Due in 24 h',
  access: 'A golden retriever lives in the apartment; the resident will secure it',
  residentName: 'Aisha Rahman',
  residentNotes: 'Water dripping from the indoor unit',
  history: [],
  isRepeat: true,
  summary: 'Likely a blocked drain line or low refrigerant, so bring a drain pump and R32.',
  generatedBy: 'agent',
};

describe('briefingText', () => {
  it('reads the briefing as the mockup does, with the backend’s SLA wording', () => {
    expect(briefingText(briefing)).toBe(
      'Split AC not cooling, at A-1204, tomorrow, 9 AM–12 PM. Priority P2, due in 24 h. Resident says: Water dripping from the indoor unit. ' +
        'Access: A golden retriever lives in the apartment; the resident will secure it. ' +
        'Likely a blocked drain line or low refrigerant, so bring a drain pump and R32. This is a repeat visit.',
    );
  });

  it('skips what is missing, and a template summary that only repeats the facts', () => {
    const text = briefingText({ ...briefing, when: null, slaText: null, residentNotes: null, access: '', isRepeat: false, generatedBy: 'template' });
    expect(text).toBe('Split AC not cooling, at A-1204. Priority P2.');
  });
});

describe('planStaffActions', () => {
  it('opens the task, then the camera for the photo', () => {
    expect(
      planStaffActions([
        { type: 'open_task', workOrderId: id, reference: 'MNT-2442' },
        { type: 'focus', target: 'evidence_after', id },
      ]),
    ).toEqual([
      { kind: 'go', href: `/tasks/${id}` },
      { kind: 'photo', taskId: id, photo: 'after' },
    ]);
  });

  it('goes back to My tasks, shows the notes, and ignores other apps’ screens', () => {
    expect(
      planStaffActions([
        { type: 'focus', target: 'work_notes', id },
        { type: 'navigate', screen: 'tasks' },
        { type: 'navigate', screen: 'approvals' },
        { type: 'focus', target: 'approval', id: 'a1' },
      ]),
    ).toEqual([
      { kind: 'notes', taskId: id },
      { kind: 'go', href: '/' },
    ]);
  });
});

describe('staffScreenContext', () => {
  it('sends the task open on screen', () => {
    expect(staffScreenContext(`/tasks/${id}`)).toEqual({ screen: 'task', taskId: id });
    expect(staffScreenContext('/')).toEqual({ screen: 'tasks' });
    expect(staffScreenContext('/profile')).toEqual({ screen: 'profile' });
  });
});
