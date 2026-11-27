import { cn } from '@/lib/cn';

/**
 * Product mark (mockup .mark): building outline on the blue gradient tile with a glow. Same drawing as the app icon.
 * md: 40px (login, install hint). sm: 38px (top bar brand, mockup .tbrand .mark).
 */
export function BrandMark({ size = 'md' }: { size?: 'md' | 'sm' }) {
  return (
    <span
      className={cn('paint-mark grid flex-none place-items-center rounded-control shadow-mark', size === 'sm' ? 'h-mark-sm w-mark-sm' : 'h-mark w-mark')}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 21V8l5-3v16M10 21V3l7 4v14M3 21h18" />
        <path d="M19.5 2.5l.6 1.3 1.4.6-1.4.6-.6 1.3-.6-1.3-1.3-.6 1.3-.6z" fill="#fff" />
      </svg>
    </span>
  );
}

export interface BrandProps {
  name: string;
  /** Muted line under the name, e.g. the tagline on the sign-in page. */
  subtitle?: string;
  /** Mono uppercase portal label in primary, e.g. "Staff portal" (mockup .tbrand small). */
  portal?: string;
  /** Below 760px of @container width, show only the mark (mockup .tbrand div on phones). The text stays readable to screen readers. */
  compact?: boolean;
  className?: string;
}

/** Brand block: mark, product name (15.5px / 800) and either a portal label or a subtitle. */
export function Brand({ name, subtitle, portal, compact = false, className }: BrandProps) {
  return (
    <div className={cn('flex min-w-0 items-center gap-2.5', className)}>
      <BrandMark size={portal ? 'sm' : 'md'} />
      <div className={cn('min-w-0', compact && 'sr-only @tablet:not-sr-only')}>
        <b className="block font-display text-card font-extrabold tracking-[-0.02em]">{name}</b>
        {portal && <small className="mt-0.5 block font-mono text-eyebrow font-medium uppercase tracking-[0.06em] text-primary">{portal}</small>}
        {subtitle && <small className="block truncate text-label text-muted">{subtitle}</small>}
      </div>
    </div>
  );
}
