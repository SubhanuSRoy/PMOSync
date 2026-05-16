# Day 6 — QA, Content, Deploy to Staging

**Goal:** End the day with (a) the app QA'd on real Android + iOS devices including a low-end phone, (b) all public-facing content written — medical disclaimer, privacy policy, README, (c) the Netlify site building from `main` and serving at `pmosync.aioverflow.in`, and (d) a tester smoke-test round completed with critical bugs triaged.

**Prerequisite:** Day 5 complete — feature-complete app, Lighthouse PWA ≥ 95.

**Time budget:** ~8 hours.

---

## 0. Pre-flight (15 min)

- [ ] `git pull && pnpm install`
- [ ] `pnpm test:run` green
- [ ] `pnpm build` succeeds with no warnings worth caring about
- [ ] Have on hand: one mid/high-end Android phone, one iPhone, and ideally one low-end/old Android (or use Chrome DevTools CPU throttling as a fallback)

---

## 1. In-App Legal Content (1.5 hr)

Two routes, rendered inside the app (not external pages). They must be reachable **before** install and from Settings.

### 1.1 Routing

These live **outside** `AppShell` (no bottom tab bar) but are linkable from within it.

```tsx
// src/app/routes.tsx
import { DisclaimerPage } from '@/features/legal/DisclaimerPage';
import { PrivacyPolicyPage } from '@/features/legal/PrivacyPolicyPage';

{ path: '/disclaimer', element: <DisclaimerPage /> },
{ path: '/privacy', element: <PrivacyPolicyPage /> },
```

### 1.2 Medical disclaimer

### `src/features/legal/DisclaimerPage.tsx`

Content to include (write in plain language, ~250 words):

- PMOSync is a **wellness journal**, not a medical device.
- It does **not** diagnose, treat, cure, or prevent any condition.
- Correlations shown are **statistical associations, not causation**. A pattern in your data is a conversation starter for your doctor, not a treatment plan.
- Always consult a qualified healthcare professional before changing diet, exercise, medication, or supplements.
- If you are experiencing a medical emergency, contact emergency services.
- The app's calculations run on a 30-day window with a minimum sample size; small datasets can show misleading patterns.

Include a back link to wherever the user came from (`useNavigate(-1)`).

> **Why this matters for launch:** Google Play (if you do the TWA wrapper in week 2) and general app-store policy scrutinize health apps. Even as a pure PWA, this disclaimer is your good-faith posture. Never use the words "diagnose," "treat," "cure," or "medical advice as a service" in marketing copy.

### 1.3 Privacy policy

### `src/features/legal/PrivacyPolicyPage.tsx`

