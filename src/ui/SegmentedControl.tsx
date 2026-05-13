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
        'inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800',
        className,
      )}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            'flex-1 rounded-lg px-3 py-2 text-sm font-medium transition',
            o.value === value
              ? 'bg-white text-primary shadow-sm dark:bg-slate-700'
              : 'text-slate-600 dark:text-slate-300',
          )}
          aria-pressed={o.value === value}
          role="radio"
          aria-checked={o.value === value}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
