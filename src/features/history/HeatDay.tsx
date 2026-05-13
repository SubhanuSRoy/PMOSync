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
  const hot = score !== undefined && score >= 0.8;

  return (
    <button
      {...rest}
      className={cn(
        'group relative aspect-square w-full rounded-xl',
        'flex items-center justify-center',
        'text-[13px] font-semibold tabular-nums text-text-soft',
        'transition-all duration-200',
        'hover:scale-[1.08] hover:z-10',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        heatmapBucket(score),
        hot && 'text-white',
        day.outside && 'opacity-25',
        today &&
          'ring-2 ring-primary ring-offset-2 ring-offset-surface !text-primary-strong',
        today && hot && '!text-white',
        modifiers.selected &&
          'outline-2 outline-offset-2 outline-accent shadow-lg shadow-accent/30',
        modifiers.disabled && 'opacity-30 hover:scale-100 cursor-not-allowed',
        className,
      )}
      aria-label={`${day.date.toDateString()}${log ? ', logged' : ', no entry'}`}
    >
      {day.date.getDate()}
      {log && !hot && (
        <span
          className="absolute bottom-1 h-1 w-1 rounded-full bg-current opacity-50"
          aria-hidden
        />
      )}
    </button>
  );
}
