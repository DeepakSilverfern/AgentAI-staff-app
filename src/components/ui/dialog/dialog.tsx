'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface DialogProps {
  open: boolean;
  /** Called on Escape, scrim click or a close button. */
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Buttons row, right-aligned. */
  footer?: ReactNode;
  /** alertdialog for confirmations. */
  role?: 'dialog' | 'alertdialog';
  className?: string;
}

/** Modal built on the native <dialog>: focus trap, Escape and top layer come from the browser. */
export function Dialog({ open, onClose, title, description, children, footer, role = 'dialog', className }: DialogProps) {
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
      role={role}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // Clicks on the ::backdrop land on the <dialog> element itself.
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn(
        'm-auto w-[min(420px,calc(100%-32px))] rounded-panel border border-float-border bg-float p-5.5 text-ink shadow-float',
        'backdrop:bg-scrim',
        className,
      )}
    >
      <h3 id={titleId} className="text-dialog">
        {title}
      </h3>
      {description && (
        <p id={descId} className="mb-4.5 mt-2 text-muted">
          {description}
        </p>
      )}
      {children}
      {footer && <div className="mt-4 flex flex-wrap justify-end gap-2.5">{footer}</div>}
    </dialog>
  );
}
