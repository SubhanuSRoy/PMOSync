/**
 * Maps a 0..1 wellbeing score to a tinted background class.
 * Built around the brand palette: dragonfruit signals struggle, amber a
 * mixed day, vivid_royal/majorelle a good day. Light and dark variants
 * are tuned to read on bg-bg / bg-surface respectively.
 */
export function heatmapBucket(score: number | undefined): string {
  if (score === undefined) {
    return 'bg-surface-muted ring-1 ring-inset ring-border';
  }
  if (score < 0.2) {
    return 'bg-dragonfruit-800 ring-1 ring-inset ring-dragonfruit-700/40 dark:bg-dragonfruit-500/25 dark:ring-dragonfruit-500/30';
  }
  if (score < 0.4) {
    return 'bg-dragonfruit-900 ring-1 ring-inset ring-dragonfruit-800/40 dark:bg-dragonfruit-500/15 dark:ring-dragonfruit-500/20';
  }
  if (score < 0.6) {
    return 'bg-bright-amber-800 ring-1 ring-inset ring-bright-amber-600/40 dark:bg-bright-amber-500/20 dark:ring-bright-amber-500/25';
  }
  if (score < 0.8) {
    return 'bg-majorelle-blue-800 ring-1 ring-inset ring-majorelle-blue-600/40 dark:bg-majorelle-blue-500/30 dark:ring-majorelle-blue-500/40';
  }
  return 'bg-majorelle-blue-500 text-white ring-1 ring-inset ring-majorelle-blue-400/60 dark:bg-majorelle-blue-600 dark:ring-majorelle-blue-500/50';
}
