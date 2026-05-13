# Day 1 — Scaffold + Storage + Domain

**Goal:** End the day with (a) an installable PWA shell on `localhost` that passes Chrome's PWA install criteria, (b) a working Dexie storage layer with typed repositories, and (c) a Netlify site reserved at `pmosync.aioverflow.in` ready for Day 6 deploy.

**Time budget:** ~8 hours. Netlify setup is a 10-minute task and can happen anywhere in the day.

---

## 0. Pre-flight (15 min)

Before writing code, confirm you have:

- [ ] Node 20 LTS installed (`node -v`)
- [ ] pnpm 9+ installed (`pnpm -v`) — or npm 10+, pick one and stick with it
- [ ] GitHub account access for `aioverflow` org (or personal account if not created yet)
- [ ] Netlify account access (DNS for `aioverflow.in` is already managed here)

---

## 1. Reserve the Netlify Site (~10 min)

Since DNS for `aioverflow.in` already lives on Netlify, hosting + DNS happen in one place. You can do this step now or defer it to Day 6 — there's no propagation pressure. Doing it now is cheap insurance.

1. Netlify → **Add new site → Import an existing project** → connect the (currently empty) `aioverflow/pmosync` GitHub repo. Build command: `pnpm build`. Publish dir: `dist`. The first build will fail until you push real code — that's fine.
2. Rename the site to something readable, e.g. `pmosync-aioverflow`.
3. Netlify → **Domain management** → **Add custom domain** → `pmosync.aioverflow.in`. Because DNS is in-house, Netlify auto-creates the CNAME and issues HTTPS via Let's Encrypt in under a minute.
4. Verify in browser: `https://pmosync.aioverflow.in` should serve a Netlify 404 placeholder over HTTPS. Good enough for Day 1.

**Deliverable check:** custom domain shows green checkmark in Netlify dashboard.

> If you prefer to keep Day 1 strictly local, skip this entirely and do it on Day 6. No downside.

---

## 2. Scaffold the Project (45 min)

```bash
cd ~/Documents/Personal/PMOSync
pnpm create vite@latest pmosync -- --template react-ts
cd pmosync
pnpm install
```

Initialize git and push to GitHub:

```bash
git init
git add .
git commit -m "chore: initial Vite + React + TS scaffold"
gh repo create aioverflow/pmosync --public --source=. --remote=origin --push
```

Verify the dev server runs: `pnpm dev` → open `http://localhost:5173`.

---

## 3. Install Core Dependencies (15 min)

```bash
pnpm add \
  react-router-dom \
  dexie dexie-react-hooks \
  zustand \
  date-fns \
  react-hook-form \
  clsx tailwind-merge \
  lucide-react

pnpm add -D \
  tailwindcss postcss autoprefixer \
  vite-plugin-pwa workbox-window \
  @types/node \
  vitest @vitest/ui jsdom @testing-library/react @testing-library/jest-dom \
  prettier eslint-config-prettier
```

Initialize Tailwind:

```bash
pnpm exec tailwindcss init -p
```

---

## 4. Configure Tooling (45 min)

### 4.1 `tailwind.config.js`

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // soft PCOS-care palette — lavender + teal
        primary: { DEFAULT: '#7c6bd6', soft: '#e9e4ff' },
        accent: { DEFAULT: '#3aa8a8', soft: '#d6f0ee' },
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  darkMode: 'media',
  plugins: [],
};
```

### 4.2 `src/index.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

html, body, #root { height: 100%; }
body { @apply bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100; }
```

### 4.3 `vite.config.ts`

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'PMOSync — PCOS Pattern Finder',
        short_name: 'PMOSync',
        description: 'Find hidden links between your lifestyle and PCOS symptoms. Private, offline, open-source.',
        theme_color: '#7c6bd6',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
      devOptions: { enabled: true, type: 'module' },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
});
```

### 4.4 Placeholder icons

For Day 1, drop placeholder PNGs into `public/icons/` so the manifest validates. Generate quickly with any tool (or use a 1-color square with the letter "P"). Final icons land on Day 5.

```bash
mkdir -p public/icons
# Drop in icon-192.png, icon-512.png, icon-maskable-512.png (placeholders OK for now)
```

