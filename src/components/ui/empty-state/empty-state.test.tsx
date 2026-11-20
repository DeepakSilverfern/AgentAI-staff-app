import { render, screen } from '@testing-library/react';
import { EmptyState } from './empty-state';

it('renders the message', () => {
  render(<EmptyState>Nothing waiting.</EmptyState>);
  expect(screen.getByText('Nothing waiting.')).toHaveClass('border-dashed');
});
