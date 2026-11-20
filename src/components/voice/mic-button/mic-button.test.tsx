import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MicButton } from './mic-button';

describe('MicButton', () => {
  it('starts and stops recording', async () => {
    const onClick = vi.fn();
    const { rerender } = render(<MicButton listening={false} onClick={onClick} />);
    await userEvent.click(screen.getByRole('button', { name: 'Speak your message' }));
    expect(onClick).toHaveBeenCalled();
    rerender(<MicButton listening onClick={onClick} />);
    const btn = screen.getByRole('button', { name: 'Stop recording' });
    expect(btn).toHaveAttribute('aria-pressed', 'true');
    expect(btn.className).toContain('bg-danger');
  });

  it('has a larger floating size', () => {
    render(<MicButton listening={false} onClick={() => undefined} size="fab" />);
    expect(screen.getByRole('button').className).toContain('h-fab');
  });
});
