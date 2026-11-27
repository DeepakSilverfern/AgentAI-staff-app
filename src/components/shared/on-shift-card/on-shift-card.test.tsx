import { render, screen } from '@testing-library/react';
import { initials, OnShiftCard } from './on-shift-card';

describe('OnShiftCard', () => {
  it('shows the technician, role and building, and the green On shift pill', () => {
    render(<OnShiftCard name="Ravi Kumar" details="Technician · Tower A" onShift labels={{ title: 'On shift', offShift: 'Off shift' }} />);
    expect(screen.getByText('Ravi Kumar')).toBeInTheDocument();
    expect(screen.getByText('Technician · Tower A')).toBeInTheDocument();
    expect(screen.getByText('On shift')).toHaveClass('bg-pill-success');
    expect(screen.getByText('RK')).toBeInTheDocument();
  });

  it('shows Off shift as a plain pill when the backend says the shift is over', () => {
    render(<OnShiftCard name="Ravi Kumar" onShift={false} labels={{ title: 'On shift', offShift: 'Off shift' }} />);
    expect(screen.getByText('Off shift')).toHaveClass('bg-sunk');
    expect(screen.queryByText('On shift')).not.toBeInTheDocument();
  });

  it('leaves the details line and the shift pill out when the backend has neither', () => {
    const { container } = render(<OnShiftCard name="Ravi" onShift={null} labels={{ title: 'On shift', offShift: 'Off shift' }} />);
    expect(container.querySelector('small')).toBeNull();
    expect(screen.queryByText(/shift/)).not.toBeInTheDocument();
    expect(initials('Ravi')).toBe('R');
  });
});
