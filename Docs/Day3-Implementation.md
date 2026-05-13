# Day 3 — History + Calendar Heatmap

**Goal:** End the day with (a) a History tab showing a month-view calendar heatmap colored by aggregate well-being, (b) a tap-a-day bottom sheet showing that day's full log, and (c) an "Edit this day" flow that routes back to the Daily Log screen pre-filled with the selected date's data.

**Prerequisite:** Days 1–2 complete — Dexie storage, repos, and `LogPage` upsert work for *today*.

**Time budget:** ~8 hours.

---

## 0. Pre-flight (15 min)

- [ ] `git pull && pnpm install`
- [ ] `pnpm dev` runs cleanly
- [ ] `pnpm test:run` is green
- [ ] Seed yourself a few days of test data via DevTools console so the heatmap has something to render:

```js
const { dailyLogRepo } = await import('/src/data/repositories/dailyLogRepo.ts');
const { emptyLevers, emptyResponses } = await import('/src/data/types.ts');
for (const [d, energy] of [
  ['2026-05-08', 8], ['2026-05-10', 4], ['2026-05-11', 6], ['2026-05-13', 9],
]) {
  await dailyLogRepo.upsert(d, emptyLevers(), { ...emptyResponses(), energy });
}
```

---

## 1. Decision: Build vs. Buy the Calendar (10 min — already decided)

We're using **`react-day-picker` v9**. It's:
- ~15 KB gzipped
- Headless-friendly (we control every cell render via `components.DayButton`)
- Has built-in keyboard navigation and ARIA
- Supports month navigation out of the box

We considered `react-calendar-heatmap` (the GitHub-contributions style) but rejected it — the long-strip layout reads poorly on a phone and obscures month boundaries that matter for PCOS cycle context (relevant in v2).

Install:

```bash
pnpm add react-day-picker
```

---

## 2. The Well-Being Score (30 min)

We need one number per day to drive heatmap color intensity. Keep it simple and transparent.

### `src/lib/wellbeing.ts`

```ts
import type { DailyLog, Responses } from '@/data/types';

/**
 * Aggregate well-being score for a day, on a 0..1 scale.
 * Higher = better day. We use this only to drive the heatmap color
 * intensity. It is NOT an insight or a clinical metric.
 *
 * Components (all rescaled to 0..1, then averaged):
 *  + energy (1-10), mood (1-5), skin (1-5)
 *  − brainFog (1-5), cravings (1-5)
 */
export function wellbeingScore(responses: Responses): number {
  const norm = (v: number, min: number, max: number) => (v - min) / (max - min);
  const energy   = norm(responses.energy, 1, 10);
  const mood     = norm(responses.mood, 1, 5);
  const skin     = norm(responses.skin, 1, 5);
  const brainFog = 1 - norm(responses.brainFog, 1, 5); // invert
  const cravings = 1 - norm(responses.cravings, 1, 5); // invert
  return clamp01((energy + mood + skin + brainFog + cravings) / 5);
}

export function scoreFromLog(log: DailyLog): number {
  return wellbeingScore(log.responses);
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
```

### `src/lib/wellbeing.test.ts`

```ts
import { describe, it, expect } from 'vitest';
import { wellbeingScore } from './wellbeing';
import { emptyResponses } from '@/data/types';

describe('wellbeingScore', () => {
  it('returns ~0.5 for neutral defaults', () => {
    expect(wellbeingScore(emptyResponses())).toBeCloseTo(0.5, 1);
  });

  it('returns 1.0 for a maximally-good day', () => {
    expect(wellbeingScore({
      energy: 10, mood: 5, skin: 5, brainFog: 1, cravings: 1,
    })).toBeCloseTo(1.0, 5);
  });

  it('returns 0.0 for a maximally-bad day', () => {
    expect(wellbeingScore({
      energy: 1, mood: 1, skin: 1, brainFog: 5, cravings: 5,
    })).toBeCloseTo(0.0, 5);
  });

  it('inverts brain fog correctly', () => {
    const high = wellbeingScore({ energy: 5, mood: 3, skin: 3, brainFog: 1, cravings: 3 });
    const low  = wellbeingScore({ energy: 5, mood: 3, skin: 3, brainFog: 5, cravings: 3 });
    expect(high).toBeGreaterThan(low);
  });
});
```

