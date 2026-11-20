import { render, screen } from '@testing-library/react';
import { Skeleton } from './skeleton';

describe('Skeleton', () => {
  it('is announced when labelled', () => {
    render(<Skeleton label="Loading approvals" className="h-4" />);
    expect(screen.getByRole('status', { name: 'Loading approvals' })).toBeInTheDocument();
  });
  it('is hidden from assistive tech when decorative', () => {
    const { container } = render(<Skeleton />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });
});
