# Day 5 — Settings, Polish, Install UX, PWA Audit

**Goal:** End the day with a feature-complete app: (a) a Settings tab with JSON export, delete-all, demo toggle, debug log, and About; (b) a platform-aware "Install to Home Screen" flow; (c) loading/empty/error states across every tab; (d) final theming and app icons; (e) a Lighthouse PWA score ≥ 95. Plus P1 extras (daily reminder, streak) if time allows.

**Prerequisite:** Days 1–4 complete — onboarding, log, history, insights all functional.

**Time budget:** ~8 hours. P1 items are explicitly droppable.

---

## 0. Pre-flight (10 min)

- [ ] `git pull && pnpm install`
- [ ] `pnpm test:run` green
- [ ] `pnpm dev` runs cleanly; all 4 tabs render

---

## 1. Settings Tab (2 hr)

### 1.1 Routing

```tsx
// src/app/routes.tsx
import { SettingsPage } from '@/features/settings/SettingsPage';
{ path: 'settings', element: <SettingsPage /> },
```

### 1.2 Export all data as JSON

No `share_plus` equivalent needed — we're a PWA, so a Blob download is the native path.

### `src/features/settings/exportData.ts`

```ts
import { db } from '@/data/db';

export async function exportAllData(): Promise<void> {
  const [dailyLogs, userProfile, settings] = await Promise.all([
    db.dailyLogs.toArray(),
    db.userProfile.toArray(),
    db.settings.toArray(),
  ]);

  const payload = {
    app: 'PMOSync',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data: { dailyLogs, userProfile, settings },
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pmosync-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
```

> **Why no import on Day 5?** Import means schema validation, conflict resolution, and a "this will overwrite your data" dialog — a half-day of work on its own. Export alone satisfies the privacy promise (users can get their data out). Import lands in v1.1 alongside the PDF export.

### 1.3 Delete all data

### `src/features/settings/dangerZone.ts`

```ts
import { db } from '@/data/db';

export async function deleteAllData(): Promise<void> {
  await db.transaction('rw', db.dailyLogs, db.userProfile, db.settings, async () => {
    await db.dailyLogs.clear();
    await db.userProfile.clear();
    await db.settings.clear();
  });
}
```

After delete, the app should route to `/onboarding` (no profile = onboarding gate kicks in). Force it with a hard reload so all in-memory stores reset:

```ts
// in the component handler, after deleteAllData():
window.location.href = '/';
```

### 1.4 Debug log buffer

Zero-telemetry means errors only live in the local console. Give users a way to copy them when filing a GitHub issue.

### `src/lib/debugLog.ts`

```ts
interface LogEntry {
  ts: string;
  level: 'error' | 'warn';
  message: string;
}

const BUFFER: LogEntry[] = [];
const MAX = 50;

export function recordDebug(level: LogEntry['level'], message: string): void {
  BUFFER.push({ ts: new Date().toISOString(), level, message });
  if (BUFFER.length > MAX) BUFFER.shift();
}

export function getDebugLog(): string {
  if (BUFFER.length === 0) return 'No errors recorded this session.';
  return BUFFER.map((e) => `[${e.ts}] ${e.level.toUpperCase()}: ${e.message}`).join('\n');
}

// Wire into a global error handler — call this once from main.tsx.
export function installDebugCapture(): void {
  window.addEventListener('error', (e) => {
    recordDebug('error', e.message);
  });
  window.addEventListener('unhandledrejection', (e) => {
    recordDebug('error', `Unhandled rejection: ${String(e.reason)}`);
  });
}
```

Call `installDebugCapture()` in `main.tsx` before render. The Settings "Debug log" view reads `getDebugLog()` into a `<textarea readOnly>` with a "Copy" button.

### 1.5 The Settings page

### `src/features/settings/SettingsPage.tsx`

