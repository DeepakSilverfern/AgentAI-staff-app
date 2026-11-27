import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface BannerProps {
  /** danger: emergencies. agent: something an agent flagged (missed visit). */
  tone?: 'danger' | 'agent';
  children: ReactNode;
  action?: ReactNode;
}

/** Mockup .banner: coral strip with a round "!" marker; the agent tone uses the primary tint without it. */
export function Banner({ tone = 'danger', children, action }: BannerProps) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn(
        'mb-4 flex flex-wrap items-center gap-3 rounded-card border px-4.5 py-3 font-semibold',
        tone === 'danger' ? 'border-banner-border bg-banner text-danger' : 'border-primary-line bg-agent-soft text-agent-ink',
      )}
    >
      {tone === 'danger' && (
        <span aria-hidden="true" className="grid h-6 w-6 flex-none place-items-center rounded-full bg-current text-small font-extrabold">
          <span className="text-surface">!</span>
        </span>
      )}
      <div className="min-w-0 flex-1">{children}</div>
      {action && <div className="ms-auto">{action}</div>}
    </div>
  );
}
