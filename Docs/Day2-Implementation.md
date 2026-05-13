# Day 2 — Onboarding + Daily Log

**Goal:** End the day with (a) a 3-screen onboarding flow that persists `UserProfile`, (b) a fully functional Daily Log screen that saves Levers + Responses to Dexie, and (c) an "edit today's log" flow that pre-fills existing values.

**Prerequisite:** Day 1 complete — PWA shell, routing, Dexie repos all in place.

**Time budget:** ~8 hours.

---

## 0. Pre-flight (10 min)

- [ ] `git pull && pnpm install` — sync any Day-1 hotfixes
- [ ] `pnpm dev` runs cleanly
- [ ] `pnpm test:run` is green
- [ ] Verify Day-1 repos work in the browser: open DevTools console on the running app and run:

```js
const { dailyLogRepo } = await import('/src/data/repositories/dailyLogRepo.ts');
await dailyLogRepo.count(); // should be 0
```

---

## 1. Install shadcn-style Primitives We Need (20 min)

We're not pulling in the full shadcn CLI today. Instead, copy in only the primitives we'll use on Day 2: `Button`, `Slider`, `Input`, `Label`, `RadioGroup`, `Toggle` group, `Card`, `Toaster`.

```bash
pnpm add @radix-ui/react-slider @radix-ui/react-radio-group @radix-ui/react-toggle-group @radix-ui/react-label sonner
```

Create `src/ui/` with these minimal components:

### `src/ui/Button.tsx`

```tsx
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const variantStyles: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:bg-primary/90 disabled:opacity-50',
  secondary: 'bg-primary-soft text-primary hover:bg-primary-soft/80',
  ghost: 'bg-transparent text-slate-700 hover:bg-slate-100',
};

export const Button = forwardRef<HTMLButtonElement, Props>(
  ({ className, variant = 'primary', ...rest }, ref) => (
    <button
      ref={ref}
      className={cn(
        'h-11 rounded-xl px-5 text-sm font-medium transition active:scale-[0.98]',
        variantStyles[variant],
        className
      )}
      {...rest}
    />
  )
);
Button.displayName = 'Button';
```

### `src/ui/Slider.tsx`

```tsx
import * as RSlider from '@radix-ui/react-slider';
import { cn } from '@/lib/cn';

interface Props {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
}

export function Slider({ value, onChange, min = 1, max = 10, step = 1, className }: Props) {
  return (
    <RSlider.Root
      className={cn('relative flex h-6 w-full touch-none items-center', className)}
      value={[value]}
      onValueChange={([v]) => onChange(v)}
      min={min}
      max={max}
      step={step}
    >
      <RSlider.Track className="relative h-1.5 grow rounded-full bg-slate-200 dark:bg-slate-800">
        <RSlider.Range className="absolute h-full rounded-full bg-primary" />
      </RSlider.Track>
      <RSlider.Thumb
        className="block h-5 w-5 rounded-full border-2 border-primary bg-white shadow focus:outline-none"
        aria-label="value"
      />
    </RSlider.Root>
  );
}
```

### `src/ui/SegmentedControl.tsx` — used for sugar, exercise, sleep quality, etc.

```tsx
import { cn } from '@/lib/cn';

interface Option<T extends string | number> {
  value: T;
  label: string;
}

interface Props<T extends string | number> {
  value: T;
  onChange: (v: T) => void;
  options: Option<T>[];
  className?: string;
}

export function SegmentedControl<T extends string | number>({
  value, onChange, options, className,
}: Props<T>) {
  return (
    <div className={cn('inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800', className)}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            'flex-1 rounded-lg px-3 py-2 text-sm font-medium transition',
            o.value === value
              ? 'bg-white text-primary shadow-sm dark:bg-slate-700'
              : 'text-slate-600 dark:text-slate-300'
          )}
          aria-pressed={o.value === value}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
```

### `src/ui/Card.tsx`

```tsx
import { cn } from '@/lib/cn';
import type { HTMLAttributes } from 'react';

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900', className)}
      {...rest}
    />
  );
}

export function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
      {children}
    </label>
  );
}
```

