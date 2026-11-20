import { render, screen } from '@testing-library/react';
import { PageHeader } from './page-header';

describe('PageHeader', () => {
  it('shows the title, subtitle and actions', () => {
    render(<PageHeader title="Good morning, Aisha" subtitle="A-1204, Tower A · Tenant" actions={<button>Talk to a person</button>} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Good morning, Aisha' })).toBeInTheDocument();
    expect(screen.getByText('A-1204, Tower A · Tenant')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Talk to a person' })).toBeInTheDocument();
  });

  it('hides the shell toolbar from 1024px', () => {
    render(<PageHeader title="Ask AI" toolbar={<button>Mute</button>} />);
    expect(screen.getByRole('button', { name: 'Mute' }).parentElement!.className).toContain('@desk:hidden');
  });
});
