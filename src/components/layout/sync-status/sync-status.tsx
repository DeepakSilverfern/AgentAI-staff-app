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
        // Mockup .pill: 12px / 650, fully rounded. Saved offline / syncing are waiting states (amber).
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-label font-semibold',
        state === 'live' && 'border-transparent bg-pill-success text-pill-success-ink',
        (state === 'saved' || state === 'syncing') && 'border-transparent bg-pill-warning text-pill-warning-ink',
        state === 'offline' && 'border-transparent bg-pill-danger text-pill-danger-ink',
        state === 'connecting' && 'border-line bg-sunk text-ink-2',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'h-1.5 w-1.5 flex-none rounded-full bg-current',
          // Live dot with a soft halo, as the mockup's .live-dot; pulses while syncing.
          state === 'live' && 'shadow-[0_0_0_3px_var(--success-soft)]',
          state === 'syncing' && 'motion-safe:animate-pulse',
        )}
      />
      {text}
    </span>
  );
}
