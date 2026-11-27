import { cn } from '@/lib/cn';

export type AiOrbState = 'idle' | 'listening' | 'thinking' | 'speaking';

export interface AiOrbProps {
  /** sm: 34px (sheet header). md: 42px (floating pill, popup header). lg: 92px (empty state). */
  size?: 'sm' | 'md' | 'lg';
  /**
   * Mockup .aorb states: listening turns danger with a pulsing ring, thinking and speaking pulse the primary ring.
   * Default idle (still).
   */
  state?: AiOrbState;
  className?: string;
}

const sizes = { sm: 'h-avatar w-avatar', md: 'h-compose w-compose', lg: 'h-orb-lg w-orb-lg' };
const icon = { sm: 16, md: 19, lg: 40 };

/** The AI orb (design-tokens gradient: radial #8DB4FF -> #2F6BFF -> #1B3FB8) with the spark mark. Decorative. */
export function AiOrb({ size = 'md', state = 'idle', className }: AiOrbProps) {
  return (
    <span
      aria-hidden="true"
      data-state={state}
      className={cn(
        'grid flex-none place-items-center rounded-full text-white shadow-mark',
        state === 'listening' ? 'bg-danger' : 'paint-orb',
        size === 'lg' && 'ring-[6px] ring-primary-soft',
        state === 'listening' && 'animate-ring motion-reduce:animate-none',
        (state === 'thinking' || state === 'speaking') &&
          'animate-ring-slow [--ring-from:color-mix(in_srgb,var(--primary)_45%,transparent)] [--ring-to:transparent] motion-reduce:animate-none',
        sizes[size],
        className,
      )}
    >
      <svg viewBox="0 0 24 24" width={icon[size]} height={icon[size]} fill="currentColor">
        <path d="M11 3l1.9 6.1L19 11l-6.1 1.9L11 19l-1.9-6.1L3 11l6.1-1.9zM19 15l.8 1.9 1.7.8-1.7.8-.8 1.9-.8-1.9-1.7-.8 1.7-.8z" />
      </svg>
    </span>
  );
}
