# Day 7 — Production Launch

**Goal:** End the day with PMOSync live at `pmosync.aioverflow.in`, verified on fresh devices, the open-source repo public with full contributor docs, and a soft launch shared with your first users.

**Prerequisite:** Day 6 complete — `main` deployed to production, blockers/majors fixed, QA passed.

**Time budget:** ~6 hours (lighter day by design — leave buffer for surprises).

---

## 0. Pre-flight (15 min)

- [ ] `git pull` on `main` — you're on the latest
- [ ] `pnpm test:run` green
- [ ] Netlify shows the latest `main` deploy as published, no build errors
- [ ] `https://pmosync.aioverflow.in` loads

---

## 1. Final Blocker Sweep (1 hr)

Anything that surfaced overnight from Day-6 testers, or that you parked as "fix Day 7 morning." Work the list. After each fix:

```bash
git add . && git commit -m "fix(day7): <what>"
git push
```

Wait for the Netlify deploy, re-verify the specific flow. **Hard rule:** if it's not a blocker, it goes to the v1.1 milestone — do not start new work today.

If the blocker list is empty: skip to Section 2. That's a good sign, not a reason to find more work.

---

## 2. Production Verification on Fresh Devices (1 hr)

"Fresh" matters — test as a brand-new user would, with no leftover state.

### 2.1 Fresh Android

- [ ] Use a device (or browser profile) that has **never** visited the app
- [ ] Open `https://pmosync.aioverflow.in`
- [ ] Install prompt appears → install → icon on home screen
- [ ] Launch from home screen → standalone mode, splash screen shows
- [ ] Complete onboarding from scratch
- [ ] Log a day, see it persist
- [ ] Airplane mode → relaunch → fully works offline
- [ ] Demo mode in Insights works

### 2.2 Fresh iOS

