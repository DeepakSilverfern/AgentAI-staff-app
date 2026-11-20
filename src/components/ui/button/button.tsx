import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'secondary' | 'primary' | 'danger' | 'success';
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

const variants: Record<ButtonVariant, string> = {
  secondary: 'bg-btn border-btn-border hover:border-btn-hover',
  primary: 'paint-primary border-[color:var(--primary-action-border)] text-primary-action-ink shadow-primary',
  danger: 'bg-danger border-danger text-white',
  success: 'bg-success border-success text-white',
};

const sizes: Record<ButtonSize, string> = {
  md: 'min-h-touch-lg px-3 py-2 text-ui rounded-control gap-1.5',
  sm: 'px-2.5 py-1 text-small rounded-btn-sm gap-1.5',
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
        'inline-flex items-center justify-center whitespace-nowrap border font-semibold transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-45',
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
