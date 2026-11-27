'use client';

import { useEffect } from 'react';
import { cn } from '@/lib/cn';

export interface ToastProps {
  /** Message to show; null renders nothing (the live region stays mounted). */
  message: string | null;
  /** Called after `duration` ms. */
  onDismiss: () => void;
  duration?: number;
  /** Position override, e.g. lifting it above the phone tab bar. */
  className?: string;
}

/** Short confirmation at the bottom centre (mockup .toast: navy, 14px semibold, floating shadow). Keep it mounted so screen readers hear each message. */
export function Toast({ message, onDismiss, duration = 2600, className }: ToastProps) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDismiss, duration);
    return () => clearTimeout(t);
  }, [message, duration, onDismiss]);

  return (
    <div aria-live="polite" role="status">
      {message && (
        <div
          className={cn(
            'fixed bottom-[calc(20px+env(safe-area-inset-bottom,0px))] left-1/2 z-toast max-w-[calc(100%-32px)] -translate-x-1/2 rounded-inner bg-toast px-4.5 py-2.5 text-center text-ui font-semibold text-toast-ink shadow-float',
            className,
          )}
        >
          {message}
        </div>
      )}
    </div>
  );
}
