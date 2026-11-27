import { render, screen } from '@testing-library/react';
import type { StaffTask } from '@/lib/api/types';
import { TaskCard } from './task-card';

const now = new Date('2026-11-19T05:00:00Z');
const base = {
  id: 'w1',
  reference: 'MNT-2384',
  title: 'Thermostat not responding in bedroom',
  priority: 'P3',
  status: 'Assigned',
  unitCode: 'A-0907',
  location: null,
  visitWindow: 'Today after 6 PM',
  dueAt: '2026-11-19T10:00:00Z',
} as StaffTask;
const labels = { completed: 'Completed', new: 'New' };

describe('TaskCard', () => {
  it('shows priority, status, title, place, window, SLA and the New marker, and links to the task', () => {
    render(<TaskCard task={base} isNew href="/tasks/w1" labels={labels} statusLabel="To do" now={now} />);
    expect(screen.getByText('P3')).toBeInTheDocument();
    // The design's label for Assigned, as a plain (neutral) pill.
    expect(screen.getByText('To do')).toHaveClass('bg-sunk');
    expect(screen.getByRole('link', { name: 'Thermostat not responding in bedroom' })).toHaveAttribute('href', '/tasks/w1');
    expect(screen.getByText('A-0907 · Today after 6 PM')).toBeInTheDocument();
    expect(screen.getByText('Due in 5 h')).toBeInTheDocument();
    expect(screen.getByText('New')).toBeInTheDocument();
  });

  it('shows the location for common areas and hides New once opened', () => {
    render(<TaskCard task={{ ...base, unitCode: null, location: 'Gym, Tower A podium' }} isNew={false} href="#" labels={labels} now={now} />);
    expect(screen.getByText('Gym, Tower A podium · Today after 6 PM')).toBeInTheDocument();
    expect(screen.queryByText('New')).not.toBeInTheDocument();
  });

  it('shows overdue jobs in coral and reopened ones with a coral pill', () => {
    render(<TaskCard task={{ ...base, status: 'Reopened', priority: 'P1', dueAt: '2026-11-19T03:00:00Z' }} isNew={false} href="#" labels={labels} now={now} />);
    expect(screen.getByText('Overdue by 2 h')).toHaveClass('text-danger');
    expect(screen.getByText('Reopened')).toHaveClass('bg-pill-danger');
    expect(screen.getByText('P1')).toHaveClass('bg-pill-danger');
  });

  it('marks a task with a change saved on the device and not yet synced', () => {
    const { rerender } = render(<TaskCard task={base} isNew={false} href="/tasks/w1" labels={labels} now={now} />);
    expect(screen.queryByText('Saved offline')).not.toBeInTheDocument();
    rerender(<TaskCard task={base} isNew={false} savedOffline href="/tasks/w1" labels={{ ...labels, savedOffline: 'Saved offline' }} now={now} />);
    expect(screen.getByText('Saved offline')).toHaveClass('bg-pill-warning');
  });

  it('marks the task open beside the list as current', () => {
    render(<TaskCard task={base} isNew={false} current href="/tasks/w1" labels={labels} now={now} />);
    expect(screen.getByRole('link')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('article')).toHaveClass('bg-primary-soft');
  });

  it('says Completed once the technician’s part is done', () => {
    render(<TaskCard task={{ ...base, status: 'Awaiting confirmation' }} isNew={false} href="#" labels={labels} now={now} />);
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.queryByText(/Due in/)).not.toBeInTheDocument();
  });

  it('shows waiting states as an amber pill, and the backend status when no label is given', () => {
    render(<TaskCard task={{ ...base, status: 'Awaiting confirmation' }} isNew={false} href="/tasks/w1" labels={labels} now={now} />);
    expect(screen.getByText('Awaiting confirmation')).toHaveClass('bg-pill-warning');
  });
});
