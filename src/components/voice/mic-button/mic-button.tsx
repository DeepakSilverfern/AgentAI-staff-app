import { cn } from '@/lib/cn';

export interface MicButtonProps {
  /** Recording: danger colour with a pulsing ring. */
  listening: boolean;
  onClick: () => void;
  disabled?: boolean;
  /** md: in the voice sheet (48px). fab: the floating voice button on every screen (58px, raised). */
  size?: 'md' | 'fab';
  labels?: { start: string; stop: string };
  className?: string;
}

const defaultLabels = { start: 'Speak your message', stop: 'Stop recording' };

export function MicIcon({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0014 0M12 18v3" />
    </svg>
  );
}

/**
 * Composer mic (mockup .composer .mic): sunk round button. Floating voice button (size fab, mockup .vfab): 58px
 * gradient. Recording = danger with a pulsing ring.
 */
export function MicButton({ listening, onClick, disabled, size = 'md', labels = defaultLabels, className }: MicButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={listening}
      aria-label={listening ? labels.stop : labels.start}
      className={cn(
        'grid flex-none place-items-center rounded-full border transition-colors',
        size === 'fab' ? 'h-fab w-fab shadow-fab' : 'h-touch-lg w-touch-lg',
        'disabled:cursor-not-allowed disabled:opacity-45',
        listening
          ? 'border-danger bg-danger text-white animate-ring motion-reduce:animate-none'
          : size === 'fab'
            ? // Mockup .vfab: round gradient button, white icon.
              'paint-fab border-transparent text-white hover:brightness-110'
            : 'border-btn-border bg-sunk text-ink hover:border-btn-hover',
        className,
      )}
    >
      <MicIcon size={size === 'fab' ? 24 : 20} />
    </button>
  );
}
