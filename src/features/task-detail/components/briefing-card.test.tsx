import { render, screen } from '@testing-library/react';
import { BriefingCard, type BriefingCardProps } from './briefing-card';

const labels = {
  badge: 'Briefing from Work Order agent',
  where: 'Where',
  when: 'When',
  sla: 'SLA',
  access: 'Access',
  resident: 'Resident',
  residentSays: 'Resident says:',
  photoCaption: 'Resident photo. AI read:',
  history: 'History:',
  noHistory: 'No previous jobs at this location.',
  repeat: 'This is a repeat visit.',
  completed: 'Completed',
  preparing: 'The Work Order agent is preparing the briefing…',
};
const props: BriefingCardProps = {
  title: 'Split AC not cooling, water dripping from indoor unit',
  priority: 'P2',
  where: 'A-1204',
  when: 'tomorrow, 9 AM–12 PM',
  dueAt: '2026-11-20T05:00:00Z',
  access: 'Resident home tomorrow, 9 AM–12 PM. Tower A service lift. A golden retriever lives in the apartment.',
  residentName: 'Aisha Rahman',
  residentNotes: 'Water dripping below indoor unit.',
  history: [],
  isRepeat: false,
  labels,
  now: new Date('2026-11-19T05:00:00Z'),
};

describe('BriefingCard', () => {
  it('shows where, when, SLA, access with the pet warning, resident, notes and history', () => {
    render(<BriefingCard {...props} />);
    expect(screen.getByText('Briefing from Work Order agent')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: props.title })).toBeInTheDocument();
    expect(screen.getByText('A-1204')).toBeInTheDocument();
    expect(screen.getByText('tomorrow, 9 AM–12 PM')).toBeInTheDocument();
    expect(screen.getByText('Due in 24 h')).toBeInTheDocument();
    expect(screen.getByText(/golden retriever lives in the apartment/)).toBeInTheDocument();
    expect(screen.getByText('Aisha Rahman')).toBeInTheDocument();
    expect(screen.getByText('Water dripping below indoor unit.')).toBeInTheDocument();
    expect(screen.getByText('No previous jobs at this location.')).toBeInTheDocument();
    expect(screen.getByText('P2')).toHaveClass('bg-pill-warning');
    expect(screen.getByRole('region', { name: 'Briefing from Work Order agent' })).toHaveClass('border-primary-line');
    expect(screen.getByRole('region', { name: 'Briefing from Work Order agent' })).not.toHaveClass('border-card-border');
  });

  it('lists earlier jobs and flags a repeat visit', () => {
    render(<BriefingCard {...props} isRepeat history={[{ reference: 'MNT-2201', title: 'AC not cooling', status: 'Closed' }]} />);
    expect(screen.getByText(/MNT-2201 AC not cooling \(Closed\)/)).toHaveTextContent('History: MNT-2201 AC not cooling (Closed). This is a repeat visit.');
  });

  it('shows the resident photo with the AI read', () => {
    render(<BriefingCard {...props} photo={{ src: 'blob:x', aiRead: 'Split AC indoor unit, water dripping.' }} />);
    expect(screen.getByRole('img', { name: 'Resident photo. AI read:' })).toHaveAttribute('src', 'blob:x');
    expect(screen.getByText(/Split AC indoor unit, water dripping\./)).toBeInTheDocument();
  });

  it('says the agent is still preparing while only the saved task is known', () => {
    render(<BriefingCard {...props} access={null} residentName={null} history={null} isRepeat />);
    expect(screen.getByRole('status')).toHaveTextContent('The Work Order agent is preparing the briefing…');
    expect(screen.getByText('This is a repeat visit.')).toBeInTheDocument();
    expect(screen.queryByText('Access')).not.toBeInTheDocument();
  });

  it('shows Completed instead of the SLA once the job is done', () => {
    render(<BriefingCard {...props} done />);
    expect(screen.getByText('Completed')).toBeInTheDocument();
  });

  it('shows an action beside the priority, e.g. read aloud', () => {
    render(<BriefingCard {...props} action={<button type="button">Read the briefing aloud</button>} />);
    expect(screen.getByRole('button', { name: 'Read the briefing aloud' })).toBeInTheDocument();
  });
});
