import { render, screen } from '@testing-library/react';
import { PageHeader } from './page-header';

describe('PageHeader', () => {
  it('shows the title, subtitle and actions', () => {
    render(<PageHeader title="Good morning, Aisha" subtitle="A-1204, Tower A · Tenant" actions={<button>Talk to a person</button>} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Good morning, Aisha' })).toBeInTheDocument();
    expect(screen.getByText('A-1204, Tower A · Tenant')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Talk to a person' })).toBeInTheDocument();
  });

  it('shows a mono eyebrow above the title, and the 26px title from tablet width', () => {
    render(<PageHeader title="AC not cooling" eyebrow="MNT-2384 · HVAC" />);
    expect(screen.getByText('MNT-2384 · HVAC')).toHaveClass('font-mono');
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('@tablet:text-display');
  });
});
