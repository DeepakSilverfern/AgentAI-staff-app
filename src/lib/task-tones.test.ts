import { isDone, isNew, priorityTone, statusKey, statusTone } from './task-tones';

describe('task tones', () => {
  it('colours priorities like the mockup', () => {
    expect(priorityTone('P1')).toBe('danger');
    expect(priorityTone('P2')).toBe('warning');
    expect(priorityTone('P3')).toBe('neutral');
  });

  it('colours statuses like the mockup', () => {
    expect(statusTone('Assigned')).toBe('neutral');
    expect(statusTone('En route')).toBe('info');
    expect(statusTone('In progress')).toBe('info');
    expect(statusTone('Reopened')).toBe('danger');
    expect(statusTone('Missed')).toBe('danger');
    expect(statusTone('Awaiting confirmation')).toBe('warning');
    expect(statusTone('Closed')).toBe('success');
    expect(isDone('In progress')).toBe(false);
  });

  it('maps each status to its label key', () => {
    expect(statusKey('Assigned')).toBe('assigned');
    expect(statusKey('En route')).toBe('enRoute');
    expect(statusKey('Awaiting confirmation')).toBe('awaitingConfirmation');
    expect(statusKey('Something new')).toBeNull();
  });

  it('marks unopened open tasks as new', () => {
    const seen = new Set(['a']);
    expect(isNew({ id: 'a', status: 'Assigned' }, seen)).toBe(false);
    expect(isNew({ id: 'b', status: 'Assigned' }, seen)).toBe(true);
    expect(isNew({ id: 'b', status: 'Closed' }, seen)).toBe(false);
  });
});
