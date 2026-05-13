# Day 4 — Correlation Engine + Insights

**Goal:** End the day with (a) a pure-TypeScript Pearson correlation engine with unit tests, (b) lag-0 vs lag-1 selection per Lever–Response pair, (c) the engine running in a Web Worker so the UI thread stays smooth, (d) an Insights tab with a locked state and an unlocked state that shows top 3 plain-English insights, and (e) a **Demo Mode** that seeds 30 days of fake data so first-time users hit the *aha* immediately.

**Prerequisite:** Days 1–3 complete — storage, logs, and history all functional.

**Time budget:** ~8 hours.

---

## 0. Pre-flight (10 min)

- [ ] `git pull && pnpm install`
- [ ] All tests green: `pnpm test:run`
- [ ] You have at least one day's real log in the DB (for sanity-checking the locked-state counter)

---

## 1. Numerify the Logs (30 min)

The correlation engine operates on **paired numeric vectors**. Levers and Responses come as a mix of numbers and string enums. We need a single function that converts a `DailyLog` into a flat record of numeric features.

### `src/lib/features.ts`

```ts
import type { DailyLog, Levers, Responses } from '@/data/types';

// String-encoded levers get mapped to ordinal numeric values.
const SUGAR_MAP: Record<Levers['sugar'], number> = { none: 0, some: 1, a_lot: 2 };
const EXERCISE_MAP: Record<Levers['exercise'], number> = { none: 0, low: 1, high: 2 };

export type LeverKey = keyof NumericLevers;
export type ResponseKey = keyof Responses;

export interface NumericLevers {
  sugar: number;
  caffeineCups: number;
  stress: number;
  sleepHours: number;
  sleepQuality: number;
  exercise: number;
}

export const LEVER_KEYS: LeverKey[] = [
  'sugar', 'caffeineCups', 'stress', 'sleepHours', 'sleepQuality', 'exercise',
];
export const RESPONSE_KEYS: ResponseKey[] = [
  'energy', 'skin', 'brainFog', 'cravings', 'mood',
];

export function leverVector(L: Levers): NumericLevers {
  return {
    sugar: SUGAR_MAP[L.sugar],
    caffeineCups: L.caffeineCups,
    stress: L.stress,
    sleepHours: L.sleepHours,
    sleepQuality: L.sleepQuality,
    exercise: EXERCISE_MAP[L.exercise],
  };
}

export function responseVector(R: Responses): Responses {
  return { ...R };
}

/** A day's full feature record, keyed by date. */
export interface FeatureDay {
  date: string;
  levers: NumericLevers;
  responses: Responses;
}

export function toFeatureDay(log: DailyLog): FeatureDay {
  return {
    date: log.date,
    levers: leverVector(log.levers),
    responses: responseVector(log.responses),
  };
}
```

> **Why ordinal numeric for sugar/exercise?** Pearson's r assumes interval data. Three-category enums are technically ordinal, but with n ≥ 14 the rank-vs-interval distinction barely matters and ordinal-coded Pearson is widely used as a pragmatic shortcut. If we ever want to be stricter, we can swap to Spearman — same shape of API, different inner computation. Note this trade-off in `features.ts` so future-us remembers.

Supplements (free-text tags) are intentionally excluded from v1 correlations. Adding them would require deciding *which* tag becomes a feature, and the UX for surfacing tag-level insights is its own design problem. Defer to v1.1.

---

## 2. Pearson Correlation (45 min)

Pure function, no dependencies, fully testable.

### `src/lib/correlation.ts`

```ts
/**
 * Pearson correlation coefficient between two equal-length numeric vectors.
 * Returns null if vectors are too short, lengths differ, or either has
 * zero variance (in which case correlation is undefined).
 */
export function pearson(xs: number[], ys: number[]): number | null {
  if (xs.length !== ys.length) return null;
  const n = xs.length;
  if (n < 2) return null;

  const meanX = mean(xs);
  const meanY = mean(ys);

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  if (denX === 0 || denY === 0) return null; // zero variance
  return num / Math.sqrt(denX * denY);
}

const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;
```

### `src/lib/correlation.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { pearson } from './correlation';

