# Day 8 — Insights UX & Transparency

**Goal:** Make the Insights tab one users actually *trust*. End the day with (a) calibrated strength language (weak/clear/strong) replacing the raw % as the primary signal on cards, (b) a "How this works" methodology sheet reachable from the tab header, (c) a per-insight drill-down that shows the underlying paired data so users can *see* the math instead of being told to trust it, (d) a redesigned locked state with a progress ring and bucket-specific microcopy, (e) Demo Mode that's visually unmistakable, (f) real skeleton loading and a working Retry on error, and (g) a first-visit primer so the engine stops being a black box.

**Prerequisite:** Day 7 complete — production is live; v1.0 is in real users' hands. The Day 4 engine, Day 5 debug log + Settings, and Day 6 QA passes are all in.

**Time budget:** ~8 hours. Sections 8–10 are explicitly P1 (drop if needed).

---

## Why this day exists

Insights is the USP. Day 4 built the engine; Days 5–7 shipped it. But the cards as they stand — *"When you feel more stressed, your brain fog gets worse. 60% correlation, based on 18 days of data."* — raise more questions than they answer:

- Is 60% high, or is that a coin flip?
- Where did that number come from?
- Why this pair and not others?
- Are 18 days really enough?

Trust isn't a feature you bolt on later. Day 8 closes the gap between the engine being **correct** and users **believing** it's correct. We don't add new patterns, new data sources, or new computations — we make what's already there legible.

> **Heuristic for the day:** if a user couldn't explain *how* an insight was produced after one session with the app, the UX has failed, even if the math hasn't.

---

## 0. Pre-flight (10 min)

- [ ] `git pull && pnpm install`
- [ ] `pnpm test:run` green
- [ ] Production reachable at `pmosync.aioverflow.in`
- [ ] Re-skim [Day 4](./Day4-Implementation.md) §3 — `Insight`, `MIN_PAIRS`, `MIN_R_ABS`, the lag-pairing rule. You'll surface all of these to the UI today.

---

## 1. Strength taxonomy (45 min)

Front-loading the percentage is hostile to non-statisticians. Replace the headline number with calibrated bands. The raw `r` stays — for the curious — but it becomes parenthetical, not the lead.

### `src/lib/insightStrength.ts`

```ts
import type { Insight } from './insights';

export type Strength = 'weak' | 'moderate' | 'strong';

// Cohen-style cutoffs, deliberately conservative. Anything below 0.4 is
// already filtered out by the engine's MIN_R_ABS gate, so 'weak' here
// means "we'd show it but you should treat it lightly".
export function strengthOf(i: Insight): Strength {
  const r = Math.abs(i.r);
  if (r >= 0.7) return 'strong';
  if (r >= 0.55) return 'moderate';
  return 'weak';
}

export const STRENGTH_LABEL: Record<Strength, string> = {
  weak: 'a weak pattern',
  moderate: 'a clear pattern',
  strong: 'a strong pattern',
};
```

### Update `insightCopy.ts`

```ts
// detail goes from:
//   `${pct}% correlation, based on ${i.n} days of data.`
// to:
const strength = strengthOf(i);
const detail = `${capitalize(STRENGTH_LABEL[strength])} across ${i.n} days. (r = ${i.r.toFixed(2)})`;
```

Surface `strength` on the returned `InsightCopy` so the card can use it (e.g., a small badge). Update the existing `insightCopy.test.ts` assertions; add a `strengthOf` test for the bucket boundaries.

> **Don't be tempted to round 0.42 up to "60-something %".** A signed r of 0.42 across 14 days *is* noisy — labeling it "weak" is honest, and honesty is the moat.

---

## 2. "How this works" methodology sheet (1 hr)

One screen, three sections, opened from a small `(i)` button in the page header. No new dependency — reuse `src/ui/Sheet.tsx`.

### `src/features/insights/HowItWorksSheet.tsx`

Three sections, in order:

1. **What we do** — "We look at the last 30 days of your logs and check whether each lifestyle factor (a *lever*) tracks with each symptom (a *response*)."
2. **The math** — "Pearson correlation (r), a single number between −1 and +1. We try same-day and next-day pairings and keep the stronger one. We require at least **14 days** of data and **|r| ≥ 0.4** before we'll surface an insight. We show the top 3."
3. **What this isn't** — "Correlation is not causation. Sugar and exercise levels are coded as 0/1/2 (none/some/a lot) — a pragmatic shortcut, not a precise scale. Supplements aren't included yet. Talk to your doctor before changing routines."

Wire-up: in `InsightsPage.tsx`, add an `<InfoButton />` next to the title; track `open` with `useState`. The sheet must be reachable from **both** the locked and unlocked states (locked-state link below — §4).

---

## 3. Per-insight "Show your work" drill-down (1.5 hr)

The single biggest trust-builder: tap an insight card, see the actual paired data points the engine used. The math becomes inspectable.

### 3.1 Engine: expose the underlying pairs

Add to `src/lib/insights.ts`, alongside `computeInsights`:

