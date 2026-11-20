import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Sheet } from './sheet';

describe('Sheet', () => {
  it('opens as a labelled modal and closes from its button', async () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Sheet open={false} onClose={onClose} title="Choose a time" description="Tower A service lift">
        <p>Slots</p>
      </Sheet>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <Sheet open onClose={onClose} title="Choose a time" description="Tower A service lift">
        <p>Slots</p>
      </Sheet>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Choose a time' });
    expect(dialog).toHaveAccessibleDescription('Tower A service lift');

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
