/**
 * Maps a 0..1 wellbeing score to a Tailwind class. Tuned for the
 * dark-amethyst (#10002b) background — dark-mode variants use higher
 * saturation/opacity so cells stay legible without screaming.
 */
export function heatmapBucket(score: number | undefined): string {
  if (score === undefined) {
    return 'bg-slate-100 ring-1 ring-inset ring-slate-200 dark:bg-mauve-200/5 dark:ring-mauve-200/10';
  }
  if (score < 0.2) return 'bg-rose-200 dark:bg-rose-500/35';
  if (score < 0.4) return 'bg-orange-200 dark:bg-orange-500/35';
  if (score < 0.6) return 'bg-amber-200 dark:bg-amber-400/30';
  if (score < 0.8) return 'bg-emerald-200 dark:bg-emerald-500/40';
  return 'bg-emerald-400 dark:bg-emerald-400/70';
}
