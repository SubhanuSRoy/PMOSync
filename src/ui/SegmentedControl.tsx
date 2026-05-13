import { cn } from '@/lib/cn';

interface Option<T extends string | number> {
  value: T;
  label: string;
}

interface Props<T extends string | number> {
  value: T;
  onChange: (v: T) => void;
  options: Option<T>[];
  className?: string;
  'aria-label'?: string;
}

export function SegmentedControl<T extends string | number>({
  value,
  onChange,
  options,
  className,
  'aria-label': ariaLabel,
}: Props<T>) {
  return (
    <div
      className={cn(
        'inline-flex rounded-xl border border-border bg-surface-muted p-1',
        className,
      )}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            onClick={() => onChange(o.value)}
            className={cn(
              'flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-all',
              active
                ? 'bg-surface text-primary-strong shadow-sm shadow-vivid-royal-500/10'
                : 'text-text-muted hover:text-text-soft',
            )}
            aria-pressed={active}
            role="radio"
            aria-checked={active}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
