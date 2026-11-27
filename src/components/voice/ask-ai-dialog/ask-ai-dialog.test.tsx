import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import type { AskAiMessage } from '../ask-ai-message';
import { AskAiDialog, type AskAiDialogLabels } from './ask-ai-dialog';

const labels: AskAiDialogLabels = {
  title: 'Ask AI',
  statusIdle: 'Online · type or speak',
  statusListening: 'Listening…',
  statusThinking: 'Thinking…',
  statusSpeaking: 'Speaking…',
  context: 'Your tickets, briefings and job updates',
  greeting: 'How can I help, Ravi?',
  intro: 'Speak or type.',
  introTypeOnly: 'Type your request.',
  listening: 'Listening… pause when you’re done',
  thinking: 'Working on it…',
  close: 'Close',
  micStart: 'Speak',
  micStop: 'Stop listening',
  typePlaceholder: 'Type your request. AI will handle the rest',
  send: 'Send',
  trySaying: 'Try',
  mute: 'Mute voice replies',
  unmute: 'Unmute voice replies',
  play: 'Read this aloud',
  stop: 'Stop reading',
  sentByVoice: 'Sent by voice',
  completedSteps: (n) => `Completed ${n} steps`,
  yes: 'Yes',
  no: 'No',
  idChecked: 'ID checked',
  cancel: 'Cancel',
  sayYesNo: 'or say “yes” or “no”',
  sayIdChecked: 'or say “ID checked”',
};

const thread: AskAiMessage[] = [
  { id: 'm1', from: 'me', text: 'Open my next ticket', voice: true },
  { id: 'a1', from: 'ai', text: 'Opened MNT-2384.', agent: 'Work Order agent', steps: [{ stage: 'execute', text: 'Opened MNT-2384' }] },
];

function setup(props: Partial<ComponentProps<typeof AskAiDialog>> = {}) {
  const handlers = { onClose: vi.fn(), onMic: vi.fn(), onCommand: vi.fn(), onToggleMute: vi.fn(), onTogglePlay: vi.fn() };
  render(<AskAiDialog open state="idle" messages={[]} initials="RK" muted={false} suggestions={['Open my next task', 'Read the briefing']} labels={labels} {...handlers} {...props} />);
  return handlers;
}

describe('AskAiDialog', () => {
  it('opens as a modal with the orb, title, status and context; Escape closes it', () => {
    const { onClose } = setup();
    const dialog = screen.getByRole('dialog', { name: 'Ask AI' });
    expect(dialog).toHaveAttribute('open');
    expect(screen.getByText('Online · type or speak')).toBeInTheDocument();
    expect(screen.getByText('Your tickets, briefings and job updates')).toBeInTheDocument();
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(onClose).toHaveBeenCalled();
  });

  it('greets with suggestion cards when empty and runs one', async () => {
    const { onCommand } = setup();
    expect(screen.getByText('How can I help, Ravi?')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Read the briefing' }));
    expect(onCommand).toHaveBeenCalledWith('Read the briefing');
  });

  it('sends a typed request; Speak starts the mic', async () => {
    const { onCommand, onMic } = setup();
    await userEvent.type(screen.getByLabelText('Type your request. AI will handle the rest'), 'Mark complete');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onCommand).toHaveBeenCalledWith('Mark complete');
    await userEvent.click(screen.getByRole('button', { name: 'Speak' }));
    expect(onMic).toHaveBeenCalled();
  });

  it('shows the conversation: my message, the agent reply with its steps, and Try chips', async () => {
    const { onTogglePlay } = setup({ messages: thread });
    expect(screen.getByRole('log')).toHaveTextContent('Open my next ticket');
    expect(screen.getByText('Work Order agent')).toBeInTheDocument();
    expect(screen.getByText('Completed 1 steps')).toBeInTheDocument();
    expect(screen.getByText('Try')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Read this aloud' }));
    expect(onTogglePlay).toHaveBeenCalledWith('a1');
  });

  it('while listening: status, pending line and Stop', () => {
    setup({ state: 'listening', messages: thread });
    expect(screen.getByText('Listening…')).toBeInTheDocument();
    expect(screen.getByText('Listening… pause when you’re done')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Stop listening' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('asks for a yes or no when the command needs confirmation', async () => {
    const { onCommand } = setup({ messages: [...thread, { id: 'a2', from: 'ai', text: 'Approve the exception?', confirm: 'approval' }] });
    expect(screen.getByText('or say “yes” or “no”')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Yes' }));
    expect(onCommand).toHaveBeenCalledWith('yes');
  });

  it('shows an error and toggles mute', async () => {
    const { onToggleMute } = setup({ messages: thread, error: 'Voice commands aren’t available for your role here.' });
    expect(screen.getByRole('alert')).toHaveTextContent('aren’t available');
    await userEvent.click(screen.getByRole('button', { name: 'Mute voice replies' }));
    expect(onToggleMute).toHaveBeenCalled();
  });

  it('offers typing only when the browser can’t record', () => {
    setup({ canSpeak: false });
    expect(screen.queryByRole('button', { name: 'Speak' })).not.toBeInTheDocument();
    expect(screen.getByText('Type your request.')).toBeInTheDocument();
  });
});
