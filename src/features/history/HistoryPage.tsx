import { useMemo, useState } from 'react';
import { DayPicker } from 'react-day-picker';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { format, getDaysInMonth, isFuture, isSameMonth } from 'date-fns';
import { toKey } from '@/lib/date';
import { scoreFromLog } from '@/lib/wellbeing';
import { useMonthLogs } from './useMonthLogs';
import { HeatDay } from './HeatDay';
import { DayDetailSheet } from './DayDetailSheet';
import { Legend } from './Legend';
import { Skeleton } from '@/ui/Skeleton';
import { cn } from '@/lib/cn';

const NAV_BTN =
  'inline-flex h-10 w-10 items-center justify-center rounded-full transition ' +
  'bg-surface text-text-soft ring-1 ring-border ' +
  'hover:bg-primary-soft hover:text-primary-strong hover:ring-primary/30 ' +
  'active:scale-95';

export function HistoryPage() {
  const [month, setMonth] = useState<Date>(new Date());
  const [selected, setSelected] = useState<Date | undefined>();
  const logs = useMonthLogs(month);

  const stats = useMemo(() => {
    const all = logs ? Array.from(logs.values()) : [];
    const inMonth = all.filter((l) => isSameMonth(new Date(l.date), month));
    const possibleDays = isSameMonth(new Date(), month)
      ? new Date().getDate()
      : getDaysInMonth(month);
    const avg = inMonth.length
      ? Math.round(
          (inMonth.reduce((s, l) => s + scoreFromLog(l), 0) / inMonth.length) * 100,
        )
      : null;
    return { logged: inMonth.length, possibleDays, avg };
  }, [logs, month]);

  return (
    <div className="space-y-6 pb-4">
      {/* Title row */}
      <header>
        <h1 className="text-[28px] font-bold tracking-tight text-text">History</h1>
        <p className="mt-1 text-sm text-text-muted">
          A glance at your patterns over time.
        </p>
      </header>

      {/* Month nav */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMonth(addMonths(month, -1))}
          className={NAV_BTN}
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="text-center">
          <div className="text-xl font-bold tracking-tight text-text">
            {format(month, 'MMMM')}
          </div>
          <div className="text-[11px] uppercase tracking-widest text-text-muted">
            {format(month, 'yyyy')}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            const next = addMonths(month, 1);
            if (!isFuture(startOfMonth(next))) setMonth(next);
          }}
          disabled={isFuture(startOfMonth(addMonths(month, 1)))}
          className={cn(NAV_BTN, 'disabled:opacity-30 disabled:pointer-events-none')}
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Logged" value={`${stats.logged}/${stats.possibleDays}`} hint="days this month" />
        <Stat
          label="Avg score"
          value={stats.avg !== null ? String(stats.avg) : '—'}
          hint={stats.avg !== null ? 'out of 100' : 'no entries yet'}
          accent
        />
      </div>

      {/* Calendar card */}
      <div
        className={cn(
          'relative overflow-hidden rounded-3xl border border-border bg-surface p-4',
          'shadow-lg shadow-vivid-royal-500/[0.04]',
        )}
      >
        {logs === undefined ? (
          <CalendarSkeleton />
        ) : (
          <>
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
                DayButton: (props) => (
                  <HeatDay {...props} log={logs?.get(toKey(props.day.date))} />
                ),
              }}
              classNames={{
                root: 'w-full',
                months: 'flex flex-col gap-3',
                month: 'flex flex-col gap-3',
                month_caption: 'sr-only',
                nav: 'hidden',
                month_grid: 'w-full border-collapse',
                weekdays:
                  'grid grid-cols-7 mb-2 text-[10px] font-semibold uppercase tracking-widest text-text-muted',
                weekday: 'h-6 flex items-center justify-center',
                weeks: 'flex flex-col gap-2',
                week: 'grid grid-cols-7 gap-2',
                day: 'p-0',
              }}
            />
            {stats.logged === 0 && (
              <p className="mt-3 text-center text-xs text-text-muted">
                No entries this month — start logging to see your patterns here.
              </p>
            )}
          </>
        )}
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

function Stat({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border px-4 py-3',
        accent
          ? 'border-transparent bg-gradient-to-br from-vivid-royal-500 to-majorelle-blue-500 text-white shadow-md shadow-vivid-royal-500/30'
          : 'border-border bg-surface',
      )}
    >
      <div
        className={cn(
          'text-[10px] font-semibold uppercase tracking-widest',
          accent ? 'opacity-80' : 'text-text-muted',
        )}
      >
        {label}
      </div>
      <div
        className={cn(
          'mt-1 text-2xl font-bold tabular-nums leading-none',
          accent ? 'text-white' : 'text-text',
        )}
      >
        {value}
      </div>
      <div
        className={cn('mt-1 text-[11px]', accent ? 'opacity-75' : 'text-text-muted')}
      >
        {hint}
      </div>
    </div>
  );
}

function CalendarSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-7 gap-2">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-4" />
        ))}
      </div>
      {Array.from({ length: 6 }).map((_, row) => (
        <div key={row} className="grid grid-cols-7 gap-2">
          {Array.from({ length: 7 }).map((_, col) => (
            <Skeleton key={col} className="aspect-square rounded-xl" />
          ))}
        </div>
      ))}
    </div>
  );
}

// Local helpers — kept here to avoid an extra file.
function addMonths(d: Date, n: number): Date {
  const next = new Date(d);
  next.setMonth(next.getMonth() + n);
  return next;
}
function startOfMonth(d: Date): Date {
  const m = new Date(d);
  m.setDate(1);
  m.setHours(0, 0, 0, 0);
  return m;
}
