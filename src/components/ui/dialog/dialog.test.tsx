import { fireEvent, render, screen } from '@testing-library/react';
import { Dialog } from './dialog';

describe('Dialog', () => {
  it('opens with an accessible name and description', () => {
    render(
      <Dialog open onClose={() => {}} title="Pause the visitor agent?" description="Requests go to people instead.">
        body
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Pause the visitor agent?' });
    expect(dialog).toHaveAttribute('open');
    expect(dialog).toHaveAccessibleDescription('Requests go to people instead.');
  });

  it('calls onClose on Escape (cancel) and on backdrop click', () => {
    const onClose = vi.fn();
    render(<Dialog open onClose={onClose} title="T" />);
    const dialog = screen.getByRole('dialog', { hidden: true });
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('closes when open becomes false', () => {
    const { rerender } = render(<Dialog open onClose={() => {}} title="T" />);
    rerender(<Dialog open={false} onClose={() => {}} title="T" />);
    expect(screen.getByRole('dialog', { hidden: true })).not.toHaveAttribute('open');
  });
});
