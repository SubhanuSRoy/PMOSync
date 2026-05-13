import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const variantStyles: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:bg-primary/90 disabled:opacity-50',
  secondary: 'bg-primary-soft text-primary hover:bg-primary-soft/80',
  ghost: 'bg-transparent text-slate-700 hover:bg-slate-100',
};

export const Button = forwardRef<HTMLButtonElement, Props>(
  ({ className, variant = 'primary', ...rest }, ref) => (
    <button
      ref={ref}
      className={cn(
        'h-11 rounded-xl px-5 text-sm font-medium transition active:scale-[0.98]',
        variantStyles[variant],
        className,
      )}
      {...rest}
    />
  ),
);
Button.displayName = 'Button';