Run: `pnpm test:run` — should be 4 new passing tests.

---

## 3. Heatmap Color Scale (15 min)

Map a 0..1 score to a Tailwind class. Five buckets so the eye can distinguish patterns easily on a small screen.

### `src/features/history/heatColor.ts`

```ts
export function heatmapBucket(score: number | undefined): string {
  if (score === undefined) return 'bg-slate-100 dark:bg-slate-800/40';
  if (score < 0.2) return 'bg-rose-200 dark:bg-rose-900/50';
  if (score < 0.4) return 'bg-amber-200 dark:bg-amber-900/50';
  if (score < 0.6) return 'bg-yellow-100 dark:bg-yellow-900/40';
  if (score < 0.8) return 'bg-emerald-200 dark:bg-emerald-900/50';
  return 'bg-emerald-400 dark:bg-emerald-700';
}
```

The empty bucket is intentionally pale — unlogged days should fade into the grid rather than scream at the user.

---

## 4. Month Logs Hook (30 min)

We need an efficient way to fetch all logs for the visible month and index them by date string.

### `src/features/history/useMonthLogs.ts`

```ts
import { useLiveQuery } from 'dexie-react-hooks';
import { dailyLogRepo } from '@/data/repositories/dailyLogRepo';
import { startOfMonth, endOfMonth, format } from 'date-fns';
import type { DailyLog } from '@/data/types';

const toKey = (d: Date) => format(d, 'yyyy-MM-dd');

/**
 * Returns a Map<YYYY-MM-DD, DailyLog> for the month containing `anchor`.
 * Re-renders automatically when the underlying Dexie data changes.
 */
export function useMonthLogs(anchor: Date): Map<string, DailyLog> | undefined {
  return useLiveQuery(async () => {
    const from = toKey(startOfMonth(anchor));
    const to   = toKey(endOfMonth(anchor));
    const logs = await dailyLogRepo.getInRange(from, to);
    return new Map(logs.map((l) => [l.date, l]));
  }, [anchor.getFullYear(), anchor.getMonth()]);
}
```

`useLiveQuery` from `dexie-react-hooks` (installed Day 1) gives us reactivity — when Day 2's Log screen saves, this hook re-fires automatically. No event bus needed.

---

## 5. The History Page (2 hr)

### 5.1 Routing

`src/app/routes.tsx` — replace the History placeholder:

```tsx
import { HistoryPage } from '@/features/history/HistoryPage';
// ...
{ path: 'history', element: <HistoryPage /> },
```

### 5.2 The page

### `src/features/history/HistoryPage.tsx`

```tsx
import { useState } from 'react';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/style.css';
import { format } from 'date-fns';
import { useMonthLogs } from './useMonthLogs';
import { HeatDay } from './HeatDay';
import { DayDetailSheet } from './DayDetailSheet';
import { Legend } from './Legend';

export function HistoryPage() {
  const [month, setMonth] = useState<Date>(new Date());
  const [selected, setSelected] = useState<Date | undefined>();
  const logs = useMonthLogs(month);

  return (
    <div className="space-y-4 pb-4">
      <header className="flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold">History</h1>
        <span className="text-sm text-slate-500">{format(month, 'MMMM yyyy')}</span>
      </header>

      <DayPicker
        mode="single"
        month={month}
        onMonthChange={setMonth}
        selected={selected}
        onSelect={setSelected}
        showOutsideDays
        weekStartsOn={1}
        components={{
          DayButton: (props) => <HeatDay {...props} log={logs?.get(format(props.day.date, 'yyyy-MM-dd'))} />,
        }}
        classNames={{
          months: 'flex flex-col',
          month_caption: 'sr-only', // we render our own caption above
          nav: 'flex justify-between mb-2',
          weekdays: 'grid grid-cols-7 text-xs text-slate-500 mb-1',
          weekday: 'text-center font-medium',
          week: 'grid grid-cols-7 gap-1',
        }}
      />

      <Legend />

      <DayDetailSheet
        date={selected}
        log={selected ? logs?.get(format(selected, 'yyyy-MM-dd')) : undefined}
        onClose={() => setSelected(undefined)}
      />
    </div>
  );
}
```

