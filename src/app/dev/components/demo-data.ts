import type { StaffTask } from '@/lib/api/types';

/** Fixed clock for the demo, so the SLA texts match the mockup screenshot. */
export const DEMO_NOW = new Date('2026-11-19T05:00:00Z'); // 09:00 Dubai

const at = (minutes: number) => new Date(DEMO_NOW.getTime() + minutes * 60_000).toISOString();

function task(t: Partial<StaffTask> & Pick<StaffTask, 'id' | 'reference' | 'title' | 'priority' | 'status'>): StaffTask {
  return {
    propertyId: 'p1',
    unitId: null,
    unitCode: null,
    location: null,
    caseId: null,
    category: 'HVAC',
    staffId: 's1',
    dueAt: null,
    slaText: null,
    visitWindow: null,
    isRepeat: false,
    notes: null,
    createdAt: at(-60),
    updatedAt: at(-60),
    ...t,
  };
}

/** docs/mockup/screens/staff-tasks-*.png */
export const mockupTasks: StaffTask[] = [
  task({ id: 'w1', reference: 'MNT-2442', title: 'Split AC not cooling, water dripping from indoor unit', priority: 'P2', status: 'Assigned', unitCode: 'A-1204', visitWindow: 'tomorrow, 9 AM–12 PM', dueAt: at(24 * 60) }),
  task({ id: 'w2', reference: 'MNT-2384', title: 'Thermostat not responding in bedroom', priority: 'P3', status: 'Assigned', unitCode: 'A-0907', visitWindow: 'Today after 6 PM', dueAt: at(300) }),
  task({ id: 'w3', reference: 'MNT-2386', title: 'Quarterly filter check, gym air-handling unit', priority: 'P4', status: 'Assigned', location: 'Gym, Tower A podium', visitWindow: 'Before 6 AM or after 10 PM', dueAt: at(1560) }),
];

/** Other states a card can be in. */
export const stateTasks: StaffTask[] = [
  task({ id: 's1', reference: 'MNT-2390', title: 'Water leak under kitchen sink', priority: 'P1', status: 'En route', unitCode: 'A-0503', visitWindow: 'Now', dueAt: at(25) }),
  task({ id: 's2', reference: 'MNT-2379', title: 'Kitchen tap leaking under sink', priority: 'P3', status: 'Reopened', unitCode: 'B-0807', visitWindow: 'Today 10 AM–1 PM', dueAt: at(-120), isRepeat: true }),
  task({ id: 's3', reference: 'MNT-2375', title: 'Bathroom exhaust fan rattling', priority: 'P3', status: 'Awaiting confirmation', unitCode: 'B-1502', visitWindow: 'Today 4–6 PM', dueAt: at(-30) }),
];

export const workOrderSteps = [
  { stage: 'understand', text: 'AC not cooling in A-1204, water dripping' },
  { stage: 'check', text: 'HVAC technicians in Tower A and their open tasks' },
  { stage: 'decide', text: 'Ravi Kumar: HVAC, Tower A, fewest open tasks' },
  { stage: 'execute', text: 'Opened MNT-2442 and assigned Ravi for tomorrow 9 AM–12 PM' },
  { stage: 'follow_through', text: 'Sent Ravi a briefing' },
];
