import { useState } from 'react';
import { DayPicker, type ChevronProps } from 'react-day-picker';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import { toKey } from '@/lib/date';
import { useMonthLogs } from './useMonthLogs';
import { HeatDay } from './HeatDay';
import { DayDetailSheet } from './DayDetailSheet';
import { Legend } from './Legend';

function NavChevron({ orientation, disabled }: ChevronProps) {
  const Icon = orientation === 'right' ? ChevronRight : ChevronLeft;
  return (
    <span
      aria-hidden
      className={
        'inline-flex h-9 w-9 items-center justify-center rounded-full ' +
        'text-primary bg-primary/10 hover:bg-primary/20 ' +
        'dark:text-mauve dark:bg-mauve/10 dark:hover:bg-mauve/20 ' +
        'transition ' +
        (disabled ? 'opacity-30 pointer-events-none' : '')
      }
    >
      <Icon className="h-4 w-4" />
    </span>
  );
}

export function HistoryPage() {
  const [month, setMonth] = useState<Date>(new Date());
  const [selected, setSelected] = useState<Date | undefined>();
  const logs = useMonthLogs(month);

  return (
    <div className="space-y-5 pb-4">
      <header className="flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold">History</h1>
        <span className="text-sm text-slate-500 dark:text-mauve-700">
          {format(month, 'MMMM yyyy')}
        </span>
      </header>

      <div
        className={
          'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ' +
          'dark:border-mauve-300/10 dark:bg-deep-amethyst-300/40 dark:shadow-none'
        }
      >
        <DayPicker
          mode="single"
          month={month}
          onMonthChange={setMonth}
          selected={selected}
          onSelect={setSelected}
          showOutsideDays
          weekStartsOn={1}
          disabled={{ after: new Date() }}
          components={{
            Chevron: NavChevron,
            DayButton: (props) => (
              <HeatDay {...props} log={logs?.get(toKey(props.day.date))} />
            ),
          }}
          classNames={{
            root: 'w-full',
            months: 'flex flex-col gap-3',
            month: 'flex flex-col gap-2',
            month_caption: 'sr-only',
            nav: 'flex items-center justify-between',
            button_previous: 'cursor-pointer',
            button_next: 'cursor-pointer',
            month_grid: 'w-full border-collapse',
            weekdays:
              'grid grid-cols-7 mb-1 text-[10px] font-semibold uppercase ' +
              'tracking-widest text-slate-400 dark:text-mauve-700',
            weekday: 'h-6 flex items-center justify-center',
            weeks: 'flex flex-col gap-1.5',
            week: 'grid grid-cols-7 gap-1.5',
            day: 'p-0',
          }}
        />
      </div>

      <Legend />

      <DayDetailSheet
        date={selected}
        log={selected ? logs?.get(toKey(selected)) : undefined}
        onClose={() => setSelected(undefined)}
      />
    </div>
  );
}
