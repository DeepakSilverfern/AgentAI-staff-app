import { act, render, screen } from '@testing-library/react';
import { SlaText } from './sla-text';

const now = new Date('2026-11-19T08:00:00Z');

describe('SlaText', () => {
  it('shows time left in muted text', () => {
    render(<SlaText dueAt="2026-11-19T11:00:00Z" now={now} />);
    const el = screen.getByText('Due in 3 h');
    expect(el).toHaveClass('text-muted');
    expect(el).toHaveAttribute('datetime', '2026-11-19T11:00:00Z');
  });

  it('shows overdue jobs in coral', () => {
    render(<SlaText dueAt="2026-11-19T06:00:00Z" now={now} />);
    expect(screen.getByText('Overdue by 2 h')).toHaveClass('text-danger');
  });

  it('shows the done label instead of a countdown', () => {
    render(<SlaText dueAt="2026-11-19T06:00:00Z" doneLabel="Completed" now={now} />);
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.queryByText(/Overdue/)).not.toBeInTheDocument();
  });

  it('renders nothing without a due time', () => {
    const { container } = render(<SlaText dueAt={null} now={now} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('keeps counting while the screen stays open', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-19T08:00:00Z'));
    render(<SlaText dueAt="2026-11-19T08:30:00Z" />);
    expect(screen.getByText('Due in 30 min')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(31 * 60_000));
    expect(screen.getByText('Overdue by 1 min')).toHaveClass('text-danger');
    vi.useRealTimers();
  });
});
