import type { ReactNode } from 'react';

/** Dashed box for "Nothing waiting." style messages. */
export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="rounded-card border-[1.5px] border-dashed border-line p-5.5 text-center text-muted">{children}</div>;
}