### Wire up Sonner in `App.tsx`

```tsx
import { Toaster } from 'sonner';
// inside <App />
<>
  <RouterProvider router={router} />
  <Toaster position="top-center" richColors />
</>
```

---

## 2. Onboarding Flow (2 hr)

Three screens, one router-level guard. After completion, the user lands on `/` (Daily Log).

### 2.1 Routing

In `src/app/routes.tsx`, add an `/onboarding` route group **outside** the `AppShell` (no bottom tab bar during onboarding):

```tsx
import { Onboarding } from '@/features/onboarding/Onboarding';
import { OnboardingGate } from '@/features/onboarding/OnboardingGate';
// ...
export const router = createBrowserRouter([
  { path: '/onboarding/*', element: <Onboarding /> },
  {
    path: '/',
    element: <OnboardingGate><AppShell /></OnboardingGate>,
    children: [ /* ...existing... */ ],
  },
]);
```

### 2.2 The gate

### `src/features/onboarding/OnboardingGate.tsx`

```tsx
import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { userProfileRepo } from '@/data/repositories/userProfileRepo';

export function OnboardingGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<'loading' | 'onboarded' | 'new'>('loading');
  const location = useLocation();

  useEffect(() => {
    userProfileRepo.get().then((p) => setStatus(p ? 'onboarded' : 'new'));
  }, []);

  if (status === 'loading') return null;
  if (status === 'new') return <Navigate to="/onboarding" replace state={{ from: location }} />;
  return <>{children}</>;
}
```

### 2.3 The flow

Keep state in a small Zustand store so the user can hit Back without losing their picks.

### `src/features/onboarding/store.ts`

```ts
import { create } from 'zustand';
import type { Struggle } from '@/data/types';

interface OnboardingState {
  step: 1 | 2 | 3;
  struggles: Struggle[];
  setStep: (s: 1 | 2 | 3) => void;
  toggleStruggle: (s: Struggle) => void;
  reset: () => void;
}

export const useOnboardingStore = create<OnboardingState>((set) => ({
  step: 1,
  struggles: [],
  setStep: (step) => set({ step }),
  toggleStruggle: (s) => set((state) => {
    const has = state.struggles.includes(s);
    if (has) return { struggles: state.struggles.filter((x) => x !== s) };
    if (state.struggles.length >= 3) return state; // cap at 3
    return { struggles: [...state.struggles, s] };
  }),
  reset: () => set({ step: 1, struggles: [] }),
}));
```

### `src/features/onboarding/Onboarding.tsx`

```tsx
import { Routes, Route, Navigate } from 'react-router-dom';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { StrugglesScreen } from './screens/StrugglesScreen';
import { PrivacyScreen } from './screens/PrivacyScreen';

export function Onboarding() {
  return (
    <div className="min-h-screen max-w-md mx-auto px-6 py-8 flex flex-col">
      <Routes>
        <Route index element={<WelcomeScreen />} />
        <Route path="struggles" element={<StrugglesScreen />} />
        <Route path="privacy" element={<PrivacyScreen />} />
        <Route path="*" element={<Navigate to="." replace />} />
      </Routes>
    </div>
  );
}
```

### `src/features/onboarding/ProgressDots.tsx`

```tsx
export function ProgressDots({ step }: { step: 1 | 2 | 3 }) {
  return (
    <div className="flex justify-center gap-2 pb-6" aria-label={`Step ${step} of 3`}>
      {[1, 2, 3].map((n) => (
        <span
          key={n}
          className={`h-2 rounded-full transition-all ${n === step ? 'w-6 bg-primary' : 'w-2 bg-slate-300'}`}
        />
      ))}
    </div>
  );
}
```

### Screen 1 — `WelcomeScreen.tsx`

