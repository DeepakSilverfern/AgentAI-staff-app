import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PlayButton } from './play-button';

describe('PlayButton', () => {
  it('toggles between play and stop', async () => {
    const onToggle = vi.fn();
    const { rerender } = render(<PlayButton playing={false} onToggle={onToggle} />);
    const btn = screen.getByRole('button', { name: 'Read this aloud' });
    expect(btn).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(btn);
    expect(onToggle).toHaveBeenCalledTimes(1);
    rerender(<PlayButton playing onToggle={onToggle} />);
    expect(screen.getByRole('button', { name: 'Stop reading' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('has a small inverse style for my bubble', () => {
    render(<PlayButton playing={false} onToggle={vi.fn()} inverse />);
    expect(screen.getByRole('button').className).toContain('w-play-inv');
  });
});