### 5.3 The custom day cell

### `src/features/history/HeatDay.tsx`

```tsx
import type { ComponentProps } from 'react';
import type { DayButtonProps } from 'react-day-picker';
import { isSameMonth, isToday } from 'date-fns';
import type { DailyLog } from '@/data/types';
import { scoreFromLog } from '@/lib/wellbeing';
import { heatmapBucket } from './heatColor';
import { cn } from '@/lib/cn';

interface Props extends DayButtonProps {
  log: DailyLog | undefined;
}

export function HeatDay({ day, modifiers, log, className, ...rest }: Props & ComponentProps<'button'>) {
  const inMonth = isSameMonth(day.date, day.displayMonth);
  const score = log ? scoreFromLog(log) : undefined;
  return (
    <button
      {...rest}
      className={cn(
        'aspect-square w-full rounded-md text-xs font-medium transition',
        'flex items-center justify-center',
        heatmapBucket(score),
        !inMonth && 'opacity-30',
        isToday(day.date) && 'ring-2 ring-primary ring-offset-1',
        modifiers.selected && 'outline outline-2 outline-primary',
        className
      )}
      aria-label={`${day.date.toDateString()}${log ? ', logged' : ', no entry'}`}
    >
      {day.date.getDate()}
    </button>
  );
}
```

### 5.4 The legend

### `src/features/history/Legend.tsx`

```tsx
const STOPS = [
  { className: 'bg-slate-100 dark:bg-slate-800/40', label: 'No entry' },
  { className: 'bg-rose-200', label: 'Tough day' },
  { className: 'bg-amber-200' },
  { className: 'bg-yellow-100' },
  { className: 'bg-emerald-200' },
  { className: 'bg-emerald-400', label: 'Great day' },
];

export function Legend() {
  return (
    <div className="flex items-center gap-1 text-xs text-slate-500">
      <span>Tough</span>
      {STOPS.map((s, i) => (
        <span key={i} className={`h-3 w-4 rounded ${s.className}`} aria-hidden />
      ))}
      <span>Great</span>
    </div>
  );
}
```

---

## 6. Day Detail Bottom Sheet (1.5 hr)

A native-feeling sheet that slides up from the bottom. We use Radix's Dialog primitive for a11y + focus trapping, styled as a sheet.

```bash
pnpm add @radix-ui/react-dialog
```

### `src/ui/Sheet.tsx`

```tsx
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function Sheet({ open, onOpenChange, title, children, footer }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=open]:fade-in" />
        <Dialog.Content
          className={cn(
            'fixed bottom-0 inset-x-0 z-50 mx-auto max-w-md',
            'rounded-t-2xl border-t bg-white dark:bg-slate-900 dark:border-slate-800',
            'data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom',
            'data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom'
          )}
        >
          <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-slate-300" aria-hidden />
          <div className="flex items-center justify-between p-4">
            <Dialog.Title className="text-base font-semibold">{title}</Dialog.Title>
            <Dialog.Close className="rounded-full p-1 hover:bg-slate-100" aria-label="Close">
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>
          <div className="px-4 pb-4 max-h-[60vh] overflow-y-auto">{children}</div>
          {footer && <div className="border-t p-4 dark:border-slate-800">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

If you don't have `tailwindcss-animate` yet:

```bash
pnpm add -D tailwindcss-animate
```

Add to `tailwind.config.js` plugins: `require('tailwindcss-animate')`.

### `src/features/history/DayDetailSheet.tsx`

```tsx
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Sheet } from '@/ui/Sheet';
import { Button } from '@/ui/Button';
import type { DailyLog } from '@/data/types';
import { LogReadView } from './LogReadView';

interface Props {
  date: Date | undefined;
  log: DailyLog | undefined;
  onClose: () => void;
}

