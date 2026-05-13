const STOPS = [
  'bg-rose-200 dark:bg-rose-500/35',
  'bg-orange-200 dark:bg-orange-500/35',
  'bg-amber-200 dark:bg-amber-400/30',
  'bg-emerald-200 dark:bg-emerald-500/40',
  'bg-emerald-400 dark:bg-emerald-400/70',
];

export function Legend() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-[11px] text-slate-500 dark:text-mauve-700">
      <div className="flex items-center gap-2">
        <span>Tough</span>
        <div className="flex gap-1">
          {STOPS.map((cls) => (
            <span key={cls} className={`h-3 w-3 rounded-sm ${cls}`} aria-hidden />
          ))}
        </div>
        <span>Great</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span
          className="h-3 w-3 rounded-sm bg-slate-100 ring-1 ring-inset ring-slate-200 dark:bg-mauve-200/5 dark:ring-mauve-200/10"
          aria-hidden
        />
        <span>No entry</span>
      </div>
    </div>
  );
}