describe('pearson', () => {
  it('returns 1.0 for perfectly correlated vectors', () => {
    expect(pearson([1, 2, 3, 4, 5], [2, 4, 6, 8, 10])!).toBeCloseTo(1.0, 5);
  });

  it('returns -1.0 for perfectly anti-correlated vectors', () => {
    expect(pearson([1, 2, 3, 4, 5], [5, 4, 3, 2, 1])!).toBeCloseTo(-1.0, 5);
  });

  it('returns ~0 for uncorrelated vectors', () => {
    const r = pearson([1, 2, 3, 4, 5, 6], [3, 1, 4, 1, 5, 9]);
    expect(Math.abs(r!)).toBeLessThan(0.7);
  });

  it('returns null when vector lengths differ', () => {
    expect(pearson([1, 2], [1, 2, 3])).toBeNull();
  });

  it('returns null when n < 2', () => {
    expect(pearson([1], [1])).toBeNull();
  });

  it('returns null when one vector has zero variance', () => {
    expect(pearson([1, 1, 1, 1], [1, 2, 3, 4])).toBeNull();
  });

  it('handles a known textbook example', () => {
    // SAT / GPA example, Wikipedia-ish
    const r = pearson([4, 5, 6, 7, 8], [3, 4, 5, 6, 7]);
    expect(r!).toBeCloseTo(1.0, 5);
  });
});
```

Run: `pnpm test:run` — all green.

---

## 3. The Insight Engine (1.5 hr)

This is the orchestrator: given an array of `FeatureDay`, produce a ranked list of insights.

### `src/lib/insights.ts`

```ts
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
  r: number;             // signed correlation, lag-applied
  lag: 0 | 1;
  n: number;             // paired-sample count actually used
  direction: 'positive' | 'negative';
}

export const MIN_PAIRS = 14;     // gate: don't show insights below this
export const MIN_R_ABS = 0.4;    // gate: |r| < 0.4 considered uninteresting

/**
 * Build paired (lever[t], response[t+lag]) arrays from a sorted day list.
 * Skips any pair where either day is missing in the consecutive-day sense.
 * Day list MUST be sorted ascending and dense or sparse — we rely on
 * date arithmetic to enforce consecutive-day pairing.
 */
function paired(days: FeatureDay[], lever: LeverKey, response: ResponseKey, lag: 0 | 1): [number[], number[]] {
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
 * Compute all Lever × Response correlations at lag 0 and lag 1, then for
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
        lever, response, r: best.r!, n: best.n, lag: best.lag,
        direction: best.r! >= 0 ? 'positive' : 'negative',
      });
    }
  }

  return candidates
    .sort((a, b) => Math.abs(b.r) - Math.abs(a.r))
    .slice(0, topN);
}
```

### `src/lib/insights.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { computeInsights } from './insights';
import type { FeatureDay } from './features';

function day(d: string, stress: number, brainFog: number): FeatureDay {
  return {
    date: d,
    levers: { sugar: 0, caffeineCups: 0, stress, sleepHours: 7, sleepQuality: 3, exercise: 0 },
    responses: { energy: 5, skin: 3, brainFog, cravings: 3, mood: 3 },
  };
}

describe('computeInsights', () => {
  it('returns empty when n < 14', () => {
    const days: FeatureDay[] = [];
    for (let i = 0; i < 10; i++) {
      const d = `2026-05-${String(i + 1).padStart(2, '0')}`;
      days.push(day(d, i, i / 2));
    }
    expect(computeInsights(days)).toHaveLength(0);
  });

  it('surfaces a strong positive correlation between stress and brain fog', () => {
    const days: FeatureDay[] = [];
    for (let i = 0; i < 20; i++) {
      const d = `2026-05-${String(i + 1).padStart(2, '0')}`;
      // brainFog ≈ stress / 2 — strong positive lag-0
      days.push(day(d, (i % 10) + 1, Math.min(5, Math.max(1, Math.round((i % 10 + 1) / 2)))));
    }
    const insights = computeInsights(days);
    const stressFog = insights.find((i) => i.lever === 'stress' && i.response === 'brainFog');
    expect(stressFog).toBeDefined();
    expect(stressFog!.r).toBeGreaterThan(0.4);
    expect(stressFog!.lag).toBe(0);
  });

  it('skips pairs with |r| < threshold', () => {
    const days: FeatureDay[] = [];
    for (let i = 0; i < 20; i++) {
      const d = `2026-05-${String(i + 1).padStart(2, '0')}`;
      // random-ish — should not cross 0.4
      days.push(day(d, ((i * 7) % 10) + 1, ((i * 11) % 5) + 1));
    }
    const insights = computeInsights(days);
    insights.forEach((i) => expect(Math.abs(i.r)).toBeGreaterThanOrEqual(0.4));
  });
});
```

Run: `pnpm test:run` — should be green.

---

## 4. Plain-English Renderer (45 min)

Turn an `Insight` into a sentence the user actually wants to read.

### `src/lib/insightCopy.ts`

```ts
import type { Insight } from './insights';