### 4.5 `tsconfig.json` — add path alias

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] }
  }
}
```

### 4.6 `src/test/setup.ts`

```ts
import '@testing-library/jest-dom/vitest';
```

### 4.7 `package.json` scripts

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest",
    "test:run": "vitest run",
    "lint": "eslint .",
    "format": "prettier --write ."
  }
}
```

---

## 5. Project Structure (15 min)

Create the folder layout. Each folder gets an `index.ts` barrel only if needed; otherwise empty placeholders.

```
src/
├── app/
│   ├── App.tsx                 # Root with Router
│   ├── routes.tsx              # Route definitions
│   └── shell/
│       ├── AppShell.tsx        # Layout w/ bottom tab bar
│       └── BottomTabBar.tsx
├── features/
│   ├── log/                    # Day 2
│   ├── history/                # Day 3
│   ├── insights/               # Day 4
│   ├── settings/               # Day 5
│   └── onboarding/             # Day 2
├── data/
│   ├── db.ts                   # Dexie instance + schema
│   ├── types.ts                # DailyLog, UserProfile, etc.
│   └── repositories/
│       ├── dailyLogRepo.ts
│       ├── userProfileRepo.ts
│       └── settingsRepo.ts
├── lib/
│   ├── cn.ts                   # clsx + tailwind-merge helper
│   └── date.ts                 # date-fns wrappers (YYYY-MM-DD)
├── ui/                         # shadcn-style primitives (added as needed)
├── test/setup.ts
├── main.tsx
└── index.css
```

Create empty files for all of the above so imports compile.

---

## 6. Define Data Types (30 min)

### `src/data/types.ts`

```ts
export type LogDate = string; // 'YYYY-MM-DD' in user's local timezone

export type SugarLevel = 'none' | 'some' | 'a_lot';
export type ExerciseType = 'none' | 'low' | 'high';

export interface Levers {
  sugar: SugarLevel;
  caffeineCups: number;            // 0-10
  stress: number;                  // 1-10
  sleepHours: number;              // 0-14, 0.5 step
  sleepQuality: number;            // 1-5
  exercise: ExerciseType;
  supplements: string[];           // free-form tags for v1
}

export interface Responses {
  energy: number;       // 1-10
  skin: number;         // 1-5
  brainFog: number;     // 1-5
  cravings: number;     // 1-5
  mood: number;         // 1-5
}

export interface DailyLog {
  date: LogDate;                   // primary key
  levers: Levers;
  responses: Responses;
  createdAt: number;
  updatedAt: number;
}

export type Struggle =
  | 'weight' | 'fatigue' | 'acne' | 'mood'
  | 'brain_fog' | 'cravings' | 'hirsutism' | 'sleep';

export interface UserProfile {
  id: 'me';
  topStruggles: Struggle[];        // exactly 3
  onboardedAt: number;
}

export interface SettingsRow {
  key: string;                     // 'reminderTime' | 'demoMode' | ...
  value: unknown;
}
```

### Default-value helpers (used by Day 2 form)

```ts
export const emptyLevers = (): Levers => ({
  sugar: 'none',
  caffeineCups: 0,
  stress: 5,
  sleepHours: 7,
  sleepQuality: 3,
  exercise: 'none',
  supplements: [],
});

export const emptyResponses = (): Responses => ({
  energy: 5, skin: 3, brainFog: 3, cravings: 3, mood: 3,
});
```

---

## 7. Dexie Setup (45 min)

### `src/data/db.ts`

```ts
import Dexie, { type Table } from 'dexie';
import type { DailyLog, UserProfile, SettingsRow } from './types';

export class PMOSyncDB extends Dexie {
  dailyLogs!: Table<DailyLog, string>;
  userProfile!: Table<UserProfile, 'me'>;
  settings!: Table<SettingsRow, string>;

  constructor() {
    super('pmosync');
    this.version(1).stores({
      dailyLogs: 'date, createdAt, updatedAt',
      userProfile: 'id',
      settings: 'key',
    });
  }
}

export const db = new PMOSyncDB();

// Request persistent storage so the browser is less likely to evict our data
// under storage pressure. Safe no-op on unsupported browsers.
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  return navigator.storage.persist();
}
```

### `src/data/repositories/dailyLogRepo.ts`

