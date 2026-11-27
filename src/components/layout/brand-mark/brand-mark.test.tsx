import { render, screen } from '@testing-library/react';
import { Brand } from './brand-mark';

describe('Brand', () => {
  it('shows the product name and building', () => {
    render(<Brand name="Resident Services" subtitle="Marina Crest" />);
    expect(screen.getByText('Resident Services')).toBeInTheDocument();
    expect(screen.getByText('Marina Crest')).toBeInTheDocument();
  });

  it('shows the portal label in mono uppercase primary, and keeps it for screen readers when compact', () => {
    render(<Brand name="Resident Services" portal="Staff portal" compact />);
    const label = screen.getByText('Staff portal');
    expect(label).toHaveClass('font-mono', 'uppercase', 'text-primary');
    expect(label.parentElement).toHaveClass('sr-only');
  });
});