```tsx
import { useNavigate } from 'react-router-dom';
import { Button } from '@/ui/Button';
import { ProgressDots } from '../ProgressDots';

export function WelcomeScreen() {
  const nav = useNavigate();
  return (
    <>
      <ProgressDots step={1} />
      <div className="flex-1 flex flex-col justify-center text-center gap-4">
        <h1 className="text-3xl font-semibold">Your symptoms aren't random.</h1>
        <p className="text-slate-600 dark:text-slate-300">
          PMOSync helps you spot the lifestyle patterns behind your PCOS — privately, on your phone.
        </p>
      </div>
      <Button onClick={() => nav('/onboarding/struggles')}>Get started</Button>
    </>
  );
}
```

### Screen 2 — `StrugglesScreen.tsx`

```tsx
import { useNavigate } from 'react-router-dom';
import { Button } from '@/ui/Button';
import { ProgressDots } from '../ProgressDots';
import { useOnboardingStore } from '../store';
import type { Struggle } from '@/data/types';
import { cn } from '@/lib/cn';

const ALL: { value: Struggle; label: string }[] = [
  { value: 'weight', label: 'Weight' },
  { value: 'fatigue', label: 'Fatigue' },
  { value: 'acne', label: 'Acne' },
  { value: 'mood', label: 'Mood swings' },
  { value: 'brain_fog', label: 'Brain fog' },
  { value: 'cravings', label: 'Cravings' },
  { value: 'hirsutism', label: 'Hirsutism' },
  { value: 'sleep', label: 'Sleep' },
];

export function StrugglesScreen() {
  const nav = useNavigate();
  const { struggles, toggleStruggle } = useOnboardingStore();
  const canContinue = struggles.length === 3;

  return (
    <>
      <ProgressDots step={2} />
      <div className="flex-1 flex flex-col gap-4">
        <h2 className="text-2xl font-semibold">What do you want to track?</h2>
        <p className="text-slate-600 dark:text-slate-300">Pick your top 3.</p>
        <div className="grid grid-cols-2 gap-3 mt-2">
          {ALL.map((s) => {
            const selected = struggles.includes(s.value);
            const disabled = !selected && struggles.length >= 3;
            return (
              <button
                key={s.value}
                onClick={() => toggleStruggle(s.value)}
                disabled={disabled}
                className={cn(
                  'h-14 rounded-xl border-2 px-4 text-sm font-medium transition',
                  selected
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-slate-200 text-slate-700 hover:border-slate-300',
                  disabled && 'opacity-40'
                )}
                aria-pressed={selected}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>
      <Button onClick={() => nav('/onboarding/privacy')} disabled={!canContinue}>
        Continue ({struggles.length}/3)
      </Button>
    </>
  );
}
```

### Screen 3 — `PrivacyScreen.tsx`

```tsx
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, WifiOff, Lock } from 'lucide-react';
import { Button } from '@/ui/Button';
import { ProgressDots } from '../ProgressDots';
import { useOnboardingStore } from '../store';
import { userProfileRepo } from '@/data/repositories/userProfileRepo';
import { toast } from 'sonner';

export function PrivacyScreen() {
  const nav = useNavigate();
  const { struggles, reset } = useOnboardingStore();

  async function finish() {
    try {
      await userProfileRepo.save(struggles);
      reset();
      nav('/', { replace: true });
    } catch (e) {
      toast.error('Could not save profile. Please try again.');
    }
  }

  return (
    <>
      <ProgressDots step={3} />
      <div className="flex-1 flex flex-col gap-6 justify-center">
        <h2 className="text-2xl font-semibold text-center">Your data stays here.</h2>
        <ul className="space-y-4 text-slate-700 dark:text-slate-300">
          <li className="flex gap-3"><ShieldCheck className="text-primary mt-0.5" /><span><strong>No account.</strong> Nothing to sign up for.</span></li>
          <li className="flex gap-3"><WifiOff className="text-primary mt-0.5" /><span><strong>No servers.</strong> Your logs live in your browser's local storage.</span></li>
          <li className="flex gap-3"><Lock className="text-primary mt-0.5" /><span><strong>Open source.</strong> The code is on GitHub — you can audit every byte.</span></li>
        </ul>
        <p className="text-xs text-center text-slate-500 px-4">
          PMOSync is a wellness journal, not medical advice. Talk to your doctor about diagnoses and treatment.
        </p>
      </div>
      <Button onClick={finish}>Start tracking</Button>
    </>
  );
}
```

