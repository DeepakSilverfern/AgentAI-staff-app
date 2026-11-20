import { cn } from '@/lib/cn';

export interface SkeletonProps {
  /** Tailwind width/height classes, e.g. "h-4 w-full". */
  className?: string;
  /** Accessible label for the loading region. Omit for decorative pieces inside a labelled region. */
  label?: string;
}

/** Loading placeholder. Pulses unless the user prefers reduced motion. */
export function Skeleton({ className, label }: SkeletonProps) {
  return (
    <div
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn('animate-seg-pulse motion-safe-only rounded-btn-sm bg-line', className)}
    />
  );
}