```ts
import { db } from '../db';
import type { DailyLog, Levers, Responses, LogDate } from '../types';

export const dailyLogRepo = {
  async upsert(date: LogDate, levers: Levers, responses: Responses): Promise<void> {
    const now = Date.now();
    const existing = await db.dailyLogs.get(date);
    await db.dailyLogs.put({
      date,
      levers,
      responses,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
  },

  get(date: LogDate): Promise<DailyLog | undefined> {
    return db.dailyLogs.get(date);
  },

  getInRange(fromInclusive: LogDate, toInclusive: LogDate): Promise<DailyLog[]> {
    return db.dailyLogs
      .where('date')
      .between(fromInclusive, toInclusive, true, true)
      .toArray();
  },

  count(): Promise<number> {
    return db.dailyLogs.count();
  },

  async deleteAll(): Promise<void> {
    await db.dailyLogs.clear();
  },
};
```

### `src/data/repositories/userProfileRepo.ts`

```ts
import { db } from '../db';
import type { UserProfile, Struggle } from '../types';

export const userProfileRepo = {
  get(): Promise<UserProfile | undefined> {
    return db.userProfile.get('me');
  },

  async save(topStruggles: Struggle[]): Promise<void> {
    await db.userProfile.put({
      id: 'me',
      topStruggles,
      onboardedAt: Date.now(),
    });
  },

  async clear(): Promise<void> {
    await db.userProfile.clear();
  },
};
```

### `src/data/repositories/settingsRepo.ts`

```ts
import { db } from '../db';

export const settingsRepo = {
  async get<T>(key: string): Promise<T | undefined> {
    const row = await db.settings.get(key);
    return row?.value as T | undefined;
  },

  async set<T>(key: string, value: T): Promise<void> {
    await db.settings.put({ key, value });
  },
};
```

### Quick smoke test — `src/data/db.test.ts`

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto'; // pnpm add -D fake-indexeddb
import { db } from './db';
import { dailyLogRepo } from './repositories/dailyLogRepo';
import { emptyLevers, emptyResponses } from './types';

beforeEach(async () => {
  await db.dailyLogs.clear();
});

describe('dailyLogRepo', () => {
  it('upserts and reads back', async () => {
    await dailyLogRepo.upsert('2026-05-13', emptyLevers(), emptyResponses());
    const got = await dailyLogRepo.get('2026-05-13');
    expect(got?.date).toBe('2026-05-13');
    expect(got?.levers.stress).toBe(5);
  });

  it('upsert preserves createdAt on update', async () => {
    await dailyLogRepo.upsert('2026-05-13', emptyLevers(), emptyResponses());
    const first = await dailyLogRepo.get('2026-05-13');
    await new Promise((r) => setTimeout(r, 5));
    await dailyLogRepo.upsert('2026-05-13', { ...emptyLevers(), stress: 9 }, emptyResponses());
    const second = await dailyLogRepo.get('2026-05-13');
    expect(second?.createdAt).toBe(first?.createdAt);
    expect(second?.updatedAt).toBeGreaterThan(first!.updatedAt);
  });
});
```

Install the test dep: `pnpm add -D fake-indexeddb`.

Run: `pnpm test:run` — both tests should pass.

---

## 8. App Shell + Routing (1 hr)

### `src/lib/cn.ts`

```ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
```

### `src/lib/date.ts`

```ts
import { format } from 'date-fns';
export const todayKey = (): string => format(new Date(), 'yyyy-MM-dd');
export const toKey = (d: Date): string => format(d, 'yyyy-MM-dd');
```

### `src/app/shell/BottomTabBar.tsx`

```tsx
import { NavLink } from 'react-router-dom';
import { ClipboardEdit, Calendar, Sparkles, Settings } from 'lucide-react';
import { cn } from '@/lib/cn';