- [ ] Clear Safari data for the site (or use a device that's never visited)
- [ ] Open the URL → iOS install instructions show
- [ ] Share → Add to Home Screen → launch standalone
- [ ] Full onboarding + log + offline test
- [ ] `apple-touch-icon` is the real icon, not a screenshot

### 2.3 Production Lighthouse

```
DevTools → Lighthouse → PWA + Performance + Accessibility, mobile, run against the LIVE URL
```

- [ ] PWA ≥ 95
- [ ] Performance ≥ 90
- [ ] Accessibility ≥ 90

If anything regressed between staging and prod (CSP blocking something, a caching header issue), fix it now — this is the last gate.

### 2.4 Verify the privacy claim

- [ ] Open DevTools → Network tab → use the app normally → confirm **zero outbound requests** after initial asset load
- [ ] Console shows no CSP violations
- [ ] This is the claim your whole positioning rests on — verify it personally

---

## 3. Make the Repo Public + Contributor Docs (1.5 hr)

### 3.1 Finalize the docs stubbed on Day 6

**`CONTRIBUTING.md`** — flesh out:
- How to set up locally (`pnpm install && pnpm dev`)
- Project structure overview (point at `src/features`, `src/lib`, `src/data`)
- How to run tests, lint, build
- Coding conventions (TypeScript strict, no `any`, tests for `src/lib/*`)
- The contribution areas the PRD calls out: **new symptom modules, translations (i18n), correlation method variants, accessibility**
- PR process: branch, test, open PR, CI must pass
- Code of conduct link

**`LICENSE`** — confirm MIT, `Copyright (c) 2026 AIOverflow`.

**Issue templates** — bug report (with the "paste Debug log" field) + feature request.

**`README.md`** — drop in the real screenshots captured during Day-6 device testing.

### 3.2 Repo settings

- [ ] Add a clear repo description + the `pmosync.aioverflow.in` link as the repo website
- [ ] Topics/tags: `pcos`, `pwa`, `health`, `privacy`, `local-first`, `react`, `open-source`
- [ ] Tag a few `good-first-issue`s — pull from the v1.1 minor-bug list (translations, small UI fixes are ideal)
- [ ] Enable Issues and Discussions
- [ ] Confirm CI badge in the README points at the right workflow

### 3.3 Flip to public

```bash
gh repo edit aioverflow/pmosync --visibility public --accept-visibility-change-consequences
```

- [ ] Verify the repo loads logged-out
- [ ] Verify CI still runs on the public repo
- [ ] Double-check: no secrets, no `.env`, no API keys in history (there shouldn't be any — zero-backend — but confirm)

---

## 4. Tag the Release (15 min)

```bash
git tag -a v1.0.0 -m "PMOSync v1.0.0 — first public release"
git push origin v1.0.0
```

Create a GitHub Release from the tag:
- Title: `v1.0.0 — PMOSync is live`
- Notes: what it does, the privacy posture, link to the live app, "v1.1 will add PDF export + JSON import."

---

## 5. Soft Launch (1 hr)

Deliberately *soft* — you want the first trickle of real users and their feedback before any louder push.

### 5.1 Pre-share checklist

- [ ] Live URL works on a phone you haven't used for testing
- [ ] The 30-second Loom demo is recorded (optional but high-leverage for sharing)
- [ ] You have somewhere to collect feedback (GitHub Discussions is fine)

### 5.2 Share, in order of "friendliness"

1. **Inner circle first** — friends, anyone with PCOS who'll give honest feedback. Direct message, not broadcast.
2. **PCOS communities** — relevant subreddits, Discord servers. **Read each community's self-promotion rules first.** Lead with the privacy/open-source angle, not "check out my app." Frame it as "I built a free, no-account, offline tool — would love feedback."
3. **PWA directories** (low effort, slow burn): submit to `appsco.pe`, `progressier.com/showcase`, `pwa-directory.appspot.com`.
4. Hold off on Twitter/LinkedIn/Product Hunt — those are for after week-1 feedback is incorporated.

### 5.3 What to say

Honest framing that matches the product:
- "Free, open source, no account, no ads, no tracking."
- "Your health data never leaves your phone — you can verify that yourself."
- "It's v1 — I want to know what's confusing or missing."

---

## 6. Set Up the Feedback Loop (30 min)

- [ ] GitHub Discussions has a "Feedback" category, pinned with a short prompt
- [ ] The in-app GitHub link (Settings) points at the right place
- [ ] You have a v1.1 milestone with the minor bugs from Day 6 already in it
- [ ] Decide your check-in cadence for week 1 (the PRD's post-launch plan: hotfixes in week 2, PDF export build starts)
- [ ] Note where you'll watch for crash reports — there's no telemetry, so it's GitHub issues + the in-app Debug log. That's the deal you signed up for with zero-telemetry; the trade-off is real and intentional.

---

## 7. Final Commit (15 min)

```bash
git add .
git commit -m "docs(day7): finalize README, CONTRIBUTING, issue templates for v1.0.0 launch"
git push
```

Confirm the final Netlify deploy is green and the live site reflects it.

---

## Day 7 Definition of Done

- [ ] All Day-6 blockers resolved and verified
- [ ] Production verified on a **fresh** Android and a **fresh** iOS device
- [ ] Offline mode confirmed on production, both platforms
- [ ] Production Lighthouse: PWA ≥ 95, Performance ≥ 90, Accessibility ≥ 90
- [ ] Privacy claim personally verified (zero outbound requests in DevTools)
- [ ] `CONTRIBUTING.md`, `LICENSE`, issue templates finalized
- [ ] README has real screenshots
- [ ] Repo is **public**; CI green on the public repo; no secrets in history
- [ ] `good-first-issue`s tagged; Issues + Discussions enabled
- [ ] `v1.0.0` tagged and a GitHub Release published
- [ ] Soft launch shared with inner circle + at least one PCOS community (rules respected)
- [ ] Feedback loop set up (Discussions, v1.1 milestone, check-in cadence)
- [ ] **PMOSync is live at `pmosync.aioverflow.in`**

---

## Things to Defer (do NOT do on Day 7)

- Loud launch (Product Hunt, Twitter threads, press) → after week-1 feedback
- TWA / Play Store submission → week 2 (PRD §10)
- PDF "Hormonal Passport" → v1.1, week 2
- JSON import → v1.1
- Acting on feature requests that arrive during soft launch → triage to v1.1, don't build today
- iOS App Store via PWABuilder → v1.2+
- Cycle overlay, health-app import → v2

---

## Post-Launch: First 48 Hours

Not a build task — a watching task:

- Check GitHub issues/Discussions a couple of times a day.
- If a **launch-blocking** bug appears (app won't load, data loss, install broken), hotfix immediately: fix → test → push → Netlify auto-deploys. The PWA update mechanism (`skipWaiting` + the in-app "Update available" banner from Day 1's Workbox config) means users get the fix on next launch — no store review.
- Everything else: thank the reporter, file it to v1.1, move on.
- Resist scope creep. v1.0 shipped. The roadmap (PRD §12) says week 2 is hotfixes + PDF export — trust the plan you made.

**You launched a privacy-first, offline, open-source health app in a week. The hard part now is saying no to good ideas until v1.1.**
