import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { StaffTask } from '@/lib/api/types';
import { TaskListPanel } from './task-list-panel';

const now = new Date('2026-11-19T05:00:00Z');
const task = (id: string, t: Partial<StaffTask>) =>
  ({ id, reference: `MNT-${id}`, category: 'HVAC', unitCode: 'A-0907', location: null, visitWindow: null, dueAt: null, priority: 'P3', status: 'Assigned', title: id, ...t }) as StaffTask;
const tasks = [task('a', { title: 'Thermostat' }), task('b', { title: 'Filter check' }), task('c', { title: 'Old job', status: 'Closed' })];
const labels = {
  title: 'My tasks', onShift: 'On shift', openTab: 'Open tasks', closedTab: 'Closed', emptyOpen: 'Nothing open',
  emptyClosed: 'Nothing closed', completed: 'Completed', new: 'New', savedOffline: 'Saved offline',
};

describe('TaskListPanel', () => {
  it('shows open tasks with counts, and switches to closed ones', async () => {
    render(<TaskListPanel tasks={tasks} name="Ravi Kumar" isNew={(t) => t.id === 'a'} unsynced={new Set()} labels={labels} now={now} />);
    const list = screen.getByRole('region', { name: 'My tasks' });
    expect(within(list).getAllByRole('article').map((a) => within(a).getByRole('heading').textContent)).toEqual(['Thermostat', 'Filter check']);
    expect(screen.getByRole('button', { name: 'Open tasks 2' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByText('New')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Closed 1' }));
    expect(within(list).getAllByRole('article').map((a) => within(a).getByRole('heading').textContent)).toEqual(['Old job']);
  });

  it('opens on the tab holding the current task and highlights it', () => {
    render(<TaskListPanel tasks={tasks} name="Ravi Kumar" currentId="c" isNew={() => false} unsynced={new Set()} labels={labels} now={now} />);
    expect(screen.getByRole('button', { name: 'Closed 1' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: 'Old job' })).toHaveAttribute('aria-current', 'page');
  });

  it('says so when a tab is empty', () => {
    render(<TaskListPanel tasks={[]} name="Ravi Kumar" isNew={() => false} unsynced={new Set()} labels={labels} now={now} />);
    expect(screen.getByText('Nothing open')).toBeInTheDocument();
  });
});