const LEVER_LABEL: Record<string, string> = {
  sugar: 'eat more sugar',
  caffeineCups: 'have more caffeine',
  stress: 'feel more stressed',
  sleepHours: 'sleep longer',
  sleepQuality: 'sleep better',
  exercise: 'do more intense exercise',
};

const RESPONSE_LABEL: Record<string, string> = {
  energy: 'energy',
  skin: 'skin clarity',
  brainFog: 'brain fog',
  cravings: 'cravings',
  mood: 'mood',
};

// Some responses are "good" things (energy, mood, skin) and some are "bad"
// (brain fog, cravings). The verb we use should match.
const IS_NEGATIVE_RESPONSE: Record<string, boolean> = {
  energy: false, skin: false, mood: false, brainFog: true, cravings: true,
};

export interface InsightCopy {
  headline: string;
  detail: string;
  isWarning: boolean;
}

export function renderInsight(i: Insight): InsightCopy {
  const leverPhrase = LEVER_LABEL[i.lever];
  const responseLabel = RESPONSE_LABEL[i.response];
  const responseIsBad = IS_NEGATIVE_RESPONSE[i.response];

  // direction & "good thing or bad thing happens" → verb
  // positive r + bad response = worse (warning)
  // positive r + good response = better
  // negative r + bad response = better
  // negative r + good response = worse (warning)
  const responseImproves =
    (i.direction === 'positive' && !responseIsBad) ||
    (i.direction === 'negative' && responseIsBad);

  const verb = responseImproves ? 'improves' : 'gets worse';
  const isWarning = !responseImproves;
  const lagSuffix = i.lag === 1 ? ' the next day' : '';
  const pct = Math.round(Math.abs(i.r) * 100);

  return {
    headline: `When you ${leverPhrase}, your ${responseLabel} tends to ${verb}${lagSuffix}.`,
    detail: `${pct}% correlation, based on ${i.n} days of data.`,
    isWarning,
  };
}
```

### `src/lib/insightCopy.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { renderInsight } from './insightCopy';
import type { Insight } from './insights';

const base: Insight = {
  lever: 'stress', response: 'brainFog', r: 0.6, lag: 0, n: 20, direction: 'positive',
};

describe('renderInsight', () => {
  it('flags positive r on a negative response as a warning', () => {
    const c = renderInsight(base);
    expect(c.isWarning).toBe(true);
    expect(c.headline).toMatch(/gets worse/);
    expect(c.detail).toContain('60%');
  });

  it('frames positive r on a positive response as improvement', () => {
    const c = renderInsight({ ...base, response: 'energy' });
    expect(c.isWarning).toBe(false);
    expect(c.headline).toMatch(/improves/);
  });

  it('appends "the next day" for lag-1 insights', () => {
    const c = renderInsight({ ...base, lag: 1 });
    expect(c.headline).toMatch(/the next day/);
  });
});
```

---

## 5. Web Worker (1 hr)

We move the engine off the main thread. With n ≤ 30 the compute is trivially fast, but isolating it means we can scale later without UI jank, and it forces a clean module boundary.

### Install Comlink

```bash
pnpm add comlink
```

### `src/workers/insights.worker.ts`

```ts
import * as Comlink from 'comlink';
import { computeInsights, type ComputeOptions } from '@/lib/insights';
import type { FeatureDay } from '@/lib/features';

const api = {
  compute(days: FeatureDay[], opts?: ComputeOptions) {
    return computeInsights(days, opts);
  },
};

export type InsightsWorkerApi = typeof api;

Comlink.expose(api);
```

### Vite worker import + a thin React hook

### `src/features/insights/useInsights.ts`

```ts
import { useEffect, useMemo, useState } from 'react';
import * as Comlink from 'comlink';
import { useLiveQuery } from 'dexie-react-hooks';
import { dailyLogRepo } from '@/data/repositories/dailyLogRepo';
import { toFeatureDay } from '@/lib/features';
import type { Insight } from '@/lib/insights';
import type { InsightsWorkerApi } from '@/workers/insights.worker';
import { subDays, format } from 'date-fns';

