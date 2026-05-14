import { pearson } from './correlation';
import {
  LEVER_KEYS,
  RESPONSE_KEYS,
  type FeatureDay,
  type LeverKey,
  type ResponseKey,
} from './features';

export interface Insight {
  lever: LeverKey;
  response: ResponseKey;
  r: number; // signed correlation, lag-applied
  lag: 0 | 1;
  n: number; // paired-sample count actually used
  direction: 'positive' | 'negative';
}

export const MIN_PAIRS = 14; // gate: don't show insights below this
export const MIN_R_ABS = 0.4; // gate: |r| < 0.4 considered uninteresting

/**
 * Build paired (lever[t], response[t+lag]) arrays from a sorted day list.
 * For lag 1 we only pair calendar-consecutive days — never bridge gaps.
 */
function paired(
  days: FeatureDay[],
  lever: LeverKey,
  response: ResponseKey,
  lag: 0 | 1,
): [number[], number[]] {
  const xs: number[] = [];
  const ys: number[] = [];
  if (lag === 0) {
    for (const d of days) {
      xs.push(d.levers[lever]);
      ys.push(d.responses[response]);
    }
    return [xs, ys];
  }
  // lag === 1: pair day t's lever with day t+1's response, only when they
  // are calendar-consecutive (don't bridge gaps).
  const byDate = new Map(days.map((d) => [d.date, d]));
  for (const d of days) {
    const next = byDate.get(addOneDay(d.date));
    if (!next) continue;
    xs.push(d.levers[lever]);
    ys.push(next.responses[response]);
  }
  return [xs, ys];
}

function addOneDay(yyyyMmDd: string): string {
  // Avoid date-fns here to keep this file dependency-free and easy to
  // run inside the Web Worker.
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
}

export interface ComputeOptions {
  minPairs?: number;
  minRAbs?: number;
  topN?: number;
}

/**
 * Compute all Lever x Response correlations at lag 0 and lag 1, then for
 * each pair keep whichever lag has the higher |r|. Filter by thresholds
 * and return the top-N insights sorted by |r| desc.
 */
export function computeInsights(
  days: FeatureDay[],
  opts: ComputeOptions = {},
): Insight[] {
  const minPairs = opts.minPairs ?? MIN_PAIRS;
  const minRAbs = opts.minRAbs ?? MIN_R_ABS;
  const topN = opts.topN ?? 3;

  // Sort defensively — caller might pass unsorted.
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));

  const candidates: Insight[] = [];

  for (const lever of LEVER_KEYS) {
    for (const response of RESPONSE_KEYS) {
      const variants: Array<{ r: number | null; n: number; lag: 0 | 1 }> = [];
      for (const lag of [0, 1] as const) {
        const [xs, ys] = paired(sorted, lever, response, lag);
        variants.push({ r: pearson(xs, ys), n: xs.length, lag });
      }
      // Pick the better lag — only among variants with enough samples.
      const best = variants
        .filter((v) => v.r !== null && v.n >= minPairs)
        .sort((a, b) => Math.abs(b.r!) - Math.abs(a.r!))[0];
      if (!best) continue;
      if (Math.abs(best.r!) < minRAbs) continue;
      candidates.push({
        lever,
        response,
        r: best.r!,
        n: best.n,
        lag: best.lag,
        direction: best.r! >= 0 ? 'positive' : 'negative',
      });
    }
  }

  return candidates
    .sort((a, b) => Math.abs(b.r) - Math.abs(a.r))
    .slice(0, topN);
}
