import { Sun, Moon, Monitor } from 'lucide-react';
import { Card, FieldLabel } from '@/ui/Card';
import { setTheme, useTheme, useResolvedTheme, type ThemePreference } from '@/lib/theme';
import { cn } from '@/lib/cn';

const OPTIONS: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
];

export function ThemeSetting() {
  const pref = useTheme();
  const resolved = useResolvedTheme();

  return (
    <Card>
      <FieldLabel>Appearance</FieldLabel>
      <div
        role="radiogroup"
        aria-label="Theme preference"
        className="grid grid-cols-3 gap-2"
      >
        {OPTIONS.map(({ value, label, icon: Icon }) => {
          const active = value === pref;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(value)}
              className={cn(
                'flex flex-col items-center gap-1.5 rounded-xl border-2 px-3 py-3 transition-all',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
                active
                  ? 'border-primary bg-primary-soft text-primary-strong shadow-sm shadow-primary/20'
                  : 'border-border bg-surface text-text-soft hover:border-border-strong',
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.8} />
              <span className="text-xs font-semibold">{label}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-text-muted">
        {pref === 'system'
          ? `Following your device — currently ${resolved}.`
          : `Manually set to ${pref}.`}
      </p>
    </Card>
  );
}