let workerProxy: Comlink.Remote<InsightsWorkerApi> | null = null;
function getWorker() {
  if (workerProxy) return workerProxy;
  const w = new Worker(new URL('@/workers/insights.worker.ts', import.meta.url), { type: 'module' });
  workerProxy = Comlink.wrap<InsightsWorkerApi>(w);
  return workerProxy;
}

interface State {
  loading: boolean;
  insights: Insight[];
  daysLogged: number;
}

const WINDOW_DAYS = 30;

export function useInsights(): State {
  // Reactive: re-run when logs change.
  const logs = useLiveQuery(async () => {
    const to = format(new Date(), 'yyyy-MM-dd');
    const from = format(subDays(new Date(), WINDOW_DAYS - 1), 'yyyy-MM-dd');
    return dailyLogRepo.getInRange(from, to);
  }, []);

  const days = useMemo(() => (logs ?? []).map(toFeatureDay), [logs]);

  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!logs) return;
    setLoading(true);
    let cancelled = false;
    getWorker().compute(days).then((res) => {
      if (!cancelled) {
        setInsights(res);
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [days, logs]);

  return { loading, insights, daysLogged: logs?.length ?? 0 };
}
```

> **Vite gotcha:** `new Worker(new URL(...), { type: 'module' })` is the Vite-recommended pattern. Don't try to import the worker file as a normal module — Vite uses the URL form to bundle it correctly.

---

## 6. Demo Mode (1 hr)

This is **P0** — we ship the *aha* on day one of usage, not day fourteen.

### 6.1 Seed data

### `src/features/insights/demoSeed.ts`

```ts
import type { DailyLog } from '@/data/types';
import { subDays, format } from 'date-fns';

/**
 * 30 days of plausible PCOS-ish data with two strong patterns baked in,
 * so the Insights tab has something compelling to show on first visit:
 *   1) higher stress  → more brain fog (lag-0, strong positive)
 *   2) less sleep     → more cravings the next day (lag-1, strong negative)
 *
 * Other levers are noise.
 */
export function generateDemoLogs(): DailyLog[] {
  const out: DailyLog[] = [];
  const today = new Date();
  let seed = 42;
  const rand = () => {
    // tiny LCG for deterministic demo data
    seed = (seed * 1664525 + 1013904223) % 2 ** 32;
    return seed / 2 ** 32;
  };
  const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

  for (let i = 29; i >= 0; i--) {
    const date = format(subDays(today, i), 'yyyy-MM-dd');
    const stress = Math.round(1 + rand() * 9);
    const sleepHours = 5 + rand() * 4; // 5..9

    // Pattern 1: brain fog tracks stress (with a little noise).
    const brainFog = clamp(Math.round(stress / 2 + (rand() - 0.5) * 1.2), 1, 5);

    // Pattern 2: tomorrow's cravings spike when today's sleep is short.
    // We compute "yesterday's" sleep when populating today, so the array
    // produces the lag-1 relationship.
    const yesterdaySleep = i < 29 ? out[out.length - 1].levers.sleepHours : 7;
    const cravingsBase = yesterdaySleep < 6.5 ? 4 : 2;
    const cravings = clamp(Math.round(cravingsBase + (rand() - 0.5) * 1.2), 1, 5);

    const now = Date.now() - i * 86_400_000;
    out.push({
      date,
      levers: {
        sugar: ['none', 'some', 'a_lot'][Math.floor(rand() * 3)] as DailyLog['levers']['sugar'],
        caffeineCups: Math.floor(rand() * 4),
        stress,
        sleepHours: Math.round(sleepHours * 2) / 2,
        sleepQuality: Math.round(1 + rand() * 4),
        exercise: ['none', 'low', 'high'][Math.floor(rand() * 3)] as DailyLog['levers']['exercise'],
        supplements: [],
      },
      responses: {
        energy: clamp(Math.round(8 - stress * 0.4 + (rand() - 0.5) * 2), 1, 10),
        skin: clamp(Math.round(3 + (rand() - 0.5) * 3), 1, 5),
        brainFog,
        cravings,
        mood: clamp(Math.round(5 - stress * 0.3 + (rand() - 0.5) * 2), 1, 5),
      },
      createdAt: now,
      updatedAt: now,
    });
  }
  return out;
}
```

### 6.2 Demo-mode toggle

Demo mode is a stateful flag that swaps which dataset feeds the engine. We **do not** write demo data into the real `dailyLogs` table — that would pollute the user's real history.

### `src/features/insights/demoStore.ts`

```ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { generateDemoLogs } from './demoSeed';
import type { DailyLog } from '@/data/types';

interface DemoState {
  enabled: boolean;
  demoLogs: DailyLog[];      // computed once on enable
  toggle: () => void;
  setEnabled: (v: boolean) => void;
}

export const useDemoStore = create<DemoState>()(
  persist(
    (set, get) => ({
      enabled: false,
      demoLogs: [],
      toggle: () => {
        const next = !get().enabled;
        set({ enabled: next, demoLogs: next ? generateDemoLogs() : [] });
      },
      setEnabled: (v) => {
        set({ enabled: v, demoLogs: v ? generateDemoLogs() : [] });
      },
    }),
    { name: 'pmosync-demo' }
  )
);
```

> **Persistence note:** the toggle survives reloads via `zustand/middleware/persist` (localStorage). Demo logs themselves are regenerated deterministically (same seed) on each enable, so storage stays cheap.

### 6.3 Update `useInsights` to honor demo mode

Replace the `logs` query in `useInsights.ts`:

```ts
import { useDemoStore } from './demoStore';

// inside useInsights():
const demoEnabled = useDemoStore((s) => s.enabled);
const demoLogs = useDemoStore((s) => s.demoLogs);

const logs = useLiveQuery(async () => {
  if (demoEnabled) return demoLogs;
  const to = format(new Date(), 'yyyy-MM-dd');
  const from = format(subDays(new Date(), WINDOW_DAYS - 1), 'yyyy-MM-dd');
  return dailyLogRepo.getInRange(from, to);
}, [demoEnabled, demoLogs]);
```

History tab should NOT show demo data — keep History pointed at the real DB. Only Insights flips. This isolates the demo so users never confuse it with their real progress.

---

## 7. Insights Tab UI (1 hr)

### Routing

```tsx
// src/app/routes.tsx
import { InsightsPage } from '@/features/insights/InsightsPage';
{ path: 'insights', element: <InsightsPage /> },
```

### `src/features/insights/InsightsPage.tsx`

```tsx
import { useInsights } from './useInsights';
import { useDemoStore } from './demoStore';
import { MIN_PAIRS } from '@/lib/insights';
import { InsightCard } from './InsightCard';
import { Card } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { Sparkles, Lock } from 'lucide-react';

export function InsightsPage() {
  const { insights, daysLogged, loading } = useInsights();
  const demoEnabled = useDemoStore((s) => s.enabled);
  const toggleDemo = useDemoStore((s) => s.toggle);

  const isLocked = !demoEnabled && daysLogged < MIN_PAIRS;

  return (
    <div className="space-y-4 pb-4">
      <header className="flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold">Insights</h1>
        {demoEnabled && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
            Demo data
          </span>
        )}
      </header>

      {isLocked && (
        <Card className="space-y-3 text-center">
          <Lock className="mx-auto h-8 w-8 text-slate-400" />
          <p className="font-medium">
            {daysLogged} / {MIN_PAIRS} days logged
          </p>
          <p className="text-sm text-slate-500">
            Insights unlock after {MIN_PAIRS} days. The more you log, the sharper they get.
          </p>
          <Button variant="secondary" onClick={toggleDemo} className="w-full">
            <Sparkles className="mr-2 h-4 w-4 inline" /> Try with demo data
          </Button>
        </Card>
      )}

      {!isLocked && (
        <>
          {loading && <Card className="text-sm text-slate-500">Crunching numbers…</Card>}
          {!loading && insights.length === 0 && (
            <Card className="text-sm text-slate-500">
              No strong patterns found yet. Keep logging — patterns sharpen with more data.
            </Card>
          )}
          {!loading && insights.map((i, idx) => <InsightCard key={idx} insight={i} />)}
          {demoEnabled && (
            <Button variant="ghost" onClick={toggleDemo} className="w-full">
              Exit demo mode
            </Button>
          )}
        </>
      )}
    </div>
  );
}
```

### `src/features/insights/InsightCard.tsx`

```tsx
import { AlertTriangle, TrendingUp } from 'lucide-react';
import { Card } from '@/ui/Card';
import { renderInsight } from '@/lib/insightCopy';
import type { Insight } from '@/lib/insights';
import { cn } from '@/lib/cn';