Content to include (~200 words — short *because* there's almost nothing to disclose):

- **What we collect:** Nothing. PMOSync has no servers, no accounts, no analytics.
- **Where your data lives:** In your browser's local storage (IndexedDB) on this device only.
- **What leaves your device:** Nothing, ever. No network requests are made after the app loads. You can verify this in your browser's developer tools.
- **Third parties:** None. No trackers, no ad SDKs, no crash-reporting services.
- **Your control:** Export your data as JSON or delete it entirely, anytime, from Settings.
- **Data loss caveat:** Because data is local-only, clearing your browser data or uninstalling will erase your logs. Export regularly.
- **Open source:** The full source is at github.com/aioverflow/pmosync — audit it yourself.
- **Contact:** A GitHub issues link.
- **Effective date.**

### 1.4 First-run disclaimer banner

A one-time dismissible banner on first app open (store the dismissal in `settings`):

```tsx
// shown in AppShell, above <Outlet/>, until dismissed
"PMOSync is a wellness journal, not medical advice. [Learn more] [Got it]"
```

---

## 2. README + Repo Hygiene (1 hr)

The repo goes public on Day 7, but write the content now.

### `README.md`

Sections:
- **What is PMOSync** — one paragraph, the vision line from the PRD.
- **Screenshots** — 2–3 (Log, History, Insights). Add after Day-6 device screenshots exist.
- **Privacy** — "no servers, no accounts, all data local" — link the privacy policy.
- **Tech stack** — Vite + React + TS, Dexie, vite-plugin-pwa. One line each.
- **Run locally** — `pnpm install && pnpm dev`.
- **Run tests** — `pnpm test`.
- **Build** — `pnpm build && pnpm preview`.
- **Deploy** — auto-deploys to Netlify on push to `main`.
- **Contributing** — link to `CONTRIBUTING.md` (stub it today, flesh out Day 7).
- **License** — MIT.

### Other repo files (stub today, finalize Day 7)

- `LICENSE` — MIT, copyright AIOverflow, 2026.
- `CONTRIBUTING.md` — stub.
- `.github/ISSUE_TEMPLATE/bug_report.md` — include a "paste your Debug log here" field.

---

## 3. Netlify Production Wiring (45 min)

If you did the optional Day-1 Netlify setup, most of this is done — just verify. If you deferred it, do it now.

1. Netlify → site → **Build settings**:
   - Build command: `pnpm build`
   - Publish directory: `dist`
   - Node version: pin to 20 via a `.nvmrc` file or `NODE_VERSION` env var.
2. **Environment:** none needed (zero-backend app). Confirm there are no stray env vars.
3. Trigger a deploy from `main`. Watch the build log — it should run `pnpm build` and publish `dist/`.
4. **Custom domain:** confirm `pmosync.aioverflow.in` is attached, HTTPS cert issued (green lock).
5. **Headers:** add a `public/_headers` file for CSP and caching:

```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; worker-src 'self'; manifest-src 'self'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/sw.js
  Cache-Control: no-cache
```

> **CSP note:** `style-src 'unsafe-inline'` is needed because Tailwind and Radix inject inline styles. `script-src 'self'` (no `unsafe-inline`) is the important one — it's what enforces "zero third-party scripts." Verify after deploy that the console shows no CSP violations.

6. Add a `public/_redirects` file for SPA routing:

```
/*  /index.html  200
```

7. Redeploy. Visit `https://pmosync.aioverflow.in` — the live app loads.

---

## 4. Device QA Matrix (2.5 hr)

This is the heart of Day 6. Test on **real devices**, not just the emulator.

### 4.1 Android Chrome (mid/high-end) — ~45 min

- [ ] App loads at the production URL over HTTPS
- [ ] Install card appears; "Add to Home Screen" works; icon lands on home screen
- [ ] Opens in standalone mode (no browser chrome)
- [ ] Onboarding → all 3 screens, struggle picker caps at 3
- [ ] Daily log → all controls usable with a thumb; save works; toast shows
- [ ] **Offline test:** enable airplane mode, cold-launch the installed app → loads fully, logging still works
- [ ] History heatmap renders; tap-a-day sheet works; edit-past-day works
- [ ] Insights: locked state → demo toggle → 3 insight cards
- [ ] Settings: export downloads a file; delete-all resets
- [ ] Reminder permission prompt works (if P1 shipped)
- [ ] Rotate device — layout holds (we're portrait-locked in the manifest, but check anyway)

### 4.2 iOS Safari — ~45 min

- [ ] App loads at production URL
- [ ] Install card shows **iOS-specific** Share → Add to Home Screen instructions
- [ ] Manually install via Share sheet → icon on home screen, `apple-touch-icon` is correct
- [ ] Opens in standalone mode (no Safari chrome)
- [ ] **Offline test:** airplane mode, cold-launch → loads fully
- [ ] Full feature pass: onboarding, log, history, insights, settings
- [ ] Safe-area: bottom tab bar sits above the home indicator, not under it
- [ ] Bottom sheet (day detail) animates and is dismissible
- [ ] No reminder prompt (correctly suppressed on iOS); in-app nudge appears instead if implemented
- [ ] IndexedDB persists across app close/reopen

### 4.3 Low-end / old Android — ~30 min

(Real device preferred; fallback: DevTools → 6× CPU throttle + "Slow 4G".)

- [ ] First load completes in a reasonable time (< 4s on throttled)
- [ ] Scrolling the Daily Log form is smooth
- [ ] Calendar heatmap doesn't jank on month-change
- [ ] Insights compute doesn't freeze the UI (Web Worker doing its job)
- [ ] No layout breakage at small viewport widths (320px)

### 4.4 Desktop Chrome — ~15 min

- [ ] Installable as a desktop PWA
- [ ] Layout is centered and capped at `max-w-md` (doesn't stretch ugly on wide screens)
- [ ] Keyboard navigation works through onboarding and the log form

### 4.5 Log every bug

Keep a running list (a scratch file or GitHub issues). Tag each: **blocker / major / minor / cosmetic**. Only blockers and majors get fixed before Day 7.

---

## 5. Play Store Listing Prep (45 min — optional, for week-2 TWA)

Even though Day-7 launch is PWA-only, draft these now while the app is fresh — you'll want them for the week-2 TWA wrapper:

- **Short description** (80 chars): e.g. "Find the lifestyle patterns behind your PCOS. Private, offline, open-source."
- **Full description** (~500 words): problem → how it works → privacy → open source. No "diagnose/treat/cure."
- **Screenshots:** capture clean ones from the Day-6 device testing — Log, History (with demo-ish data), Insights. Use a device frame.
- **Feature graphic** (1024×500): simple, on-brand.
- Save all into a `store-assets/` folder (gitignored or in a separate drive — your call).

If you're short on time, this whole section moves to week 2. It is **not** a Day-7 blocker.

---

## 6. Deploy to Staging + Tester Round (1 hr)

"Staging" for a Netlify SPA = a **deploy preview** or a branch deploy. Use a branch:

```bash
git checkout -b staging
git push -u origin staging
```

Netlify auto-builds a preview URL for the branch. Share that URL with 5–10 testers (friends, colleagues, ideally 1–2 actual PCOS-community contacts).

**Give testers a script:**
1. Open the link on your phone, install it.
2. Complete onboarding.
3. Log a day.
4. Turn on airplane mode, reopen — does it work?
5. Try demo mode in Insights.
6. Anything confusing, ugly, or broken — screenshot it.

Collect feedback in one place. **Triage within the day:** blockers and majors get fixed and pushed; minors go to a `v1.1` GitHub milestone.

---

## 7. Fix Blockers + Majors (remainder of day)

Work the triaged list. After each fix:

```bash
git add . && git commit -m "fix(day6): <what>"
git push  # updates the staging branch preview
```

Re-test the specific flow on the relevant device. Don't batch — verify each fix.

---

## 8. End-of-Day Merge to Main (15 min)

Once blockers/majors are clear and the staging branch is solid:

```bash
git checkout main
git merge staging
git push
```

Netlify rebuilds `main` → production. Do a final smoke check on `https://pmosync.aioverflow.in`.

> Production technically goes "live" here, but Day 7 is the deliberate launch — final verification, repo publish, and the soft-launch share. Don't announce yet.

---

## Day 6 Definition of Done

- [ ] Medical disclaimer page written and reachable (`/disclaimer`)
- [ ] Privacy policy page written and reachable (`/privacy`)
- [ ] First-run disclaimer banner implemented
- [ ] README written; LICENSE + CONTRIBUTING + issue template stubbed
- [ ] Netlify builds from `main`, serves at `pmosync.aioverflow.in` over HTTPS
- [ ] `_headers` (CSP) and `_redirects` (SPA) in place; no CSP violations in console
- [ ] QA pass complete: Android Chrome, iOS Safari, low-end Android, desktop
- [ ] Offline mode verified on both Android and iOS real devices
- [ ] All bugs logged and triaged (blocker/major/minor/cosmetic)
- [ ] All **blockers and majors** fixed and re-verified
- [ ] Tester round done; feedback collected; minors filed to v1.1 milestone
- [ ] `staging` merged to `main`; production smoke-checked
- [ ] (Optional) Play Store listing assets drafted into `store-assets/`

---

## Things to Defer (do NOT do on Day 6)

- TWA / Bubblewrap Play Store wrapper → week 2
- Fixing minor/cosmetic bugs → v1.1 milestone
- PDF export → v1.1
- Public announcement / soft launch → Day 7
- Making the GitHub repo public → Day 7
- Marketing site / landing page → out of scope for v1 (the app *is* the landing page)

If device QA uncovers a blocker you can't fix in a day (e.g. a fundamental iOS Safari IndexedDB issue), that's a launch-date conversation — flag it immediately rather than pushing a broken build to Day 7. A one-day slip is cheaper than a 2-star launch.
