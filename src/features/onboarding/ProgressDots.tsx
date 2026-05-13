import { cn } from '@/lib/cn';

export function ProgressDots({ step }: { step: 1 | 2 | 3 }) {
  return (
    <div className="flex justify-center gap-2 pb-6" aria-label={`Step ${step} of 3`}>
      {[1, 2, 3].map((n) => (
        <span
          key={n}
          className={cn(
            'h-2 rounded-full transition-all',
            n === step ? 'w-6 bg-primary' : 'w-2 bg-slate-300',
          )}
        />
      ))}
    </div>
  );
}
