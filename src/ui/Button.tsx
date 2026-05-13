import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'accent' | 'ghost';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const variantStyles: Record<Variant, string> = {
  primary:
    'bg-primary text-primary-fg shadow-sm shadow-primary/30 hover:bg-primary-hover hover:shadow-primary/40 disabled:opacity-50 disabled:shadow-none',
  secondary:
    'bg-primary-soft text-primary-strong hover:bg-primary-soft/80 disabled:opacity-50',
  accent:
    'bg-accent text-accent-fg shadow-sm shadow-accent/30 hover:brightness-105 disabled:opacity-50 disabled:shadow-none',
  ghost: 'bg-transparent text-text-soft hover:bg-surface-muted',
};

export const Button = forwardRef<HTMLButtonElement, Props>(
  ({ className, variant = 'primary', ...rest }, ref) => (
    <button
      ref={ref}
      className={cn(
        'h-11 rounded-xl px-5 text-sm font-semibold tracking-tight transition-all duration-150 active:scale-[0.98]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
        variantStyles[variant],
        className,
      )}
      {...rest}
    />
  ),
);
Button.displayName = 'Button';