### Smoke test the flow

```bash
pnpm dev
```

- App boots → redirects to `/onboarding` (because no profile exists).
- Walk through 3 screens → land on `/`.
- DevTools → Application → IndexedDB → `pmosync` → `userProfile` → row with `id: 'me'` and your 3 picks.
- Refresh page: it should land you on `/` directly, **not** onboarding.

---

## 3. Daily Log Screen (3.5 hr)

This is the highest-leverage screen in the app. Goal: **complete a full day's log in ≤ 60 seconds**.

### 3.1 Form architecture decision

We use `react-hook-form` with a single form for the whole screen. No tabs. The "Levers" and "Responses" are stacked sections; the user scrolls once and saves.

### 3.2 The component

### `src/features/log/LogPage.tsx`

```tsx
import { useEffect } from 'react';
import { useForm, Controller, FormProvider } from 'react-hook-form';
import { toast } from 'sonner';
import { Card, FieldLabel } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { Slider } from '@/ui/Slider';
import { SegmentedControl } from '@/ui/SegmentedControl';
import { dailyLogRepo } from '@/data/repositories/dailyLogRepo';
import { emptyLevers, emptyResponses, type Levers, type Responses } from '@/data/types';
import { todayKey } from '@/lib/date';
import { SupplementsField } from './SupplementsField';

interface FormValues {
  levers: Levers;
  responses: Responses;
}

const defaultValues: FormValues = {
  levers: emptyLevers(),
  responses: emptyResponses(),
};

export function LogPage() {
  const date = todayKey();
  const methods = useForm<FormValues>({ defaultValues });
  const { control, handleSubmit, reset, formState: { isDirty, isSubmitting } } = methods;

  // Pre-fill from existing log for today (edit-in-place).
  useEffect(() => {
    dailyLogRepo.get(date).then((existing) => {
      if (existing) reset({ levers: existing.levers, responses: existing.responses });
    });
  }, [date, reset]);

  const onSubmit = handleSubmit(async (values) => {
    await dailyLogRepo.upsert(date, values.levers, values.responses);
    toast.success('Logged for today');
    reset(values); // mark form clean
  });

  return (
    <FormProvider {...methods}>
      <form onSubmit={onSubmit} className="space-y-6 pb-8">
        <header className="flex items-baseline justify-between">
          <h1 className="text-2xl font-semibold">Today</h1>
          <time className="text-sm text-slate-500">{date}</time>
        </header>

        <Card>
          <h2 className="text-base font-semibold mb-4">Levers</h2>
          <div className="space-y-5">
            <Controller
              control={control}
              name="levers.sugar"
              render={({ field }) => (
                <div>
                  <FieldLabel>Sugar intake</FieldLabel>
                  <SegmentedControl
                    value={field.value}
                    onChange={field.onChange}
                    options={[
                      { value: 'none', label: 'None' },
                      { value: 'some', label: 'Some' },
                      { value: 'a_lot', label: 'A lot' },
                    ]}
                    className="w-full"
                  />
                </div>
              )}
            />

            <Controller
              control={control}
              name="levers.caffeineCups"
              render={({ field }) => (
                <div>
                  <FieldLabel>Caffeine ({field.value} {field.value === 1 ? 'cup' : 'cups'})</FieldLabel>
                  <Slider value={field.value} onChange={field.onChange} min={0} max={6} step={1} />
                </div>
              )}
            />

            <Controller
              control={control}
              name="levers.stress"
              render={({ field }) => (
                <div>
                  <FieldLabel>Stress ({field.value}/10)</FieldLabel>
                  <Slider value={field.value} onChange={field.onChange} min={1} max={10} />
                </div>
              )}
            />

            <Controller
              control={control}
              name="levers.sleepHours"
              render={({ field }) => (
                <div>
                  <FieldLabel>Sleep ({field.value}h)</FieldLabel>
                  <Slider value={field.value} onChange={field.onChange} min={0} max={12} step={0.5} />
                </div>
              )}
            />

            <Controller
              control={control}
              name="levers.sleepQuality"
              render={({ field }) => (
                <div>
                  <FieldLabel>Sleep quality</FieldLabel>
                  <SegmentedControl
                    value={field.value}
                    onChange={field.onChange}
                    options={[1,2,3,4,5].map((n) => ({ value: n, label: String(n) }))}
                    className="w-full"
                  />
                </div>
              )}
            />

            <Controller
              control={control}
              name="levers.exercise"
              render={({ field }) => (
                <div>
                  <FieldLabel>Exercise</FieldLabel>
                  <SegmentedControl
                    value={field.value}
                    onChange={field.onChange}
                    options={[
                      { value: 'none', label: 'None' },
                      { value: 'low', label: 'Low impact' },
                      { value: 'high', label: 'High intensity' },
                    ]}
                    className="w-full"
                  />
                </div>
              )}
            />

            <Controller
              control={control}
              name="levers.supplements"
              render={({ field }) => (
                <div>
                  <FieldLabel>Supplements / Meds</FieldLabel>
                  <SupplementsField value={field.value} onChange={field.onChange} />
                </div>
              )}
            />
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-semibold mb-4">Responses</h2>
          <div className="space-y-5">
            <ResponseRow name="responses.energy" label="Energy" max={10} />
            <ResponseRow name="responses.skin" label="Skin clarity" max={5} />
            <ResponseRow name="responses.brainFog" label="Brain fog" max={5} />
            <ResponseRow name="responses.cravings" label="Cravings" max={5} />
            <ResponseRow name="responses.mood" label="Mood" max={5} />
          </div>
        </Card>

        <Button type="submit" disabled={!isDirty || isSubmitting} className="w-full">
          {isSubmitting ? 'Saving…' : 'Save today'}
        </Button>
      </form>
    </FormProvider>
  );
}

function ResponseRow({ name, label, max }: { name: `responses.${keyof Responses}`; label: string; max: number }) {
  const { control } = useForm(); // not used — pulled from context
  return (
    <Controller
      // @ts-expect-error — RHF generic; safe at runtime
      name={name}
      render={({ field }) => (
        <div>
          <FieldLabel>{label} ({field.value}/{max})</FieldLabel>
          <Slider value={field.value} onChange={field.onChange} min={1} max={max} />
        </div>
      )}
    />
  );
}
```

