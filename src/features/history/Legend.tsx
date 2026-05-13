const STOPS = [
  'bg-dragonfruit-800 dark:bg-dragonfruit-500/25',
  'bg-dragonfruit-900 dark:bg-dragonfruit-500/15',
  'bg-bright-amber-800 dark:bg-bright-amber-500/20',
  'bg-majorelle-blue-800 dark:bg-majorelle-blue-500/30',
  'bg-majorelle-blue-500 dark:bg-majorelle-blue-600',
];

export function Legend() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-[11px] font-medium text-text-muted">
      <div className="flex items-center gap-2">
        <span className="uppercase tracking-wider">Tough</span>
        <div className="flex gap-1">
          {STOPS.map((cls) => (
            <span key={cls} className={`h-3 w-3 rounded ${cls}`} aria-hidden />
          ))}
        </div>
        <span className="uppercase tracking-wider">Great</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span
          className="h-3 w-3 rounded bg-surface-muted ring-1 ring-inset ring-border"
          aria-hidden
        />
        <span>No entry</span>
      </div>
    </div>
  );
}
