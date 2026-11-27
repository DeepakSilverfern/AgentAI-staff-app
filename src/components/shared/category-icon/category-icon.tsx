import { cn } from '@/lib/cn';

/** Icon per work order category (mockup CATIC): HVAC snowflake, plumbing drop, electrical bolt, housekeeping home, else a wrench. */
function paths(category: string) {
  const c = category.toLowerCase();
  if (c.includes('hvac') || c.includes('ac')) return <path d="M12 2v20M4.9 6.5l14.2 11M4.9 17.5l14.2-11M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5" />;
  if (c.includes('plumb') || c.includes('water')) return <path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z" />;
  if (c.includes('elec')) return <path d="M13 2L4 14h7l-1 8 9-12h-7z" />;
  if (c.includes('house') || c.includes('clean')) return <path d="M3 11l9-7 9 7M5 10v10h14V10" />;
  return <path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z" />;
}

export interface CategoryIconProps {
  category: string;
  /** md: 38px tile (list items, mockup .si-ic). lg: 52px primary-soft tile (Up next, mockup .si-ic.lg). */
  size?: 'md' | 'lg';
  className?: string;
}

/** Category tile: icon in primary on a sunk (md) or primary-soft (lg) rounded square. Decorative. */
export function CategoryIcon({ category, size = 'md', className }: CategoryIconProps) {
  const lg = size === 'lg';
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid flex-none place-items-center border text-primary',
        lg ? 'h-tile-lg w-tile-lg rounded-card border-transparent bg-primary-soft' : 'h-mark-sm w-mark-sm rounded-control border-line-2 bg-sunk',
        className,
      )}
    >
      <svg viewBox="0 0 24 24" width={lg ? 24 : 18} height={lg ? 24 : 18} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {paths(category)}
      </svg>
    </span>
  );
}
