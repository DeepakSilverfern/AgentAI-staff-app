import { render, screen } from '@testing-library/react';
import { Banner } from './banner';

describe('Banner', () => {
  it('danger banners are announced as alerts', () => {
    render(<Banner>Emergency MNT-2401: water leak</Banner>);
    expect(screen.getByRole('alert')).toHaveTextContent('Emergency MNT-2401');
  });

  it('agent banners render an action', () => {
    render(
      <Banner tone="agent" action={<button>Reassign</button>}>
        Missed visit
      </Banner>,
    );
    expect(screen.getByRole('status')).toHaveClass('bg-agent-soft');
    expect(screen.getByRole('button', { name: 'Reassign' })).toBeInTheDocument();
  });
});
