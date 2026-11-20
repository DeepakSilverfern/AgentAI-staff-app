import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VoiceAssistantSheet } from './voice-assistant-sheet';

describe('VoiceAssistantSheet', () => {
  it('invites the technician to speak when idle', async () => {
    const onMic = vi.fn();
    render(<VoiceAssistantSheet open onClose={() => undefined} state="idle" onMic={onMic} />);
    expect(screen.getByText(/Tap the microphone and speak/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Speak' }));
    expect(onMic).toHaveBeenCalled();
  });

  it('shows what was heard while listening, and the reply after', () => {
    const { rerender } = render(<VoiceAssistantSheet open onClose={() => undefined} state="listening" heard="open my next task" onMic={() => undefined} />);
    expect(screen.getByText('Listening… pause when you’re done')).toBeInTheDocument();
    expect(screen.getByText('“open my next task”')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Stop listening' })).toBeInTheDocument();
    rerender(<VoiceAssistantSheet open onClose={() => undefined} state="idle" heard="open my next task" reply="Opened MNT-2384." onMic={() => undefined} />);
    expect(screen.getByText('Opened MNT-2384.')).toBeInTheDocument();
  });

  it('disables the mic while working', () => {
    render(<VoiceAssistantSheet open onClose={() => undefined} state="thinking" onMic={() => undefined} />);
    expect(screen.getByText('Working on it…')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Speak' })).toBeDisabled();
  });

  it('runs a typed command or a suggestion', async () => {
    const onCommand = vi.fn();
    render(<VoiceAssistantSheet open onClose={() => undefined} state="idle" onMic={() => undefined} onCommand={onCommand} suggestions={['Open my next task']} />);
    await userEvent.type(screen.getByRole('textbox', { name: 'Type a command' }), 'Mark complete');
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onCommand).toHaveBeenLastCalledWith('Mark complete');
    await userEvent.click(screen.getByRole('button', { name: 'Open my next task' }));
    expect(onCommand).toHaveBeenLastCalledWith('Open my next task');
  });

  it('plays the reply and toggles mute', async () => {
    const onToggleReply = vi.fn();
    const onToggleMute = vi.fn();
    const { rerender } = render(
      <VoiceAssistantSheet open onClose={() => undefined} state="idle" reply="Opened MNT-2384." onMic={() => undefined} onToggleReply={onToggleReply} onToggleMute={onToggleMute} />,
    );
    expect(screen.getByText('Replies are read aloud')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Read this aloud' }));
    expect(onToggleReply).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Mute voice replies' }));
    expect(onToggleMute).toHaveBeenCalled();
    rerender(<VoiceAssistantSheet open onClose={() => undefined} state="idle" reply="Opened MNT-2384." onMic={() => undefined} muted replyPlaying onToggleReply={onToggleReply} onToggleMute={onToggleMute} />);
    expect(screen.getByText('Voice replies are muted')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Stop reading' })).toBeInTheDocument();
  });

  it('offers typing only when the browser can’t record', () => {
    render(<VoiceAssistantSheet open onClose={() => undefined} state="idle" onMic={() => undefined} canSpeak={false} onCommand={() => undefined} />);
    expect(screen.queryByRole('button', { name: 'Speak' })).not.toBeInTheDocument();
    expect(screen.getByText(/Type a command below/)).toBeInTheDocument();
  });
});