export function DayDetailSheet({ date, log, onClose }: Props) {
  const nav = useNavigate();
  if (!date) return null;

  const dateKey = format(date, 'yyyy-MM-dd');
  const title = format(date, 'EEEE, MMM d');

  return (
    <Sheet
      open={!!date}
      onOpenChange={(o) => { if (!o) onClose(); }}
      title={title}
      footer={
        <Button
          className="w-full"
          onClick={() => nav(`/log/${dateKey}`)}
        >
          {log ? 'Edit this day' : 'Add an entry'}
        </Button>
      }
    >
      {log ? <LogReadView log={log} /> : (
        <p className="py-6 text-center text-sm text-slate-500">No entry for this day.</p>
      )}
    </Sheet>
  );
}
```

### `src/features/history/LogReadView.tsx`

```tsx
import type { DailyLog } from '@/data/types';

const SUGAR_LABEL: Record<string, string> = { none: 'None', some: 'Some', a_lot: 'A lot' };
const EX_LABEL: Record<string, string> = { none: 'None', low: 'Low impact', high: 'High intensity' };

export function LogReadView({ log }: { log: DailyLog }) {
  const { levers: L, responses: R } = log;
  return (
    <div className="space-y-4 text-sm">
      <Section title="Levers">
        <Row label="Sugar" value={SUGAR_LABEL[L.sugar]} />
        <Row label="Caffeine" value={`${L.caffeineCups} ${L.caffeineCups === 1 ? 'cup' : 'cups'}`} />
        <Row label="Stress" value={`${L.stress}/10`} />
        <Row label="Sleep" value={`${L.sleepHours}h (quality ${L.sleepQuality}/5)`} />
        <Row label="Exercise" value={EX_LABEL[L.exercise]} />
        {L.supplements.length > 0 && <Row label="Supplements" value={L.supplements.join(', ')} />}
      </Section>
      <Section title="Responses">
        <Row label="Energy" value={`${R.energy}/10`} />
        <Row label="Skin" value={`${R.skin}/5`} />
        <Row label="Brain fog" value={`${R.brainFog}/5`} />
        <Row label="Cravings" value={`${R.cravings}/5`} />
        <Row label="Mood" value={`${R.mood}/5`} />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h3>
      <dl className="space-y-1">{children}</dl>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
```

---

## 7. Edit-Past-Day Flow (1 hr)

The Day 2 `LogPage` is hard-coded to `todayKey()`. Generalize it to accept a date from the URL.

### 7.1 Add a parameterized route

In `src/app/routes.tsx`:

```tsx
{ index: true, element: <LogPage /> },           // /
{ path: 'log/:date', element: <LogPage /> },     // /log/2026-05-13
```

### 7.2 Refactor `LogPage`

Replace the `const date = todayKey();` line with:

```tsx
import { useParams, useNavigate } from 'react-router-dom';
import { todayKey } from '@/lib/date';
import { format, isValid, parseISO } from 'date-fns';

// inside the component:
const { date: dateParam } = useParams();
const nav = useNavigate();
const today = todayKey();
const date = dateParam ?? today;

// Validate the URL param. If garbage, redirect to today.
useEffect(() => {
  if (dateParam && (!isValid(parseISO(dateParam)) || dateParam > today)) {
    nav('/', { replace: true });
  }
}, [dateParam, today, nav]);

const isEditingPast = date !== today;
```

Update the header so the user knows which day they're editing:

```tsx
<header className="flex items-center justify-between">
  <div>
    <h1 className="text-2xl font-semibold">
      {isEditingPast ? format(parseISO(date), 'EEE, MMM d') : 'Today'}
    </h1>
    {isEditingPast && (
      <button
        onClick={() => nav('/history')}
        className="text-xs text-slate-500 underline"
      >
        ← Back to history
      </button>
    )}
  </div>
  <time className="text-sm text-slate-500">{date}</time>
</header>
```

Also: after a successful save on a past day, route back to History:

```tsx
const onSubmit = handleSubmit(async (values) => {
  await dailyLogRepo.upsert(date, values.levers, values.responses);
  toast.success(isEditingPast ? 'Updated' : 'Logged for today');
  reset(values);
  if (isEditingPast) nav('/history');
});
```

> **Guardrail:** the redirect-if-future-date check prevents users from URL-typing `/log/2030-01-01` and creating ghost data. Past dates are fine.

---

## 8. Manual QA (45 min)

Walk through:

1. Open `/history` with no logs → calendar renders with all cells in the "no entry" bucket.
2. Tap a day with no entry → sheet shows "No entry for this day" with an "Add an entry" button.
3. Tap "Add an entry" → routes to `/log/YYYY-MM-DD`, form is empty defaults, header shows the day name.
4. Save → toast appears, routes back to `/history`, that cell now has color.
5. Tap a logged day → sheet shows read-only summary.
6. Tap "Edit this day" → routes to `/log/YYYY-MM-DD`, form is pre-filled.
7. Change a value, save → cell color updates immediately (thanks to `useLiveQuery`).
8. Navigate to previous/next month using DayPicker's nav → other months load.
9. URL-type `/log/2030-12-31` → redirects to `/` (today).
10. URL-type `/log/banana` → redirects to `/`.

**Visual gut-check:** does the heatmap *look* like a heatmap on a small phone width (375px)? If cells are too tiny or letters overflow, tighten the `gap-1` in `week` or shrink the day-of-week labels.

---

## 9. Component Test (20 min)

One integration test to catch regressions.

### `src/features/history/HistoryPage.test.tsx`

```tsx
import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { HistoryPage } from './HistoryPage';
import { db } from '@/data/db';
import { dailyLogRepo } from '@/data/repositories/dailyLogRepo';
import { emptyLevers, emptyResponses } from '@/data/types';

beforeEach(async () => { await db.dailyLogs.clear(); });

describe('HistoryPage', () => {
  it('renders a colored cell for a logged day', async () => {
    const today = new Date().toISOString().slice(0, 10);
    await dailyLogRepo.upsert(today, emptyLevers(), { ...emptyResponses(), energy: 10, mood: 5 });

    render(<MemoryRouter><HistoryPage /></MemoryRouter>);

    await waitFor(() => {
      const todayBtn = screen.getByLabelText(new RegExp(today.slice(-2) + ', logged'));
      expect(todayBtn.className).toMatch(/emerald/);
    });
  });

  it('opens detail sheet when a logged day is tapped', async () => {
    const user = userEvent.setup();
    const today = new Date().toISOString().slice(0, 10);
    await dailyLogRepo.upsert(today, emptyLevers(), emptyResponses());

    render(<MemoryRouter><HistoryPage /></MemoryRouter>);
    const todayBtn = await screen.findByLabelText(/, logged/);
    await user.click(todayBtn);

    expect(await screen.findByText(/Edit this day/)).toBeInTheDocument();
  });
});
```

Install if missing: `pnpm add -D @testing-library/user-event`.

Run: `pnpm test:run`.

---

## 10. Commit + Push (10 min)

```bash
git add .
git commit -m "feat(day3): history calendar heatmap, day detail sheet, edit past days"
git push
```

CI green.

---

## Day 3 Definition of Done

- [ ] `/history` renders a month-view calendar
- [ ] Logged days are color-coded by well-being score
- [ ] Tap-a-day opens a bottom sheet with read-only summary
- [ ] Empty-state sheet offers "Add an entry"
- [ ] Logged-state sheet offers "Edit this day"
- [ ] Editing routes to `/log/:date` with the form pre-filled
- [ ] Future dates in URL redirect to today (not silently accepted)
- [ ] Invalid dates in URL redirect to today
- [ ] After saving a past day, user lands back on History
- [ ] Heatmap updates live (no manual refresh) after a save
- [ ] Month nav forward/back works
- [ ] Today's cell has a visible ring
- [ ] Legend visible and accurate
- [ ] Manual phone-width visual check passes
- [ ] Tests green in CI

---

## Things to Defer (do NOT do on Day 3)

- Year-view or scrollable multi-month → never (out of scope for v1)
- Per-symptom heatmap (e.g. "show me just stress") → v2
- Insights / correlations → Day 4
- Streak counter visual on the calendar → Day 5 P1
- Cycle-phase overlay → v2

If a day "feels" wrong because of an outlier (e.g. one bad-skin day tanking the color), resist tuning the well-being formula today. Note it, ship it, revisit after real users have data.