```ts
export interface InsightDetail extends Insight {
  pairs: Array<{ date: string; x: number; y: number }>;
  dateRange: { from: string; to: string };
}

export function explainInsight(days: FeatureDay[], i: Insight): InsightDetail {
  // re-run the exact same paired() logic for the chosen lever/response/lag
  // and zip in the date for each pair so the UI can render them
}
```

Cheap (it's the same loop), and it keeps the "what got compared" answer in one place.

### 3.2 Worker

Expose `explain` on the Comlink API in `src/workers/insights.worker.ts`. Same shape as `compute`.

### 3.3 UI: `src/features/insights/InsightDetailSheet.tsx`

Layout, top to bottom:

- The headline (echo of the card).
- One sentence framing: *"Here are the [N] days we compared."* Use the lever's label as the x-axis caption and the response's label as the y-axis caption.
- A tiny **hand-rolled SVG scatter plot** — ~30 dots, no chart library. Each dot has a `<title>` with date + values for the screen reader and the hover.
- A small footer row: `r = 0.62 · same-day pairing · 18 days · May 1 → May 18`.
- For lag-1 insights, clarify the framing: *"today's stress vs tomorrow's brain fog"*.
- A "How is this calculated?" link that opens the §2 sheet.

> **Why no chart library?** Adding Recharts (~100 KB gzip) for one scatter is bad value. ~50 LOC of SVG keeps the bundle lean and the code legible. Defer chart libs to a future day where we have ≥2 chart needs.

### 3.4 Wiring

- `InsightCard` becomes a `<button>` (semantic, focusable).
- The page tracks `selected: Insight | undefined`.
- A new `useInsightDetail(insight)` hook calls `worker.explain(days, insight)` and returns `InsightDetail | null` (loading state included).

---

## 4. Locked-state redesign (45 min)

The current locked card reads "3 / 14 days logged". Functional, flat. Replace with:

- A circular SVG **progress ring** (one component, ~30 LOC, no dep). Filled to `daysLogged / MIN_PAIRS`.
- The day count in the centre, weight-bold.
- Microcopy that varies by bucket — small touch, big perceived warmth:
  - **0–3 days:** "Just getting started."
  - **4–9:** "Patterns are forming. Keep going."
  - **10–13:** "Almost there — [X] more days."
- The Demo CTA stays as-is.
- Add a one-line link below the CTA: **"Why 14 days?"** → opens the methodology sheet from §2.

---

## 5. Empty + error states with Retry (30 min)

### Empty state ("no strong patterns")

Current copy is correct but uninformative — users assume the app is broken. Reframe with the three actual reasons, in order of likelihood:

> **No strong patterns yet.** This usually means one of:
> - Your routines are stable — boring is good.
> - You haven't yet logged enough *varied* days for a pattern to show.
> - Any links are weaker than our 0.4 threshold.

If the user isn't already in Demo Mode, append a quiet inline link: *"See what an unlocked Insights tab looks like →"* (toggles demo).

### Error state

The error card already exists (added post Day 4). Improve:

- Add a **"Try again"** button. Implement by bumping a `retryCount` in `useInsights` that the effect depends on; on click, clear `errorKey` and re-fire.
- Add a subtle line: *"If this keeps happening, share your debug log from Settings → Debug Log."* (Day 5 infra.)

---

## 6. Skeleton loading (20 min)

Replace `<Card>Crunching numbers…</Card>` with **three** `<InsightCardSkeleton />` placeholders that match the real card geometry (icon block + two text rows). `animate-pulse` via Tailwind. Total compute is sub-50 ms, so the skeleton flashes briefly — but the card-shaped flash is *much* more reassuring than a "Crunching…" string that suggests something might be stuck.

---

## 7. Demo Mode: clearer separation (30 min)

Today the only signal is a small amber pill. Make it impossible to confuse demo data with real data:

- A page-wide thin top border (`bg-amber-400`, `h-0.5`, full-bleed) when demo is on.
- The "Demo data" pill stays.
- Promote the footer disclaimer to a real banner in demo mode: *"These insights are based on simulated data, not your own."*
- Bump "Exit demo mode" from `variant="ghost"` to `variant="secondary"` so it's harder to miss.
- Sanity check (already true from Day 4): History stays pointed at the real Dexie table — never bleed demo data anywhere except the Insights pipeline.

---

## 8. First-visit primer (P1, 45 min)

A one-time, dismissable overlay shown the first time a user opens `/insights`. Track with a `seenInsightsIntro: true` row in `settingsRepo` (Day 1 infra).

Three short slides:

1. *"We look at your last 30 days of logs."*
2. *"We surface the 3 strongest patterns — both helpful and harmful."*
3. *"Tap any card to see the math behind it."*

Final slide has a "Got it" button → write the flag → never shown again.

If you're tight on time, skip the slides and ship a single static "How this works →" tip card pinned above the locked-state card on first visit. The methodology sheet from §2 is the must-have; this is the polish on top.

---

## 9. Accessibility + dark mode pass (P1, 30 min)

- Insight cards: warning vs improvement is **color-only** today. Add `aria-label` on the icon (`"warning"` / `"positive pattern"`) and a tiny non-color glyph difference (already there with the icon swap, but verify in monochrome).
- Amber/emerald palettes — re-check contrast on dark theme. If anything fails AA on body text, lift the text to `text-text` and let the tint provide the affordance.
- Methodology + detail sheets: confirm focus trap, Esc closes (Day 1 `Sheet.tsx` should already handle this — verify, don't assume).
- Detail-sheet SVG scatter: per-dot `<title>` for VoiceOver/TalkBack.
- Locked-state progress ring: `role="img"` + `aria-label="3 of 14 days logged"`.

---

## 10. Tests (P1, 45 min)

- `insightStrength.test.ts` — bucket boundaries (`r=0.40` → weak, `r=0.55` → moderate, `r=0.70` → strong; sign-insensitive).
- `insightCopy.test.ts` — assert the new `(r = 0.NN)` detail format and that `strength` is exposed.
- `insights.test.ts` — a test for `explainInsight()` asserting `pairs.length === insight.n` and that lag-1 detail dates are `lever date + 1`.
- A small RTL test for `InsightDetailSheet`: renders the headline, renders `n` dots, link to methodology is reachable.

Existing tests survive a copy refactor — only assertion strings change.

---

## 11. Manual QA (15 min)

1. With < 14 real logs: locked state shows the progress ring filled to the right fraction; microcopy matches the bucket.
2. Tap **"Why 14 days?"** → methodology sheet opens.
3. Tap the `(i)` in the header from any state → same sheet.
4. With ≥ 14 logs (or in Demo Mode): tap a card → detail sheet shows `n` dots that match the card's day count.
5. Open a lag-1 insight → header reads *"today's X vs tomorrow's Y"*.
6. Demo Mode: top border visible, disclaimer banner visible, History tab still shows your real logs (DevTools → IndexedDB confirms no demo rows landed).
7. Force a worker error (throw in `compute` temporarily) → error card with **Try again** → recovery works.
8. Skeleton: hard reload `/insights`, observe the three pulsing card-shaped placeholders.
9. Dark mode: every card readable; focus rings visible on the new buttons + sheets.
10. Screen reader pass: VoiceOver/TalkBack reads warning vs improvement labels; methodology sheet headings nav cleanly.
11. First-visit primer: appears once on a fresh profile; doesn't reappear after "Got it".

---

## 12. Commit + Push

```bash
git add .
git commit -m "feat(day8): insights ux & transparency — strength bands, methodology sheet, detail drill-down"
git push
```

CI green. Tag the deploy as `v1.1.0` if shipping straight to production; otherwise hold on a staging preview for 24 h of self-use before promoting.

---

## Day 8 Definition of Done

- [ ] Strength bands (weak/moderate/strong) are the headline; raw r is parenthetical
- [ ] `(i)` button in the header opens the methodology sheet
- [ ] Methodology sheet covers: what we do, the math, what this isn't
- [ ] Tapping any insight card opens a detail sheet with a real SVG scatter of paired data
- [ ] Lag-1 detail copy says "today's X vs tomorrow's Y"
- [ ] Locked state uses a progress ring with bucket-specific microcopy and a "Why 14 days?" link
- [ ] Empty state explains the three actual reasons no insights show
- [ ] Error state has a working Retry and points to the debug log
- [ ] Three card-shaped skeletons replace "Crunching numbers…"
- [ ] Demo Mode is unmistakable (top border + escalated disclaimer)
- [ ] Cards have non-color cues for warning vs improvement
- [ ] First-visit primer (or fallback inline tip) — shown once
- [ ] All existing + new tests green; `pnpm lint`, `tsc -b`, `pnpm build` clean

---

## Things to Defer (do NOT do on Day 8)

- **Insight history / "what changed since last week"** → v1.2. Needs a stable `computeRunId` and a small history table; meaningful UX requires ≥ 4 weeks of usage data per user anyway.
- **Save / dismiss insights** ("I already know this") → v1.2. Open question: do dismissed insights re-appear if they strengthen? Don't ship without an answer.
- **p-values, confidence intervals** surfaced to users → never. Misleading without sample-size literacy.
- **Spearman / rank-correlation alternative** → v1.2 if real-user feedback exposes ordinality issues.
- **Supplement-as-feature correlations** → separate v1.1 scope; needs its own UX for picking which tag becomes a feature.
- **Real charting library (Recharts, Visx, etc.)** → defer until ≥ 2 chart needs in the app. The hand-rolled scatter is fine.
- **"Insight of the day" notification** → v1.2. Only meaningful with sustained usage signal.
- **Letting users tune `MIN_PAIRS` or `MIN_R_ABS`** → never. Tuning controls undermine trust; the gates are the trust contract.

If a user reads the methodology sheet and disagrees with our choices — that's a *feature*, not a bug. The honest, transparent posture remains the moat.
