import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AskAiFab } from './ask-ai-fab';

const labels = { title: 'Ask AI', hint: 'Type or speak', open: 'Open voice assistant', speak: 'Speak', stop: 'Stop listening' };

describe('AskAiFab', () => {
  it('opens the assistant from the label and listens from the mic', async () => {
    const onOpen = vi.fn();
    const onSpeak = vi.fn();
    render(<AskAiFab listening={false} onOpen={onOpen} onSpeak={onSpeak} labels={labels} />);
    await userEvent.click(screen.getByRole('button', { name: 'Open voice assistant' }));
    expect(onOpen).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Speak' }));
    expect(onSpeak).toHaveBeenCalled();
  });

  it('shows recording in danger with a stop label', () => {
    render(<AskAiFab listening onOpen={() => undefined} onSpeak={() => undefined} labels={labels} />);
    const mic = screen.getByRole('button', { name: 'Stop listening' });
    expect(mic).toHaveAttribute('aria-pressed', 'true');
    expect(mic.className).toContain('bg-danger');
  });
});
