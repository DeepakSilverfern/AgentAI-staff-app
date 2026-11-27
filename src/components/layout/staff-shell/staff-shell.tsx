'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Brand } from '../brand-mark';
import { PageHeader, type PageHeaderProps } from '../page-header';

export interface StaffShellBrand {
  /** "Resident Services" */
  name: string;
  /** Mono label under the name, e.g. "Staff portal". */
  portal: string;
  /** The brand links home (My tasks). */
  href?: string;
}

export interface StaffShellProps {
  /** Top bar controls on every screen: sync status, mute, profile. */
  toolbar: ReactNode;
  /** Brand block at the start of the top bar (mockup .tbrand). */
  brand?: StaffShellBrand;
  /** Context pill after the brand, e.g. the building name (mockup .ctx). Shown from 1024px. */
  context?: ReactNode;
  /** Pinned to the bottom, within thumb reach: install hint, sync errors. */
  notices?: ReactNode;
  /** Floating action, e.g. the voice assistant button. */
  fab?: ReactNode;
  children: ReactNode;
  /** viewport: fills the screen (app). parent: fills its container (demo page frames). */
  fill?: 'viewport' | 'parent';
  className?: string;
}

/**
 * Staff portal frame (mockup .shell.noside): no side navigation. A sticky top bar (surface at 88% with blur,
 * bottom border) holds the brand (38px mark, name, mono portal label, end divider) and the shell controls;
 * under 760px only the mark shows. Content is phone first and up to 1480px wide; screens lay out their own columns
 * (task list beside the overview or detail from 1024px, mockup .wportal.staff).
 * The document scrolls (not an inner box), so sticky bars and pull-to-refresh behave like a native app.
 * Breakpoints are container queries on the shell, so the demo page's phone frames show the phone layout.
 */
export function StaffShell({ toolbar, brand, context, notices, fab, children, fill = 'viewport', className }: StaffShellProps) {
  const brandBlock = brand && <Brand name={brand.name} portal={brand.portal} compact />;
  return (
    <div className={cn('@container flex flex-col', fill === 'viewport' ? 'min-h-dvh' : 'paint-page h-full overflow-y-auto', className)}>
      <header className="pt-safe topbar-blur sticky top-0 z-topbar border-b border-topbar-border bg-topbar">
        <div className="mx-auto flex w-full max-w-page items-center gap-2 px-3.5 py-1.5 @tablet:gap-4.5 @tablet:px-7 @tablet:py-2.5">
          {brandBlock && (
            <div className="flex min-w-0 items-center pe-1 @tablet:me-0.5 @tablet:border-e @tablet:border-line @tablet:pe-4.5">
              {brand.href ? (
                <Link href={brand.href} className="flex min-h-touch-lg items-center rounded-control text-ink no-underline">
                  {brandBlock}
                </Link>
              ) : (
                brandBlock
              )}
            </div>
          )}
          {context && (
            <span className="hidden items-center gap-1.5 whitespace-nowrap rounded-full bg-primary-soft px-3 py-1.5 text-small font-semibold text-primary @desk:inline-flex">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 21V5l8-3v19M12 21V8l8 3v10M2 21h20M7 9h2M7 13h2M15 14h2" />
              </svg>
              {context}
            </span>
          )}
          <div className="ms-auto flex min-w-0 items-center gap-2">{toolbar}</div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-page flex-1 flex-col">
        <main id="main" className="min-w-0 flex-1 px-3.5 pb-10 pt-4 @tablet:px-6.5 @tablet:pt-6.5">
          {children}
        </main>
      </div>
      {/* Sticky, not fixed: it stays at the bottom of the screen but also takes its own space after
          the content, so the last button on a page (e.g. "I'm on my way") is never hidden under it. */}
      {(notices || fab) && (
        <div className="sticky inset-x-0 bottom-0 z-tabbar mx-auto w-full max-w-content px-4 pb-[max(20px,env(safe-area-inset-bottom))] @desk:max-w-page @desk:px-6 @desk:pb-6">
          {fab && <div className="mb-3 flex justify-end">{fab}</div>}
          <div className="mx-auto max-w-content">{notices}</div>
        </div>
      )}
    </div>
  );
}

/** Page title block for screens inside StaffShell (mockup .ptitle). The shell controls are in the top bar. */
export function StaffPageHeader(props: PageHeaderProps) {
  return <PageHeader {...props} />;
}
