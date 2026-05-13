import type { DayButtonProps } from 'react-day-picker';
import { isToday } from 'date-fns';
import type { DailyLog } from '@/data/types';
import { scoreFromLog } from '@/lib/wellbeing';
import { heatmapBucket } from './heatColor';
import { cn } from '@/lib/cn';

interface Props extends DayButtonProps {
  log: DailyLog | undefined;
}

export function HeatDay({ day, modifiers, log, className, ...rest }: Props) {
  const score = log ? scoreFromLog(log) : undefined;
  const today = isToday(day.date);

  return (
    <button
      {...rest}
      className={cn(
        'group relative aspect-square w-full rounded-lg',
        'flex items-center justify-center',
        'text-[13px] font-medium tabular-nums',
        'text-slate-700 dark:text-mauve-700',
        'transition-all duration-150',
        'hover:scale-[1.06] hover:z-10',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        heatmapBucket(score),
        day.outside && 'opacity-30',
        today && 'ring-2 ring-primary ring-offset-2 ring-offset-white dark:ring-offset-deep-amethyst-300',
        today && 'text-primary dark:text-mauve font-bold',
        modifiers.selected && 'outline-2 outline-primary outline-offset-1',
        modifiers.disabled && 'opacity-25 hover:scale-100 cursor-not-allowed',
        className,
      )}
      aria-label={`${day.date.toDateString()}${log ? ', logged' : ', no entry'}`}
    >
      {day.date.getDate()}
    </button>
  );
}
