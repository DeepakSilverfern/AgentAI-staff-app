import { render, screen } from '@testing-library/react';
import { OnShiftCard } from './on-shift-card';

const labels = { title: 'On shift', open: (n: number) => `${n} open` };

describe('OnShiftCard', () => {
  it('shows the open count, and shift details when known', () => {
    render(<OnShiftCard openCount={3} details="07:00–16:00 · Tower A" labels={labels} />);
    expect(screen.getByText('On shift')).toBeInTheDocument();
    expect(screen.getByText('07:00–16:00 · Tower A')).toBeInTheDocument();
    expect(screen.getByText('3 open')).toHaveClass('bg-pill-success');
  });

  it('leaves the details line out when the backend has none', () => {
    const { container } = render(<OnShiftCard openCount={0} labels={labels} />);
    expect(screen.getByText('0 open')).toBeInTheDocument();
    expect(container.querySelector('.text-muted')).toBeNull();
  });
});
