import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface PageHeaderProps {
  title: ReactNode;
  /** Muted line under the title, e.g. "A-1204, Tower A · Tenant". */
  subtitle?: ReactNode;
  /** Small mono line above the title, e.g. "MNT-2384 · HVAC" (mockup .task-h .tid). */
  eyebrow?: ReactNode;
  /** Page actions on the end side, e.g. a status pill or "Talk to a person". */
  actions?: ReactNode;
  className?: string;
}

/**
 * Page title block (mockup .ptitle): 26px / 800 title (22px on phones), muted subtitle, actions on the end side.
 * Shell controls live in the shell's top bar, not here. Sizes follow the shell width (@container), so the
 * demo page's phone frames show the phone layout.
 */
export function PageHeader({ title, subtitle, eyebrow, actions, className }: PageHeaderProps) {
  return (
    <div className={cn('mb-4.5 flex flex-wrap items-end justify-between gap-3.5', className)}>
      <div className="min-w-0 flex-1">
        {eyebrow && <span className="mb-2 block font-mono text-count font-semibold tracking-[0.04em] text-muted">{eyebrow}</span>}
        <h1 className="text-heading font-extrabold tracking-[-0.028em] @tablet:text-display">{title}</h1>
        {subtitle && <p className="mt-1 text-ui text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-none flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
