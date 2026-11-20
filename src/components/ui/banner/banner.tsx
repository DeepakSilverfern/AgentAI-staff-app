import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface BannerProps {
  /** danger: emergencies. agent: something an agent flagged (missed visit). */
  tone?: 'danger' | 'agent';
  children: ReactNode;
  action?: ReactNode;
}

export function Banner({ tone = 'danger', children, action }: BannerProps) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn(
        'mb-4 flex flex-wrap items-center gap-3 rounded-card border px-4 py-3 font-semibold',
        tone === 'danger' ? 'border-banner-border bg-banner text-danger' : 'border-transparent bg-agent-soft text-agent-ink',
      )}
    >
      <div className="min-w-0 flex-1">{children}</div>
      {action && <div className="ms-auto">{action}</div>}
    </div>
  );
}
