import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface PageHeaderProps {
  title: ReactNode;
  /** Muted line under the title, e.g. "A-1204, Tower A · Tenant". */
  subtitle?: ReactNode;
  /** Page actions on the end side, e.g. "Talk to a person". */
  actions?: ReactNode;
  /** Shell controls (theme, mute) shown on phones only; desktop has them in the top bar. */
  toolbar?: ReactNode;
  className?: string;
}

/**
 * Screen header. Phones (mockup .apphead): sticky bar, 19px title. From 1024px of shell width:
 * plain page title at 28px, no bar.
 */
export function PageHeader({ title, subtitle, actions, toolbar, className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        'sticky top-0 z-topbar flex items-center gap-2.5 border-b border-bar-border bg-bar px-4.5 pb-2.5 pt-3',
        '@desk:static @desk:mb-4 @desk:items-end @desk:border-0 @desk:bg-transparent @desk:px-0 @desk:pb-0 @desk:pt-0',
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        <h1 className="text-apphead @desk:text-display">{title}</h1>
        {subtitle && <p className="mt-0.5 text-caption text-muted @desk:text-body">{subtitle}</p>}
      </div>
      {(actions || toolbar) && (
        <div className="flex flex-none items-center gap-2">
          {actions}
          {toolbar && <div className="flex items-center gap-1.5 @desk:hidden">{toolbar}</div>}
        </div>
      )}
    </header>
  );
}
