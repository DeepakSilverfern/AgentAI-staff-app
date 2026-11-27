import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'secondary' | 'ghost' | 'primary' | 'danger' | 'success';
export type ButtonSize = 'md' | 'sm';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Square button holding only an icon. Needs aria-label. */
  iconOnly?: boolean;
  /** Toggle buttons (mute): pressed state is shown in danger colours, as in the mockup. */
  pressedTone?: 'danger';
  children?: ReactNode;
}

/** Mockup .btn, .btn.ghost, .btn.primary, .btn.warn, .btn.ok. */
const variants: Record<ButtonVariant, string> = {
  secondary: 'bg-btn border-btn-border text-ink hover:border-btn-hover hover:bg-sunk',
  ghost: 'bg-sunk border-transparent text-ink hover:bg-primary-soft hover:text-primary',
  primary:
    'paint-primary border-[color:var(--primary-action-border)] text-primary-action-ink shadow-primary hover:border-primary-hover hover:bg-primary-hover',
  danger: 'bg-danger border-danger text-white',
  success: 'bg-success border-success text-white',
};

const sizes: Record<ButtonSize, string> = {
  md: 'min-h-touch-lg px-3.5 py-2 text-ui rounded-control gap-1.5',
  sm: 'px-2.5 py-1.5 text-small rounded-btn-sm gap-1.5',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', iconOnly, pressedTone, className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap border font-semibold transition-[border-color,background-color,box-shadow,transform] duration-150',
        'active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 disabled:active:translate-y-0',
        variants[variant],
        sizes[size],
        iconOnly && size === 'md' && 'min-w-touch-lg px-2.5',
        pressedTone === 'danger' && 'aria-pressed:border-danger aria-pressed:bg-danger-soft aria-pressed:text-danger',
        className,
      )}
      {...rest}
    />
  );
});
