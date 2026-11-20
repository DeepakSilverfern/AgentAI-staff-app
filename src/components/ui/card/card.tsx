import Link from 'next/link';
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** card: 14px radius / 14px padding. panel: 16px radius / 16px padding (dashboard sections). */
  variant?: 'card' | 'panel';
  title?: ReactNode;
  /** Muted lines under the title, e.g. a policy's source and update date. */
  subtitle?: ReactNode;
  /** Rendered on the right of the title row. */
  actions?: ReactNode;
  /** Paused / inactive look: sunk background, dashed border. */
  inactive?: boolean;
  /** Agent-prepared content: agent-coloured border. */
  highlight?: 'agent';
  as?: 'section' | 'div' | 'article';
  /** Makes the whole card open this page; the title is the link (one tab stop, read once). */
  href?: string;
}

/** Two-up panel grid: columns at least 380px wide (or full width on phones), 16px gap. */
export function CardGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] gap-4', className)}>{children}</div>;
}

export function Card({
  variant = 'card',
  title,
  subtitle,
  actions,
  inactive,
  highlight,
  as: Tag = 'section',
  href,
  className,
  children,
  ...rest
}: CardProps) {
  const isPanel = variant === 'panel';
  return (
    <Tag
      className={cn(
        'border text-ink',
        inactive ? 'border-dashed border-line bg-sunk' : 'paint-card shadow-card',
        // One border colour only: cn() doesn't merge classes, so two would be settled by stylesheet order.
        highlight === 'agent' ? 'border-agent' : !inactive && 'border-card-border',
        isPanel ? 'rounded-panel p-4' : 'rounded-card p-3.5',
        href && 'relative transition-colors hover:border-btn-hover',
        className,
      )}
      {...rest}
    >
      {(title || actions) && (
        <div className={cn('flex items-center justify-between gap-2', isPanel ? 'mb-2.5' : 'mb-1.5')}>
          {title && (
            <h4 className={cn('flex items-center gap-2', isPanel ? 'text-panel' : 'text-card')}>
              {href ? (
                <Link href={href} className="text-inherit no-underline after:absolute after:inset-0 after:rounded-[inherit] after:content-['']">
                  {title}
                </Link>
              ) : (
                title
              )}
            </h4>
          )}
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      {subtitle && <div className="-mt-1.5 mb-2 text-small text-muted">{subtitle}</div>}
      {children}
    </Tag>
  );
}
