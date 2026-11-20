import { cn } from '@/lib/cn';

export interface PlayButtonProps {
  /** This message is being read aloud: shows stop. */
  playing: boolean;
  onToggle: () => void;
  /** Inside my (primary) bubble: 24px translucent white, as in the mockup .mplay.inv. */
  inverse?: boolean;
  disabled?: boolean;
  /** Accessible names; default English. */
  labels?: { play: string; stop: string };
  className?: string;
}

const defaultLabels = { play: 'Read this aloud', stop: 'Stop reading' };

/** Round play / stop button that reads a message aloud (design-tokens: every message has one). */
export function PlayButton({ playing, onToggle, inverse, disabled, labels = defaultLabels, className }: PlayButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-label={playing ? labels.stop : labels.play}
      aria-pressed={playing}
      className={cn(
        'relative inline-grid shrink-0 place-items-center rounded-full border p-0 transition-colors',
        // Keep the visual size from the mockup but give fingers a 44px target.
        'before:absolute before:-inset-2 before:content-[""]',
        'disabled:cursor-not-allowed disabled:opacity-45',
        inverse
          ? cn('h-play-inv w-play-inv border-transparent', playing ? 'bg-white text-primary' : 'bg-inv-play text-current hover:bg-inv-play-hover')
          : cn(
              'h-play w-play',
              playing
                ? 'border-primary bg-primary text-on-primary animate-ring-slow motion-reduce:animate-none'
                : 'border-line bg-surface text-muted hover:border-primary hover:text-primary',
            ),
        className,
      )}
    >
      {playing ? (
        <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true">
          <rect x="6" y="6" width="12" height="12" rx="2" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true" className="rtl:-scale-x-100">
          <path d="M8 5v14l11-7z" />
        </svg>
      )}
    </button>
  );
}
