'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { Pill } from '@/components/ui/pill';
import { initials } from '@/components/shared/on-shift-card';

export interface UserMenuProps {
  /** "Ravi Kumar" */
  name: string;
  /** Second line, e.g. the signed-in building. */
  detail?: string | null;
  /** Portal pill in the menu header, e.g. "Staff portal". */
  portal: string;
  /** Profile page link; omitted, the menu shows Log out only. */
  profileHref?: string;
  /** The current page is the profile page (primary ring on the avatar). */
  current?: boolean;
  onLogOut: () => void;
  labels: { account: string; profile: string; logOut: string };
}

function Avatar({ name, small }: { name: string; small?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={
        small
          ? 'paint-avatar grid h-avatar w-avatar flex-none place-items-center rounded-full text-label font-heading text-white'
          : 'paint-avatar grid h-mark-sm w-mark-sm place-items-center rounded-full text-label font-bold text-white'
      }
    >
      {initials(name)}
    </span>
  );
}

const itemClass = 'flex min-h-touch-lg w-full items-center gap-2.5 rounded-btn-sm border-0 bg-transparent px-2.5 text-ui font-semibold';

/**
 * Avatar button with the account menu (mockup .avatar / .umenu): who is signed in, the portal, Profile and Log out.
 * Escape or a tap outside closes it; focus returns to the avatar.
 */
export function UserMenu({ name, detail, portal, profileHref, current = false, onLogOut, labels }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLAnchorElement & HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const logOut = (
    <button
      ref={profileHref ? undefined : first}
      type="button"
      role="menuitem"
      onClick={() => {
        setOpen(false);
        onLogOut();
      }}
      className={`${itemClass} text-danger hover:bg-danger-soft focus-visible:bg-danger-soft`}
    >
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="rtl:-scale-x-100">
        <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
      </svg>
      {labels.logOut}
    </button>
  );

  return (
    <div ref={wrap} className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`${labels.account}: ${name}`}
        title={name}
        onClick={() => setOpen((o) => !o)}
        className="group grid min-h-touch-lg min-w-touch-lg place-items-center rounded-full border-0 bg-transparent p-0"
      >
        <span
          className={
            current
              ? 'rounded-full shadow-[0_0_0_3px_var(--surface),0_0_0_5px_var(--primary)]'
              : 'rounded-full shadow-[0_0_0_3px_var(--surface),0_0_0_4px_var(--line)] transition-shadow duration-150 group-hover:shadow-[0_0_0_3px_var(--surface),0_0_0_5px_var(--primary)] group-aria-expanded:shadow-[0_0_0_3px_var(--surface),0_0_0_5px_var(--primary)] motion-reduce:transition-none'
          }
        >
          <Avatar name={name} />
        </span>
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={labels.account}
          className="fixed end-2.5 top-[60px] z-toast w-[280px] max-w-[calc(100vw-20px)] rounded-card border border-float-border bg-float p-2 text-ink shadow-float @tablet:absolute @tablet:end-0 @tablet:top-[calc(100%+6px)]"
        >
          <div className="mb-1.5 flex gap-3 border-b border-line-2 px-2.5 pb-3.5 pt-2.5">
            <Avatar name={name} small />
            <div className="min-w-0">
              <b className="block truncate text-body font-semibold">{name}</b>
              {detail && <small className="mt-px block truncate text-caption text-muted">{detail}</small>}
              <span className="mt-2 inline-block">
                <Pill tone="info">{portal}</Pill>
              </span>
            </div>
          </div>
          {profileHref && (
            <Link ref={first} href={profileHref} role="menuitem" onClick={() => setOpen(false)} className={`${itemClass} text-ink no-underline hover:bg-primary-soft focus-visible:bg-primary-soft`}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0116 0" />
              </svg>
              {labels.profile}
            </Link>
          )}
          {logOut}
        </div>
      )}
    </div>
  );
}