```tsx
import { useState } from 'react';
import { toast } from 'sonner';
import { Download, Trash2, Sparkles, Bug, Github, HeartPulse } from 'lucide-react';
import { Card } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { exportAllData } from './exportData';
import { deleteAllData } from './dangerZone';
import { getDebugLog } from '@/lib/debugLog';
import { useDemoStore } from '@/features/insights/demoStore';

export function SettingsPage() {
  const demoEnabled = useDemoStore((s) => s.enabled);
  const toggleDemo = useDemoStore((s) => s.toggle);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [debugOpen, setDebugOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  async function handleExport() {
    try {
      await exportAllData();
      toast.success('Export downloaded');
    } catch {
      toast.error('Export failed. Try again.');
    }
  }

  async function handleDelete() {
    if (confirmText !== 'DELETE') return;
    await deleteAllData();
    window.location.href = '/';
  }

  return (
    <div className="space-y-4 pb-4">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <Card className="space-y-3">
        <SettingRow icon={Download} label="Export my data"
          desc="Download everything as a JSON file." onClick={handleExport} />
        <SettingRow icon={Sparkles} label={demoEnabled ? 'Demo mode: ON' : 'Demo mode: OFF'}
          desc="Preview Insights with sample data." onClick={toggleDemo} />
        <SettingRow icon={Bug} label="Debug log"
          desc="Copy recent errors to report an issue." onClick={() => setDebugOpen(true)} />
      </Card>

      <Card className="space-y-3 border-rose-200 dark:border-rose-900/50">
        <SettingRow icon={Trash2} label="Delete all data"
          desc="Permanently erase everything. Cannot be undone."
          danger onClick={() => setConfirmOpen(true)} />
      </Card>

      <Card className="space-y-2 text-sm text-slate-500">
        <a href="https://github.com/aioverflow/pmosync" target="_blank" rel="noreferrer"
          className="flex items-center gap-2 hover:text-slate-700">
          <Github className="h-4 w-4" /> Open source on GitHub
        </a>
        <a href="/disclaimer" className="flex items-center gap-2 hover:text-slate-700">
          <HeartPulse className="h-4 w-4" /> Medical disclaimer & privacy
        </a>
        <p className="pt-2 text-xs">PMOSync v1.0.0 — MIT licensed. Your data never leaves this device.</p>
      </Card>

      {/* Delete confirmation */}
      <Sheet open={confirmOpen} onOpenChange={setConfirmOpen} title="Delete all data?"
        footer={
          <Button variant="primary" className="w-full bg-rose-600 hover:bg-rose-700"
            disabled={confirmText !== 'DELETE'} onClick={handleDelete}>
            Permanently delete
          </Button>
        }>
        <div className="space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            This erases every log, your profile, and all settings. It cannot be undone.
            Consider exporting first.
          </p>
          <p className="text-sm font-medium">Type <span className="font-mono">DELETE</span> to confirm:</p>
          <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            placeholder="DELETE" />
        </div>
      </Sheet>

      {/* Debug log */}
      <Sheet open={debugOpen} onOpenChange={setDebugOpen} title="Debug log"
        footer={
          <Button variant="secondary" className="w-full"
            onClick={() => { navigator.clipboard.writeText(getDebugLog()); toast.success('Copied'); }}>
            Copy to clipboard
          </Button>
        }>
        <textarea readOnly value={getDebugLog()}
          className="h-48 w-full rounded-xl border border-slate-200 bg-slate-50 p-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800" />
      </Sheet>
    </div>
  );
}

function SettingRow({ icon: Icon, label, desc, onClick, danger }: {
  icon: React.ComponentType<{ className?: string }>;
  label: string; desc: string; onClick: () => void; danger?: boolean;
}) {
  return (
    <button onClick={onClick} className="flex w-full items-start gap-3 text-left">
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${danger ? 'text-rose-600' : 'text-primary'}`} />
      <span>
        <span className={`block text-sm font-medium ${danger ? 'text-rose-600' : ''}`}>{label}</span>
        <span className="block text-xs text-slate-500">{desc}</span>
      </span>
    </button>
  );
}
```

---

## 2. Install-to-Home-Screen UX (1.5 hr)

The single biggest install-conversion lever. Android and iOS need completely different flows.

### 2.1 Platform detection

### `src/lib/platform.ts`

```ts
export type Platform = 'android' | 'ios' | 'desktop' | 'other';

export function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Macintosh|Windows|Linux/i.test(ua)) return 'desktop';
  return 'other';
}

