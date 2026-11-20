'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface SheetProps {
  open: boolean;
  /** Called on Escape, scrim tap or the close button. */
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Buttons row at the bottom. */
  footer?: ReactNode;
  closeLabel?: string;
  className?: string;
}

/**
 * Bottom sheet for phones (18px top corners), centred card from 1024px. Built on the native
 * <dialog>, so focus trapping, Escape and the top layer come from the browser.
 */
export function Sheet({ open, onClose, title, description, children, footer, closeLabel = 'Close', className }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn(
        'z-sheet m-0 mt-auto w-full max-w-none border border-float-border bg-sheet p-0 text-ink shadow-float',
        'max-h-[85dvh] rounded-t-sheet backdrop:bg-scrim',
        'open:animate-sheet-up motion-reduce:open:animate-none',
        'lg:m-auto lg:max-w-dialog lg:rounded-sheet',
        className,
      )}
    >
      <div className="pb-safe">
        <div className="mx-auto mt-2 h-1 w-7 rounded-full bg-line lg:hidden" aria-hidden="true" />
        <div className="flex items-start gap-3 px-4.5 pb-2 pt-3.5">
          <div className="min-w-0 flex-1">
            <h3 id={titleId} className="text-section">
              {title}
            </h3>
            {description && (
              <p id={descId} className="mt-1 text-small text-muted">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="-me-2 -mt-2 grid h-touch w-touch flex-none place-items-center rounded-full text-muted hover:text-ink"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto px-4.5 pb-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2.5 border-t border-line px-4.5 py-3">{footer}</div>}
      </div>
    </dialog>
  );
}
