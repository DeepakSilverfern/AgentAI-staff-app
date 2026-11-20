import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InstallHint } from './install-hint';

const labels = { title: 'Add Residents to your home screen', body: 'Open it like an app.', install: 'Install', dismiss: 'Not now' };

describe('InstallHint', () => {
  it('offers Install where the browser can prompt', async () => {
    const onInstall = vi.fn();
    const onDismiss = vi.fn();
    render(<InstallHint platform="prompt" onInstall={onInstall} onDismiss={onDismiss} labels={labels} />);
    expect(screen.getByRole('complementary', { name: labels.title })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Install' }));
    expect(onInstall).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(onDismiss).toHaveBeenCalled();
  });

  it('shows instructions only on iOS', () => {
    render(<InstallHint platform="ios" onDismiss={vi.fn()} labels={{ ...labels, body: 'Tap Share, then Add to Home Screen.' }} />);
    expect(screen.queryByRole('button', { name: 'Install' })).not.toBeInTheDocument();
    expect(screen.getByText(/Tap Share/)).toBeInTheDocument();
  });
});