> **Note:** Refactor `ResponseRow` to take `control` from `useFormContext()` (since we have `FormProvider`) rather than `useForm()`. Quick fix:

```tsx
import { useFormContext } from 'react-hook-form';
// ...
function ResponseRow({ name, label, max }: { ... }) {
  const { control } = useFormContext<FormValues>();
  return (
    <Controller
      control={control}
      // @ts-expect-error
      name={name}
      render={({ field }) => ( /* same as above */ )}
    />
  );
}
```

### 3.3 Supplements field

Free-form chips. User types, hits Enter (or comma), and the tag gets added. Backspace on empty input removes the last tag.

### `src/features/log/SupplementsField.tsx`

```tsx
import { useState, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';

interface Props {
  value: string[];
  onChange: (v: string[]) => void;
}

export function SupplementsField({ value, onChange }: Props) {
  const [draft, setDraft] = useState('');

  function commit() {
    const tag = draft.trim();
    if (!tag) return;
    if (!value.includes(tag)) onChange([...value, tag]);
    setDraft('');
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commit(); }
    else if (e.key === 'Backspace' && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-2 dark:border-slate-700">
      {value.map((tag) => (
        <span key={tag} className="flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs text-primary">
          {tag}
          <button type="button" onClick={() => onChange(value.filter((t) => t !== tag))} aria-label={`Remove ${tag}`}>
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={commit}
        placeholder={value.length ? '' : 'Inositol, Metformin, Vitamin D…'}
        className="flex-1 min-w-[120px] bg-transparent text-sm outline-none"
      />
    </div>
  );
}
```