const tabs = [
  { to: '/', label: 'Log', icon: ClipboardEdit, end: true },
  { to: '/history', label: 'History', icon: Calendar },
  { to: '/insights', label: 'Insights', icon: Sparkles },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function BottomTabBar() {
  return (
    <nav className="fixed bottom-0 inset-x-0 border-t bg-white dark:bg-slate-900 dark:border-slate-800">
      <ul className="grid grid-cols-4 max-w-md mx-auto">
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 py-2 text-xs',
                  isActive ? 'text-primary' : 'text-slate-500'
                )
              }
            >
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
```

### `src/app/shell/AppShell.tsx`

```tsx
import { Outlet } from 'react-router-dom';
import { BottomTabBar } from './BottomTabBar';

export function AppShell() {
  return (
    <div className="min-h-full max-w-md mx-auto pb-16">
      <main className="px-4 pt-4">
        <Outlet />
      </main>
      <BottomTabBar />
    </div>
  );
}
```

### `src/app/routes.tsx`

```tsx
import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from './shell/AppShell';

// Day 1 placeholders — fleshed out on Day 2+
const LogPage = () => <h1 className="text-xl font-semibold">Daily Log (Day 2)</h1>;
const HistoryPage = () => <h1 className="text-xl font-semibold">History (Day 3)</h1>;
const InsightsPage = () => <h1 className="text-xl font-semibold">Insights (Day 4)</h1>;
const SettingsPage = () => <h1 className="text-xl font-semibold">Settings (Day 5)</h1>;

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <LogPage /> },
      { path: 'history', element: <HistoryPage /> },
      { path: 'insights', element: <InsightsPage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
]);
```

### `src/app/App.tsx`

```tsx
import { RouterProvider } from 'react-router-dom';
import { useEffect } from 'react';
import { router } from './routes';
import { requestPersistentStorage } from '@/data/db';

export function App() {
  useEffect(() => { requestPersistentStorage(); }, []);
  return <RouterProvider router={router} />;
}
```

### `src/main.tsx`

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './app/App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

### `index.html` — head metadata

Inside `<head>`:

```html
<meta name="theme-color" content="#7c6bd6" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<link rel="apple-touch-icon" href="/icons/icon-192.png" />
<title>PMOSync</title>
```

---

## 9. Verify PWA Installability (30 min)

```bash
pnpm build && pnpm preview
```

Open `http://localhost:4173` in Chrome. Then:

1. **DevTools → Application → Manifest** — must show no errors, all icons load.
2. **DevTools → Application → Service Workers** — `sw.js` is "activated and running."
3. **DevTools → Lighthouse → Progressive Web App** — run audit. Aim for ≥ 90 today (95+ on Day 5 after polish).
4. **Install prompt** — Chrome's address bar should show an install icon. Install it. App opens in standalone mode.
5. **Offline test** — turn off network in DevTools, reload the installed app. It must load fully.

If any of the above fails, fix before ending Day 1. The most common gotchas:

- Manifest errors: missing 192/512 icons, wrong MIME type.
- SW not registering in dev: that's expected unless `devOptions.enabled: true` is set (it is, in our config).
- Standalone display not working: check `display: 'standalone'` in manifest and verify `start_url` is `/`.

---

## 10. Commit + Push (15 min)

```bash
git add .
git commit -m "feat(day1): PWA shell, Dexie storage, app routing"
git push
```

Set up a GitHub Actions workflow for CI (lint + test) — small file, pays for itself:

### `.github/workflows/ci.yml`

```yaml
name: CI
on:
  push: { branches: [main] }
  pull_request: { branches: [main] }
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm test:run
      - run: pnpm build
```

Commit this too.

---

## Day 1 Definition of Done

- [ ] Netlify site exists, custom domain `pmosync.aioverflow.in` resolves over HTTPS (or explicitly deferred to Day 6)
- [ ] `pnpm dev` runs without errors
- [ ] `pnpm build` produces a valid PWA (`dist/sw.js`, `dist/manifest.webmanifest`)
- [ ] Manifest passes Chrome DevTools validation
- [ ] Service worker registers and serves the app offline after first load
- [ ] Bottom tab bar navigates between 4 placeholder pages
- [ ] Dexie schema initialized; `dailyLogRepo` unit tests pass
- [ ] `persistent-storage` requested on app boot
- [ ] Code pushed to `github.com/aioverflow/pmosync`
- [ ] CI workflow green on first push

If all checked: Day 1 ships. Onboarding and Daily Log start fresh Day 2.

---

## Things to Defer (do NOT do on Day 1)

- Final app icons → Day 5
- shadcn/ui component generator setup → install as needed on Day 2
- Netlify build/deploy hook-up → Day 6 (optional: do it now if Section 1 is done — it's free)
- Onboarding flow → Day 2
- Daily Log form UI → Day 2
- Theming refinement (dark mode polish) → Day 5

Resist the urge to over-engineer. The Day 1 deliverable is **infrastructure**, not features.
