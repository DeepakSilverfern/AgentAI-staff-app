'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { PageHeader, type PageHeaderProps } from '../page-header';

export interface StaffShellProps {
  /** Header controls on every screen: sync status, mute, profile. */
  toolbar: ReactNode;
  /** Pinned to the bottom, within thumb reach: install hint, sync errors. */
  notices?: ReactNode;
  /** Floating action, e.g. the voice assistant button. */
  fab?: ReactNode;
  children: ReactNode;
  /** viewport: fills the screen (app). parent: fills its container (demo page frames). */
  fill?: 'viewport' | 'parent';
  className?: string;
}

const ToolbarContext = createContext<ReactNode>(null);

/**
 * Staff portal frame: one column, phone first (390 px design width, centred up to 760 px). Each
 * screen renders a StaffPageHeader, which carries the shell toolbar. The document scrolls (not an
 * inner box), so sticky headers and pull-to-refresh behave like a native app.
 */
export function StaffShell({ toolbar, notices, fab, children, fill = 'viewport', className }: StaffShellProps) {
  return (
    <ToolbarContext.Provider value={toolbar}>
      <div className={cn('flex flex-col bg-screen', fill === 'viewport' ? 'min-h-dvh' : 'h-full overflow-y-auto', className)}>
        <div className="mx-auto flex w-full max-w-content flex-1 flex-col">
          <main id="main" className="min-w-0 flex-1 pb-7">
            {children}
          </main>
        </div>
        {/* Sticky, not fixed: it stays at the bottom of the screen but also takes its own space after
            the content, so the last button on a page (e.g. "I'm on my way") is never hidden under it. */}
        {(notices || fab) && (
          <div className="sticky inset-x-0 bottom-0 z-tabbar mx-auto w-full max-w-content px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
            {fab && <div className="mb-3 flex justify-end">{fab}</div>}
            {notices}
          </div>
        )}
      </div>
    </ToolbarContext.Provider>
  );
}

/** PageHeader with the shell's toolbar. Use for every screen inside StaffShell. */
export function StaffPageHeader(props: Omit<PageHeaderProps, 'toolbar' | 'actions'>) {
  const toolbar = useContext(ToolbarContext);
  return <PageHeader {...props} actions={toolbar} />;
}
