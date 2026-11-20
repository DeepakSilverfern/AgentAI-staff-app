import { render, screen } from '@testing-library/react';
import { SyncStatus } from './sync-status';

describe('SyncStatus', () => {
  it('says live when connected with nothing waiting', () => {
    render(<SyncStatus online pending={0} connection="connected" />);
    expect(screen.getByRole('status')).toHaveTextContent('Live');
  });

  it('shows "Saved offline" until queued changes are synced, even when online', () => {
    const { rerender } = render(<SyncStatus online={false} pending={2} connection="disconnected" />);
    expect(screen.getByRole('status')).toHaveTextContent('Saved offline (2)');
    rerender(<SyncStatus online pending={1} connection="connected" />);
    expect(screen.getByRole('status')).toHaveTextContent('Saved offline');
  });

  it('says syncing while queued changes are being sent, and not while offline', () => {
    const { rerender } = render(<SyncStatus online pending={3} syncing connection="connected" />);
    expect(screen.getByRole('status')).toHaveTextContent('Syncing… (3)');
    expect(screen.getByRole('status')).toHaveAttribute('data-state', 'syncing');
    rerender(<SyncStatus online={false} pending={3} syncing connection="disconnected" />);
    expect(screen.getByRole('status')).toHaveTextContent('Saved offline (3)');
  });

  it('says offline without a network', () => {
    render(<SyncStatus online={false} pending={0} connection="disconnected" />);
    expect(screen.getByRole('status')).toHaveTextContent('Offline');
  });

  it('says connecting while the live connection is coming up', () => {
    render(<SyncStatus online pending={0} connection="connecting" />);
    expect(screen.getByRole('status')).toHaveTextContent('Connecting…');
  });
});
