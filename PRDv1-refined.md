# PRD v1: PMOSync — PCOS/PMOS Correlation Engine (Installable PWA)

**Owner:** AIOverflow
**Target launch:** Public URL + "Install to Home Screen" PWA — within 7 days
**Platform:** Progressive Web App (offline-first, installable on Android & iOS)
**Optional add-on:** Trusted Web Activity (TWA) wrapper for Play Store listing — week 2
**License:** Open Source (MIT)

---

## 1. Vision & Positioning

Empower individuals with PCOS/PMOS to discover hidden links between **lifestyle levers** (sleep, sugar, stress, exercise) and **symptom responses** (energy, acne, mood, brain fog) through **local, privacy-first correlation analysis** — delivered as an installable, offline-capable web app that needs no app store and never sees a server after first load.

**Tagline:** *"Your symptoms aren't random. Find the pattern."*

**What we are NOT (in v1):**
- Not a period tracker (cycle overlay comes in v2)
- Not a medical diagnostic tool (disclaimer required)
- Not a community/social app
- Not cloud-synced (intentional — privacy is the moat)

---

## 2. Why PWA Over Native?

| Dimension | PWA Win |
|---|---|
| **Time-to-launch** | No store review queue. Push to URL, users use it instantly. |
| **Privacy story** | Everything in IndexedDB. No backend, no analytics SDKs, no SDK supply chain. |
| **Offline** | Service worker caches the shell; app works on the subway, in airplane mode, after the first load. |
| **Updates** | New version is live on next page load. No app-store resubmission for hotfixes. |
| **Install UX** | Android Chrome prompts "Add to Home Screen" automatically. iOS Safari requires manual Share → Add to Home Screen (we'll guide users). |
| **Cost** | $0 hosting on Netlify free tier. |
| **Open source** | Web stack has the lowest barrier for external contributors. |

**Trade-offs we accept:**
- iOS install is a 3-tap manual flow (no auto-prompt). We mitigate with an in-app instruction card on first iOS visit.
- No background sync / no push notifications on iOS PWA (Safari supports push since iOS 16.4 but only after install). Daily reminders use **Notification API + scheduled service-worker timers** on Android; on iOS we fall back to a gentle in-app nudge.
- No Play Store presence on Day 7 (added in week 2 via TWA wrapper if desired).

---

## 3. Problem Statement

A standard PCOS consultation lasts 12–15 minutes. Patients are told "manage your lifestyle" but given no tool to **prove which lifestyle factor moves which symptom for *their* body**. Existing apps track menstruation, not metabolic cause-and-effect.

**The gap PMOSync fills:** A pocket-sized "data detective" that runs correlations on the user's own daily logs and surfaces actionable, personalized insights — without sending a single byte to a server.

---

## 4. Target Audience (v1)

| Segment | Need | v1 Priority |
|---|---|---|
| Diagnosed PCOS women, 20–40, smartphone-native | Self-management beyond "just take metformin" | **P0** |
| Suspected/undiagnosed, pre-diagnosis | Build evidence to take to a doctor | **P0** |
| Endocrinologists / gynaecologists | Patient-reported objective data | P2 (via PDF export, v1.1) |

---

## 5. Success Metrics (First 30 Days Post-Launch)

| Metric | Target |
|---|---|
| Unique installs (Add to Home Screen) | 300 |
| Day-7 retention (returning installed users) | ≥ 30% |
| Users completing 14 days of logs (insight unlock) | ≥ 15% of installs |
| Average daily log time | ≤ 60 seconds |
| Lighthouse PWA score | ≥ 95 |
| First Contentful Paint (4G, mid-tier Android) | < 2.0 s |

---

## 6. MVP Feature Scope (v1.0 — what ships in 7 days)

### P0 — Must ship
1. **Onboarding (3 screens):** Welcome → Pick Top 3 struggles (Weight, Fatigue, Acne, Mood, Brain Fog, Cravings, Hirsutism, Sleep) → Privacy promise + "Install to Home Screen" prompt (platform-aware: native prompt on Android, instructions on iOS).
2. **Daily Log screen:** Single-screen, tabbed Levers/Responses, all inputs visible in one scroll. Target: log full day in ≤ 60 seconds.
   - **Levers:** Sugar (none/some/a lot), Caffeine (cups), Stress (1–10 slider), Sleep hours + quality (1–5), Exercise type (none/low/high), Supplements (multi-select).
   - **Responses:** Energy (1–10), Skin (1–5), Brain fog (1–5), Cravings (1–5), Mood (1–5).
3. **Local-only storage:** **IndexedDB** via Dexie.js (typed, indexed, ergonomic).
4. **Offline-first:** Service worker caches the app shell + assets; full offline use after first load.
5. **History tab:** Calendar heatmap + tap-a-day to view/edit that day's log.
6. **Insights tab (locked until 14 logs):** Top 3 correlations as plain-English cards.
7. **Settings:** Export raw data as JSON, Delete all data, About + GitHub link.
8. **Installable manifest:** Custom icon, splash screen, standalone display mode.
9. **Demo data toggle:** "See what insights look like with sample data" — loads 30 days of seeded data so first-time users hit the *aha* on Day 1, not Day 14.
10. **Zero telemetry:** No crash reporting SDK, no analytics, no third-party scripts. Errors logged to local console only; users can copy/paste from Settings → "Debug log" if they choose to file an issue.

### P1 — Ship if time permits (Day 6–7)
- Local daily reminder via Notification API (Android only; iOS shows an in-app reminder instead).
- Streak counter.

### P2 — Defer to v1.1 / v2
- PDF "Hormonal Passport" export (v1.1, week 2) — generate client-side with `jspdf`.
- TWA / Play Store wrapper via Bubblewrap (week 2).
- Cycle phase overlay (v2).
- Apple Health / Google Fit / CSV import (v2).
- iOS push notifications post-install (v2).

---

## 7. Correlation Engine (Statistical Layer)

**Method:** Pearson correlation coefficient (r) on a **rolling 30-day window**, computed locally in the browser.

```
r = Σ((xᵢ − x̄)(yᵢ − ȳ)) / √(Σ(xᵢ − x̄)² × Σ(yᵢ − ȳ)²)
```

**Lag handling:** For each Lever–Response pair, compute r at lag = 0 (same day) and lag = 1 (next-day response). Surface whichever |r| is higher.

**Confidence gating:**
- Require **n ≥ 14 paired data points** before showing any insight.
- Only surface correlations with |r| ≥ 0.4.
- Show top 3 correlations sorted by |r|.

**Plain-English template:**
> *"On days you {{lever_condition}}, your {{response}} tends to be {{direction}} ({{r_pct}}% correlation, based on {{n}} days)."*

**Implementation:** ~40 lines of pure TypeScript. Run in a Web Worker so the UI thread stays smooth on large datasets. Unit-tested with Vitest.

---

## 8. Technical Architecture

| Layer | Choice | Rationale |
|---|---|---|
| Build tool | **Vite 5** | Fast HMR, tiny prod bundles, first-class PWA plugin |
| Framework | **React 18 + TypeScript** | Mature, hire-able, large component ecosystem |
| PWA tooling | **vite-plugin-pwa** (wraps Workbox) | Auto-generates service worker, manifest, precache |
| State mgmt | **Zustand** | 1KB, no boilerplate, ideal for local-first |
| Storage | **Dexie.js** (IndexedDB wrapper) | Typed schemas, migrations, async iteration |
| Routing | **React Router 6** | Standard |
| Styling | **Tailwind CSS** + **shadcn/ui** | Fast UI iteration, accessible primitives |
| Charts | **Recharts** | Declarative, React-native, good defaults |
| Calendar | **react-day-picker** | Lightweight, customizable heatmap |
| Date utils | **date-fns** | Tree-shakeable, no Moment bloat |
| Forms | **react-hook-form** | Minimal re-renders |
| Error telemetry | **None** — local console only | Zero third-party scripts; users self-report via GitHub issues |
| Hosting | **Netlify** | Free tier, HTTPS by default, deploy-on-push from GitHub built-in, DNS already managed here |
| Domain | **pmosync.aioverflow.in** | Netlify-managed; subdomain configured Day 1 |
| CI/CD | **Netlify deploy-on-push** + GitHub Actions for tests | Lint/test in CI, Netlify auto-deploys `main` |

**Data model (Dexie schema):**
```ts
db.version(1).stores({
  dailyLogs: 'date, createdAt',         // date = YYYY-MM-DD, primary key
  userProfile: 'id',                    // singleton, id = 'me'
  settings: 'key',                      // key/value
});
```

**Privacy posture:**
- **Zero third-party scripts.** No analytics, no crash reporting, no tag managers.
- No third-party fonts — system font stack.
- CSP header: `default-src 'self'; script-src 'self'; connect-src 'self'` — blocks all external origins. Verifiable in DevTools Network tab: zero outbound requests after first load.
- Service worker is **cache-first for app shell, network-only for nothing** (because there *is* no network call in normal use).
- This claim is auditable — the open-source repo is the source of truth, and users can inspect the deployed bundle.

**Bundle budget:** < 200 KB gzipped for the app shell. Charts library lazy-loaded only on Insights/History tabs.

---

## 9. 7-Day Development Roadmap

> *Assumes one full-time web developer. Working days are calendar days.*

### Day 1 — Scaffold + Storage + Domain
- **Kick off in parallel:** Create the Netlify site (empty placeholder is fine) and add a `pmosync` CNAME in Netlify DNS pointing at the site's Netlify URL. Subdomain propagation is near-instant within Netlify.
- `npm create vite@latest pmosync -- --template react-ts`. Install Tailwind, shadcn/ui, vite-plugin-pwa, Dexie, Zustand, React Router.
- Configure `vite.config.ts` with PWA plugin: manifest (name, short_name, theme_color, icons), Workbox precache.
- Define Dexie schema and typed repository functions (`createLog`, `upsertLog`, `getLogsInRange`, `deleteAll`).
- Build app shell layout (bottom tab bar: Log / History / Insights / Settings).
- Wire up routing.
- **Deliverable:** Empty installable PWA running on localhost with manifest valid (verified in Chrome DevTools → Application). Domain DNS in flight.

### Day 2 — Onboarding + Daily Log
- 3-screen onboarding flow with progress dots. Save `UserProfile` to Dexie.
- Daily Log screen with all Lever + Response inputs (sliders, chips, segmented controls via shadcn/ui).
- Upsert-by-date so re-opening today's log pre-fills existing values.
- Toast on save.
- **Deliverable:** User can complete onboarding and save/edit a daily log.

### Day 3 — History + Calendar Heatmap
- History tab with `react-day-picker` styled as a heatmap (color intensity = aggregate feel-good score).
- Tap-a-day → bottom sheet showing that day's full log (read-only with "Edit" button).
- Edit routes back to Daily Log pre-filled.
- **Deliverable:** Browsable log history with visual density.

### Day 4 — Correlation Engine + Insights
- Implement Pearson r in TypeScript with Vitest unit tests (`src/lib/correlation.test.ts`).
- Move computation into a Web Worker (`comlink` for ergonomic worker calls).
- Build Insights tab — locked state ("Day X / 14") → unlocked with top 3 cards.
- Plain-English template renderer with condition formatting (e.g. "sleep < 6h", "stress > 7").
- Build **demo data mode** (P0): loads 30 days of seeded fake data so first-time users see the value prop instantly. Surfaced as a banner on Insights tab in locked state ("Try with demo data →") and as a toggle in Settings. Demo mode is isolated — it never mixes with real user data.
- **Deliverable:** Insights work on real and demo data.

### Day 5 — Polish, Settings, Install UX, PWA Audit
- Settings: Export JSON (Blob + `URL.createObjectURL` download), Delete all data (with typed-confirm), Demo data toggle, About + license + GitHub link, "Debug log" view (local console buffer, copy-to-clipboard for manual issue reporting).
- **Install prompt UX:** Listen for `beforeinstallprompt` on Android, show a custom card on first session and one repeat. On iOS Safari, show an "Install for offline use" card with animated Share → Add to Home Screen instructions.
- Loading, empty, and error states across all tabs.
- Theme polish: Material-3-inspired soft palette (lavender + teal), system-font stack, dark mode via `prefers-color-scheme`.
- Final app icon (maskable + any-purpose), 512×512 and 192×192 PNGs.
- Run **Lighthouse PWA audit** → fix until score ≥ 95.
- **Deliverable:** Production-quality, installable PWA.

### Day 6 — QA, Content, Deploy to Staging
- Manual QA: Android Chrome (install + offline), iOS Safari (manual install + offline), desktop Chrome.
- Test on a low-end Android device.
- Write public-facing content: medical disclaimer page, privacy policy page (hosted as routes within the app), README on GitHub.
- Confirm Netlify site bound to `pmosync.aioverflow.in`, HTTPS (Let's Encrypt) issued, redirects sane.
- Deploy to staging URL. Share with 5–10 testers for smoke test.
- Triage and fix top bugs.
- **Deliverable:** Staging URL live and tester feedback collected.

### Day 7 — Production Launch
- Fix any blocker bugs from Day-6 testing.
- Promote Netlify deploy preview → production (merge to `main`).
- Verify production: Lighthouse PWA score, install flow on a fresh Android and iOS device, offline mode.
- Publish open-source repo (`github.com/aioverflow/pmosync`) with README, CONTRIBUTING.md, MIT LICENSE.
- Soft launch: share URL on chosen channels.
- **Deliverable:** Live, installable, offline-capable PMOSync at the production URL.

> **Unlike a native app, there is no review queue.** Day 7 deploy = Day 7 public availability.

---

## 10. Distribution Plan

**Primary:** Public HTTPS URL. Users open it on their phone browser, see the install card, tap "Add to Home Screen." App icon appears on their home screen, opens in standalone mode (no browser chrome), works offline.

**Discovery tactics for launch week:**
- Post in PCOS subreddits, Discord servers (mods-permitting), and Twitter PCOS community.
- Submit to PWA directories: `appsco.pe`, `progressier.com/showcase`, `pwa-directory.appspot.com`.
- Short Loom demo video (30 sec) for social sharing.

**Optional Week-2 add-on:** Wrap PWA as a Trusted Web Activity using **Bubblewrap** → submit AAB to Play Store. Gets us Play Store discovery without rewriting code. iOS App Store equivalent (PWABuilder) is possible but stricter — defer.

---

## 11. Pre-Launch Checklist

- [ ] Production domain configured + HTTPS (required for service worker)
- [ ] `manifest.webmanifest` validates (Chrome DevTools → Application → Manifest)
- [ ] All required icon sizes generated (192, 512, maskable variants)
- [ ] Service worker registers successfully + offline mode works
- [ ] Lighthouse PWA score ≥ 95
- [ ] Lighthouse Accessibility score ≥ 90
- [ ] Privacy Policy + Medical Disclaimer pages reachable
- [ ] In-app disclaimer banner on first run ("Not medical advice")
- [ ] CSP header set (`default-src 'self'`)
- [ ] No third-party network calls in DevTools Network tab during normal use
- [ ] Open-source repo public with README + LICENSE + CONTRIBUTING

---

## 12. Post-Launch (Week 2–4)

| Week | Focus |
|---|---|
| Week 2 | Ship v1.0.1 hotfixes. Build PDF "Hormonal Passport" export with `jspdf` (all client-side). |
| Week 3 | Wrap PWA as TWA via Bubblewrap, submit to Play Store. Open GitHub issues for community. |
| Week 4 | Begin Cycle Overlay design (v2). Explore iOS push notifications post-install. |

---

## 13. Risks & Mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| iOS PWA install is a 3-tap manual flow → low conversion | High | Clear animated instruction card; emphasize "no app store needed" as a benefit |
| Users clear browser data → lose all logs | Medium | JSON export reminder after every 7 days of logging; export-on-onboarding-complete option |
| IndexedDB eviction on low-storage devices | Low | Request **persistent storage** via `navigator.storage.persist()` after first log |
| 14-day insight unlock kills early retention | High | Demo data toggle from Day 1 so users see the *aha* immediately |
| Service-worker caching bug ships a broken version users can't update from | Medium | Workbox `clientsClaim` + `skipWaiting`; in-app "Update available — reload" banner |
| Solo developer burnout in 7 days | High | P1 features (notifications, streak) are explicitly droppable |
| iOS Safari support gaps (e.g. no `beforeinstallprompt`) | High | Platform-detect on first visit and render iOS-specific install flow |

---

## 14. Open Source Strategy

- Repo: `github.com/aioverflow/pmosync` (MIT license)
- Welcome contributions for: new symptom modules, translations (i18n-ready from Day 1 via `react-i18next`), correlation method variants, accessibility improvements.
- `CONTRIBUTING.md` published on Day 7.
- Tag good-first-issues for community onboarding.

---

*This PRD is a contract for v1.0. Anything not listed in §6 (P0/P1) is explicitly out of scope.*