export function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches ||
    // iOS Safari
    (navigator as unknown as { standalone?: boolean }).standalone === true;
}
```

### 2.2 Capture the Android install prompt

### `src/features/install/useInstallPrompt.ts`

```ts
import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;

// Capture early — the event can fire before React mounts.
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e as BeforeInstallPromptEvent;
});

export function useInstallPrompt() {
  const [available, setAvailable] = useState(!!deferred);

  useEffect(() => {
    const onPrompt = () => setAvailable(true);
    const onInstalled = () => { deferred = null; setAvailable(false); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function promptInstall(): Promise<boolean> {
    if (!deferred) return false;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null;
    setAvailable(false);
    return outcome === 'accepted';
  }

  return { available, promptInstall };
}
```

### 2.3 The install card

Shown on the Privacy onboarding screen AND as a dismissible banner on the Log tab (once, then snoozed for 7 days via localStorage).

### `src/features/install/InstallCard.tsx`

```tsx
import { useState } from 'react';
import { Share, Plus, X } from 'lucide-react';
import { Card } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { detectPlatform, isStandalone } from '@/lib/platform';
import { useInstallPrompt } from './useInstallPrompt';

const SNOOZE_KEY = 'pmosync-install-snooze';

export function InstallCard({ dismissible = false }: { dismissible?: boolean }) {
  const platform = detectPlatform();
  const { available, promptInstall } = useInstallPrompt();
  const [hidden, setHidden] = useState(() => {
    if (isStandalone()) return true;
    if (!dismissible) return false;
    const snoozedUntil = Number(localStorage.getItem(SNOOZE_KEY) ?? 0);
    return Date.now() < snoozedUntil;
  });

  if (hidden) return null;

  function snooze() {
    localStorage.setItem(SNOOZE_KEY, String(Date.now() + 7 * 86_400_000));
    setHidden(true);
  }

  // iOS: no programmatic prompt — show manual instructions.
  if (platform === 'ios') {
    return (
      <Card className="relative space-y-2 bg-primary-soft/50">
        {dismissible && <DismissBtn onClick={snooze} />}
        <p className="text-sm font-medium">Install for offline use</p>
        <p className="text-xs text-slate-600">
          Tap <Share className="inline h-3.5 w-3.5" /> below, then
          “Add to Home Screen” <Plus className="inline h-3.5 w-3.5" />.
        </p>
      </Card>
    );
  }

  // Android / desktop Chrome: programmatic prompt.
  if (available) {
    return (
      <Card className="relative space-y-2 bg-primary-soft/50">
        {dismissible && <DismissBtn onClick={snooze} />}
        <p className="text-sm font-medium">Install PMOSync</p>
        <p className="text-xs text-slate-600">Add it to your home screen — works fully offline.</p>
        <Button onClick={promptInstall} className="w-full">Add to Home Screen</Button>
      </Card>
    );
  }

  return null; // already installed, or browser doesn't support it
}

function DismissBtn({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label="Dismiss" className="absolute right-3 top-3 text-slate-400">
      <X className="h-4 w-4" />
    </button>
  );
}
```

Wire `<InstallCard />` into the Privacy onboarding screen (non-dismissible) and `<InstallCard dismissible />` at the top of `LogPage`.

---

## 3. Loading / Empty / Error States (1 hr)

Sweep every tab. The app currently renders nothing-or-content; add the in-between states.

| Tab | Loading | Empty | Error |
|---|---|---|---|
| Log | (instant — local) | n/a (always has defaults) | toast on save failure |
| History | skeleton calendar grid | "No entries yet — start logging" overlay | toast |
| Insights | "Crunching numbers…" card (done Day 4) | "No strong patterns yet" (done Day 4) | "Couldn't compute insights" card |
| Settings | (instant) | n/a | toast per action |

### `src/ui/Skeleton.tsx`

```tsx
import { cn } from '@/lib/cn';
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-slate-200 dark:bg-slate-800', className)} />;
}
```

### Add a top-level error boundary

### `src/app/ErrorBoundary.tsx`

```tsx
import { Component, type ReactNode } from 'react';
import { recordDebug } from '@/lib/debugLog';

export class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error: Error) { recordDebug('error', error.message); }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 text-center space-y-3">
          <p className="font-medium">Something went wrong.</p>
          <p className="text-sm text-slate-500">Your data is safe — it's stored locally.</p>
          <button onClick={() => window.location.reload()}
            className="text-sm text-primary underline">Reload the app</button>
        </div>
      );
    }
    return this.props.children;
  }
}
```

Wrap `<RouterProvider>` in `App.tsx` with `<ErrorBoundary>`.

---

## 4. Theming Pass (1 hr)

### 4.1 Dark mode

We set `darkMode: 'media'` on Day 1, so `dark:` classes already track the OS. Today: sweep every screen at the OS dark setting and fix contrast gaps. Common misses:

- Hard-coded `bg-white` without a `dark:` pair
- `text-slate-900` text on `bg-slate-900` (invisible)
- Borders disappearing — ensure `dark:border-slate-800` everywhere

### 4.2 Theme color polish

Confirm the manifest `theme_color` (`#7c6bd6`) matches the `<meta name="theme-color">` and looks right against both light and dark system bars. Consider adding a `media`-scoped second meta tag:

