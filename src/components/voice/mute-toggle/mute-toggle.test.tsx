import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MuteToggle } from './mute-toggle';

describe('MuteToggle', () => {
  it('is a pressed toggle that shows danger colours when muted', async () => {
    const onToggle = vi.fn();
    const { rerender } = render(<MuteToggle muted={false} onToggle={onToggle} />);
    await userEvent.click(screen.getByRole('button', { name: 'Mute voice replies' }));
    expect(onToggle).toHaveBeenCalled();
    rerender(<MuteToggle muted onToggle={onToggle} />);
    const btn = screen.getByRole('button', { name: 'Unmute voice replies' });
    expect(btn).toHaveAttribute('aria-pressed', 'true');
    expect(btn.className).toContain('aria-pressed:text-danger');
  });
});
