'use client';

import { useRef, useState, type ReactNode, type TouchEvent } from 'react';
import { cn } from '@/lib/cn';

export interface PullToRefreshProps {
  /** Called when the list is pulled past the threshold; the spinner shows until it settles. */
  onRefresh: () => Promise<unknown>;
  labels: { pull: string; release: string; refreshing: string };
  /** Distance in px the content must move before releasing refreshes. */
  threshold?: number;
  children: ReactNode;
  className?: string;
}

const MAX_PULL = 96;

function atTop(): boolean {
  return (document.scrollingElement?.scrollTop ?? window.scrollY) <= 0;
}

/**
 * Pull down from the top of the page to refresh, as in native apps. Works with one thumb; the page
 * turns off the browser's own pull-to-refresh (overscroll-behavior in globals.css) so only this runs.
 */
export function PullToRefresh({ onRefresh, labels, threshold = 64, children, className }: PullToRefreshProps) {
  const start = useRef<number | null>(null);
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [dragging, setDragging] = useState(false);

  function onTouchStart(e: TouchEvent) {
    start.current = !refreshing && atTop() ? (e.touches[0]?.clientY ?? null) : null;
    setDragging(start.current !== null);
  }

  function onTouchMove(e: TouchEvent) {
    if (start.current === null) return;
    const dy = (e.touches[0]?.clientY ?? start.current) - start.current;
    // Resistance: the content moves half as far as the finger.
    setPull(dy > 0 ? Math.min(dy / 2, MAX_PULL) : 0);
  }

  async function onTouchEnd() {
    const reached = start.current !== null && pull >= threshold;
    start.current = null;
    setDragging(false);
    if (!reached) {
      setPull(0);
      return;
    }
    setRefreshing(true);
    setPull(threshold);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
      setPull(0);
    }
  }

  const label = refreshing ? labels.refreshing : pull >= threshold ? labels.release : labels.pull;
  const visible = refreshing || pull > 0;

  return (
    <div className={cn('relative', className)} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={onTouchEnd}>
      <div
        aria-live="polite"
        className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center gap-2 overflow-hidden text-small font-semibold text-muted"
        style={{ height: pull }}
      >
        {visible && (
          <>
            <span
              aria-hidden
              className={cn('h-badge w-badge rounded-full border-2 border-line border-t-primary', refreshing && 'motion-safe:animate-spin')}
              style={refreshing ? undefined : { transform: `rotate(${(pull / threshold) * 270}deg)` }}
            />
            <span>{label}</span>
          </>
        )}
      </div>
      <div className={cn(!dragging && 'transition-transform')} style={{ transform: pull ? `translateY(${pull}px)` : undefined }}>
        {children}
      </div>
    </div>
  );
}
