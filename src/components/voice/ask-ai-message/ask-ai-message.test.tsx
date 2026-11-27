import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AskAiMessageView, type AskAiMessageLabels } from './ask-ai-message';

const labels: AskAiMessageLabels = {
  sentByVoice: 'Sent by voice',
  completedSteps: (n) => `Completed ${n} steps`,
  play: 'Read this aloud',
  stop: 'Stop reading',
};

describe('AskAiMessageView', () => {
  it('shows my message with my initials and how it was sent', () => {
    render(<AskAiMessageView message={{ id: 'm1', from: 'me', text: 'Open my next ticket', voice: true }} initials="RK" labels={labels} />);
    expect(screen.getByText('Open my next ticket')).toBeInTheDocument();
    expect(screen.getByText('Sent by voice')).toBeInTheDocument();
    expect(screen.getByText('RK')).toBeInTheDocument();
  });

  it('shows the agent name and a steps pill that expands', async () => {
    const onTogglePlay = vi.fn();
    render(
      <AskAiMessageView
        message={{ id: 'a1', from: 'ai', text: 'Opened MNT-2384.', agent: 'Work Order agent', steps: [{ stage: 'check', text: 'Found your next ticket' }, { stage: 'execute', text: 'Opened it' }] }}
        initials="RK"
        labels={labels}
        onTogglePlay={onTogglePlay}
      />,
    );
    expect(screen.getByText('Work Order agent')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Completed 2 steps'));
    expect(screen.getByText('Found your next ticket')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Read this aloud' }));
    expect(onTogglePlay).toHaveBeenCalled();
  });

  it('hides the agent row and steps pill when the backend sent neither', () => {
    render(<AskAiMessageView message={{ id: 'a2', from: 'ai', text: 'Marked on your way.' }} initials="RK" labels={labels} />);
    expect(screen.getByText('Marked on your way.')).toBeInTheDocument();
    expect(screen.queryByText(/agent/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Completed/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Read this aloud' })).not.toBeInTheDocument();
  });

  it('shows each step’s source, and failed steps in danger', async () => {
    const { container } = render(
      <AskAiMessageView
        message={{
          id: 'a3',
          from: 'ai',
          text: 'Couldn’t update the ticket.',
          agent: 'Work order agent',
          steps: [
            { stage: 'check', text: 'Get my tasks', source: 'Work order MNT-2442' },
            { stage: 'execute', text: 'Update task status failed (CONFLICT)', error: true },
          ],
        }}
        initials="RK"
        labels={labels}
      />,
    );
    await userEvent.click(screen.getByText('Completed 2 steps'));
    expect(screen.getByText('Source: Work order MNT-2442')).toBeVisible();
    const failed = container.querySelector('li[data-status="error"]');
    expect(failed).toHaveTextContent('Update task status failed (CONFLICT)');
    expect(screen.getByText('Execute')).toHaveClass('text-danger');
  });
});
