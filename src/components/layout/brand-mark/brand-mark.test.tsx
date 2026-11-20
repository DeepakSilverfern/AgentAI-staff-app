import { render, screen } from '@testing-library/react';
import { Brand } from './brand-mark';

describe('Brand', () => {
  it('shows the product name and building', () => {
    render(<Brand name="Resident Services" subtitle="Marina Crest" />);
    expect(screen.getByText('Resident Services')).toBeInTheDocument();
    expect(screen.getByText('Marina Crest')).toBeInTheDocument();
  });
});