```html
<meta name="theme-color" content="#7c6bd6" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#1e1b2e" media="(prefers-color-scheme: dark)" />
```

### 4.3 Safe-area insets

We set `viewport-fit=cover` on Day 1. Make sure the bottom tab bar respects the iOS home indicator:

```tsx
// BottomTabBar.tsx — add to the <nav> className:
'pb-[env(safe-area-inset-bottom)]'
```

### 4.4 Final app icons

Replace the Day-1 placeholders. You need:

| File | Size | Purpose |
|---|---|---|
| `icon-192.png` | 192×192 | any |
| `icon-512.png` | 512×512 | any |
| `icon-maskable-512.png` | 512×512 | maskable (keep logo in the safe zone — center 80%) |
| `apple-touch-icon.png` | 180×180 | iOS home screen |
| `favicon.svg` | vector | browser tab |

Generate from one source SVG. Verify the maskable icon in Chrome DevTools → Application → Manifest (it previews the masked shape).

---

## 5. Lighthouse PWA Audit (45 min)

```bash
pnpm build && pnpm preview
```

Run Lighthouse (DevTools → Lighthouse → check **Progressive Web App** + **Accessibility** + **Performance**, mobile).

**Targets:** PWA ≥ 95, Accessibility ≥ 90, Performance ≥ 90.

Common fixes if you fall short:

