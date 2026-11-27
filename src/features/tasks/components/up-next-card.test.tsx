import { render, screen } from '@testing-library/react';
import type { StaffTask } from '@/lib/api/types';
import { HowItWorksCard } from './how-it-works-card';
import { UpNextCard } from './up-next-card';

const task = { id: 'w1', title: 'Thermostat not responding', category: 'HVAC', unitCode: 'A-0907', location: null, visitWindow: 'Today after 6 PM' } as StaffTask;
const labels = { upNext: 'Up next', open: 'Open task', aiBriefing: 'AI briefing' };

describe('UpNextCard', () => {
  it('shows the next task, links to it and shows the AI briefing when loaded', () => {
    const { rerender } = render(<UpNextCard task={task} href="/tasks/w1" labels={labels} />);
    expect(screen.getByRole('heading', { name: 'Thermostat not responding' })).toBeInTheDocument();
    expect(screen.getByText('A-0907 · Today after 6 PM')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open task' })).toHaveAttribute('href', '/tasks/w1');
    expect(screen.queryByText('AI briefing')).not.toBeInTheDocument();
    rerender(<UpNextCard task={task} href="/tasks/w1" briefing="Door code with the concierge." labels={labels} />);
    expect(screen.getByText('Door code with the concierge.')).toBeInTheDocument();
  });
});

describe('HowItWorksCard', () => {
  it('lists the numbered steps', () => {
    render(<HowItWorksCard title="How a task works" steps={[{ title: 'Open the task', body: 'Read it.' }, { title: 'Update as you go', body: 'Tap.' }]} />);
    expect(screen.getByRole('heading', { name: 'How a task works' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });
});
