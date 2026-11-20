import { cn } from '@/lib/cn';

export interface SyncStatusProps {
  online: boolean;
  /** Writes saved on this device and not yet accepted by the backend. */
  pending: number;
  /** Queued writes are being sent right now. */
  syncing?: boolean;
  /** Live updates socket. */
  connection: 'connecting' | 'connected' | 'disconnected';
  labels?: { live: string; connecting: string; offline: string; savedOffline: string; syncing: string };
  className?: string;
}

const defaultLabels = { live: 'Live', connecting: 'Connecting…', offline: 'Offline', savedOffline: 'Saved offline', syncing: 'Syncing…' };

/**
 * Header status: whether the list is live, offline, or holding changes that haven't reached the
 * server yet ("Saved offline" until synced, CLAUDE.md), and "Syncing…" while they are being sent.
 */
export function SyncStatus({ online, pending, syncing = false, connection, labels = defaultLabels, className }: SyncStatusProps) {
  const state = pending > 0 ? (online && syncing ? 'syncing' : 'saved') : !online ? 'offline' : connection === 'connected' ? 'live' : 'connecting';
  const text =
    state === 'syncing'
      ? `${labels.syncing}${pending > 1 ? ` (${pending})` : ''}`
      : state === 'saved'
      ? `${labels.savedOffline}${pending > 1 ? ` (${pending})` : ''}`
      : state === 'offline'
        ? labels.offline
        : state === 'live'
          ? labels.live
          : labels.connecting;
  return (
    <span
      role="status"
      data-state={state}
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-label font-semibold',
        state === 'live' && 'bg-pill-success text-pill-success-ink',
        (state === 'saved' || state === 'syncing') && 'bg-pill-agent text-pill-agent-ink',
        state === 'offline' && 'bg-pill-danger text-pill-danger-ink',
        state === 'connecting' && 'bg-sunk text-muted',
        className,
      )}
    >
      <span aria-hidden className={cn('h-1.5 w-1.5 rounded-full bg-current', state === 'syncing' && 'motion-safe:animate-pulse')} />
      {text}
    </span>
  );
}