- **PWA:** missing `apple-touch-icon`, manifest `name`/`short_name` mismatch, no maskable icon, `start_url` not cached by the service worker.
- **Accessibility:** missing button labels, low contrast (the dark-mode sweep should have caught most), missing `lang="en"` on `<html>`.
- **Performance:** lazy-load the charts library (it's only used on History/Insights) — `const Recharts = lazy(...)`; ensure fonts are system-stack (no web-font fetch).

Iterate until green. **This is a hard gate** — don't proceed to Day 6 below 95 PWA.

---

## 6. P1 — Daily Reminder Notification (45 min, droppable)

Android only. iOS PWA notifications require post-install permission gymnastics — skip for v1, show an in-app nudge instead.

### `src/features/reminder/reminder.ts`

```ts
import { settingsRepo } from '@/data/repositories/settingsRepo';
import { detectPlatform } from '@/lib/platform';

export async function enableDailyReminder(hour = 20): Promise<boolean> {
  if (detectPlatform() === 'ios') return false; // unsupported in v1
  if (!('Notification' in window)) return false;

  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return false;

  await settingsRepo.set('reminderHour', hour);
  await settingsRepo.set('reminderEnabled', true);
  scheduleNext(hour);
  return true;
}

// Lightweight scheduler: set a timeout to the next occurrence of `hour`.
// Re-armed each time the app is opened (PWAs don't run in the background
// reliably — this is best-effort, not a guarantee).
function scheduleNext(hour: number): void {
  const now = new Date();
  const next = new Date();
  next.setHours(hour, 0, 0, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  const ms = next.getTime() - now.getTime();
  setTimeout(() => {
    new Notification('PMOSync', { body: 'Time to log your levers & responses 🌙', icon: '/icons/icon-192.png' });
    scheduleNext(hour); // re-arm
  }, ms);
}

export async function rearmReminderOnLoad(): Promise<void> {
  const enabled = await settingsRepo.get<boolean>('reminderEnabled');
  const hour = await settingsRepo.get<number>('reminderHour');
  if (enabled && typeof hour === 'number') scheduleNext(hour);
}
```

> **Honesty note:** a `setTimeout`-based reminder only fires while a tab is alive or the app was recently open. True background notifications need the Notification Triggers API (not broadly shipped) or a push server (violates our zero-backend rule). Document this limitation in the Settings UI: *"Reminders are best-effort and work best if you open the app daily."* Don't oversell it.

Add a reminder toggle to the Settings page. Call `rearmReminderOnLoad()` in `App.tsx`'s mount effect.

---

## 7. P1 — Streak Counter (30 min, droppable)

### `src/lib/streak.ts`

```ts
import type { DailyLog } from '@/data/types';

/** Consecutive days logged, counting back from today (or yesterday). */
export function currentStreak(logs: DailyLog[], today = new Date()): number {
  const dates = new Set(logs.map((l) => l.date));
  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  let streak = 0;
  const cursor = new Date(today);

  // Allow the streak to "hold" if today isn't logged yet but yesterday was.
  if (!dates.has(fmt(cursor))) cursor.setDate(cursor.getDate() - 1);

  while (dates.has(fmt(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
```

Unit-test it (consecutive, broken, today-not-logged-yet cases), then show it as a small pill on the Log screen header: `🔥 5 day streak`.

---

## 8. Manual QA (30 min)

1. Settings → Export → JSON file downloads, opens, contains your real logs.
2. Settings → Demo toggle → Insights tab reflects it.
3. Settings → Debug log → opens, copy works.
4. Settings → Delete all → type-to-confirm gate works → app resets to onboarding.
5. Install card: on Android Chrome it shows a working button; on iOS Safari it shows the Share-sheet instructions; in standalone mode it's hidden.
6. Toggle OS dark mode → every screen is legible, no invisible text.
7. Error boundary: temporarily `throw` in a component → see the recovery screen, not a white page. Revert.
8. Lighthouse PWA ≥ 95 confirmed.
9. (If built) reminder toggle requests permission and a test notification fires; streak pill shows the right number.

---

## 9. Commit + Push (10 min)

```bash
git add .
git commit -m "feat(day5): settings, install UX, theming, error states, PWA polish"
git push
```

CI green.

---

## Day 5 Definition of Done

- [ ] Settings: export JSON works and round-trips real data
- [ ] Settings: delete-all has a type-to-confirm gate and resets the app
- [ ] Settings: demo toggle + debug log + About/GitHub links present
- [ ] Install card is platform-aware (Android button / iOS instructions / hidden when standalone)
- [ ] Install card is dismissible on the Log tab with a 7-day snooze
- [ ] Loading/empty/error states exist on every tab
- [ ] Top-level error boundary catches crashes and offers reload
- [ ] Dark mode legible on all screens
- [ ] Safe-area insets respected (bottom tab bar)
- [ ] Final icons in place; maskable icon previews correctly
- [ ] **Lighthouse PWA ≥ 95** (hard gate)
- [ ] Lighthouse Accessibility ≥ 90
- [ ] P1 (if shipped): reminder toggle + streak pill, with honest limitation copy
- [ ] All tests green in CI

---

## Things to Defer (do NOT do on Day 5)

- JSON **import** → v1.1 (needs validation + conflict UX)
- PDF "Hormonal Passport" → v1.1
- iOS push notifications → v2
- Reminder time picker beyond a simple hour → v1.1
- Onboarding tour / coach marks → v2
- Settings for tweaking the correlation engine → never (see Day 4 deferral notes)

If Lighthouse PWA is stuck below 95 at end of day, that takes priority over both P1 items. Cut the streak and reminder before you ship a sub-95 PWA — the install/offline guarantee is the product.