### 3.4 Wire it into routes

In `src/app/routes.tsx`:

```tsx
import { LogPage } from '@/features/log/LogPage';
// ...
{ index: true, element: <LogPage /> },
```

---

## 4. Test the End-to-End Flow (45 min)

Run manually:

1. Clear IndexedDB (`DevTools → Application → IndexedDB → pmosync → Delete`).
2. Reload → lands on onboarding.
3. Complete onboarding → lands on Daily Log.
4. Fill out the form. Hit "Save today." Toast appears.
5. Verify in IndexedDB: `dailyLogs` has one row with today's date.
6. Reload the page. The form should pre-fill with what you just saved.
7. Change one value. Save again. `updatedAt` advances, `createdAt` stays.

**Time yourself.** Open the Log screen on a fresh state and complete it as fast as you can. If it takes > 60 seconds even with practice, the form is too long or controls are too fiddly. Common fixes:
- Make `Slider` thumbs larger for thumb-friendly tapping (`h-6 w-6`).
- Tighten vertical spacing.
- Reorder fields so the most-changed ones (stress, sleep, mood) are on top.

---

## 5. Add a Couple of Tests (30 min)

Don't test UI exhaustively today, but lock in one integration test for the save flow.

### `src/features/log/LogPage.test.tsx`

```tsx
import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { LogPage } from './LogPage';
import { db } from '@/data/db';

beforeEach(async () => { await db.dailyLogs.clear(); });

describe('LogPage', () => {
  it('saves a log and persists across remount', async () => {
    const { unmount } = render(
      <MemoryRouter><LogPage /><Toaster /></MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /save today/i }));
    await waitFor(async () => {
      const count = await db.dailyLogs.count();
      expect(count).toBe(1);
    });

    unmount();
    render(<MemoryRouter><LogPage /></MemoryRouter>);
    // form should rehydrate — energy default is 5, just confirm value persisted
    const row = await db.dailyLogs.toArray();
    expect(row[0].responses.energy).toBe(5);
  });
});
```

Run: `pnpm test:run` — should be green.

---

## 6. Accessibility Pass (20 min)

Spend 20 minutes hardening:

- All inputs have associated `<label>` (or `aria-label`).
- Bottom-tab nav has `role="navigation"` and `aria-current="page"` on active link.
- Sliders have visible value text (already done — `Stress (5/10)`).
- Color contrast: ensure `primary` on white passes 4.5:1 (the lavender we chose does).
- Test keyboard nav: Tab order should be top→bottom, Enter should not submit while typing in the supplements input (already handled).

---

## 7. Commit + Push (10 min)

```bash
git add .
git commit -m "feat(day2): onboarding flow + daily log screen with upsert"
git push
```

CI should be green.

---

## Day 2 Definition of Done

- [ ] Fresh install routes to `/onboarding`
- [ ] Onboarding state survives screen-back navigation
- [ ] Exactly 3 struggles required to proceed past screen 2
- [ ] `UserProfile` saved to Dexie after onboarding
- [ ] Subsequent visits skip onboarding
- [ ] Daily Log renders all 7 Levers + 5 Responses
- [ ] Saving creates/updates today's `DailyLog` row
- [ ] Reopening today pre-fills the form with last-saved values
- [ ] `updatedAt` updates on save, `createdAt` is sticky
- [ ] Save button is disabled until form is dirty
- [ ] Toast confirms save
- [ ] Manual 60-second timing test passes
- [ ] `LogPage` integration test green in CI
- [ ] Pushed to main, CI green

---

## Things to Defer (do NOT do on Day 2)

- Editing **past** days (Day 3 — History tab handles this)
- Calendar heatmap (Day 3)
- Insights / correlations (Day 4)
- Settings, export, delete-all (Day 5)
- Theming refinement / dark mode polish (Day 5)
- Streak counter, daily reminder (Day 5 P1)

If a Lever or Response feels like it needs more fields (e.g., "what kind of supplement?"), resist. Ship the simple version. v1.1 can add structure.
