import { useNavigate } from 'react-router-dom';
import { Button } from '@/ui/Button';
import { ProgressDots } from '../ProgressDots';
import { useOnboardingStore } from '../store';
import type { Struggle } from '@/data/types';
import { cn } from '@/lib/cn';

const ALL: { value: Struggle; label: string }[] = [
  { value: 'weight', label: 'Weight' },
  { value: 'fatigue', label: 'Fatigue' },
  { value: 'acne', label: 'Acne' },
  { value: 'mood', label: 'Mood swings' },
  { value: 'brain_fog', label: 'Brain fog' },
  { value: 'cravings', label: 'Cravings' },
  { value: 'hirsutism', label: 'Hirsutism' },
  { value: 'sleep', label: 'Sleep' },
];

export function StrugglesScreen() {
  const nav = useNavigate();
  const { struggles, toggleStruggle } = useOnboardingStore();
  const canContinue = struggles.length === 3;

  return (
    <>
      <ProgressDots step={2} />
      <div className="flex-1 flex flex-col gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-text">
          What do you want to track?
        </h2>
        <p className="text-text-muted">Pick your top 3.</p>
        <div className="grid grid-cols-2 gap-3 mt-2">
          {ALL.map((s) => {
            const selected = struggles.includes(s.value);
            const disabled = !selected && struggles.length >= 3;
            return (
              <button
                key={s.value}
                type="button"
                onClick={() => toggleStruggle(s.value)}
                disabled={disabled}
                className={cn(
                  'h-14 rounded-2xl border-2 px-4 text-sm font-semibold transition-all',
                  selected
                    ? 'border-primary bg-primary-soft text-primary-strong shadow-sm shadow-primary/20'
                    : 'border-border bg-surface text-text-soft hover:border-border-strong',
                  disabled && 'opacity-40',
                )}
                aria-pressed={selected}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>
      <Button
        onClick={() => nav('/onboarding/privacy')}
        disabled={!canContinue}
        className="w-full"
      >
        Continue ({struggles.length}/3)
      </Button>
    </>
  );
}