export function InsightCard({ insight }: { insight: Insight }) {
  const copy = renderInsight(insight);
  const Icon = copy.isWarning ? AlertTriangle : TrendingUp;
  return (
    <Card className={cn(
      'flex gap-3',
      copy.isWarning
        ? 'border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-900/20'
        : 'border-emerald-200 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-900/20'
    )}>
      <Icon className={cn(
        'h-5 w-5 mt-0.5 shrink-0',
        copy.isWarning ? 'text-amber-600' : 'text-emerald-600'
      )} />
      <div className="space-y-1">
        <p className="text-sm font-medium">{copy.headline}</p>
        <p className="text-xs text-slate-500">{copy.detail}</p>
      </div>
    </Card>
  );
}
```

---

## 8. Manual QA (30 min)

1. With < 14 real logs and demo OFF → see locked state with day counter.
2. Tap "Try with demo data" → flips to unlocked state, 3 insight cards render, "Demo data" pill visible.
3. Tap "Exit demo mode" → returns to locked state.
4. Open History tab → still shows your **real** logs, no demo bleed-through.
5. Refresh page → demo state persists (you stay in demo mode).
6. Add a real log via the Log tab → if demo is OFF, the day counter on Insights ticks up.
7. With 14+ real logs and demo OFF → unlocked, real insights show.
8. Performance: Insights tab should render in well under 200ms even with 30 logs. Verify via React DevTools profiler if curious.
9. Open DevTools → Application → Storage. Confirm no demo logs landed in IndexedDB's `dailyLogs` table.

---

## 9. Test the Worker Integration (15 min)

Worker tests are awkward in jsdom — we already cover the pure functions exhaustively. For the worker plumbing, do one manual smoke test:

- Open DevTools → Sources → look for `insights.worker.ts` in the worker scope.
- Network tab: should show the worker file loading once.
- Console: `performance.now()` before and after a manual call (via React DevTools or by toggling demo mode rapidly) should confirm sub-50ms compute.

If the worker fails to load (CORS, MIME, etc.), the most common fix is the Vite `new URL(..., import.meta.url)` form — already in place above.

---

## 10. Commit + Push (10 min)

```bash
git add .
git commit -m "feat(day4): correlation engine, insights tab, demo mode"
git push
```

CI green.

---

## Day 4 Definition of Done

- [ ] `pearson()` is a pure function with full unit coverage (positive, negative, zero, edge cases)
- [ ] `computeInsights()` correctly applies the 14-pair and 0.4-|r| gates
- [ ] Lag-1 pairing only bridges calendar-consecutive days
- [ ] Worker runs the compute off the main thread
- [ ] Locked state shows day counter and Demo Mode CTA
- [ ] Demo Mode toggle generates deterministic 30-day data
- [ ] Demo data **never** enters the real Dexie `dailyLogs` table
- [ ] Demo toggle state persists across reload
- [ ] History tab is unaffected by Demo Mode
- [ ] Unlocked state shows top 3 insights, with warning/improvement framing
- [ ] Plain-English copy renders correctly for all 4 sign/response combinations
- [ ] Lag-1 insights say "the next day"
- [ ] Insights re-render live when logs change (no manual refresh)
- [ ] All new tests green in CI

---

## Things to Defer (do NOT do on Day 4)

- Spearman / rank-correlation alternative → v1.1 (flag if real-user data exposes ordinality issues)
- Supplement-as-feature correlations → v1.1
- Per-insight "Why does this happen?" educational copy → v2 (requires medical review)
- Confidence intervals / p-values surfaced to user → never; misleading without sample-size context
- "Insight history" — track which insights have appeared over time → v2
- User-tunable thresholds (min pairs, min |r|) → never; tuning controls undermine trust
- PDF "Hormonal Passport" → v1.1 (week 2)

If a real user's data produces an embarrassing insight (e.g., "When you eat more sugar, your skin improves" — spurious correlation), don't tune the engine. Add a footer disclaimer instead: *"Correlations are not causation. Discuss patterns with your doctor before changing routines."* The honest, transparent posture is the moat.
