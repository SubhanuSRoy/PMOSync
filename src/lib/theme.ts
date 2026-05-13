import { useSyncExternalStore } from 'react';

export type ThemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'pmosync.theme';
const VALID: readonly ThemePreference[] = ['system', 'light', 'dark'];

function isValid(v: unknown): v is ThemePreference {
  return typeof v === 'string' && (VALID as readonly string[]).includes(v);
}

/**
 * Read the user's saved preference. Safe to call before React mounts.
 * Defaults to 'system' when nothing is saved or storage is unavailable.
 */
export function readThemePreference(): ThemePreference {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return isValid(raw) ? raw : 'system';
  } catch {
    return 'system';
  }
}

/**
 * Apply the preference to <html data-theme="…">. Removing the attribute
 * (for 'system') lets the CSS `color-scheme: light dark` follow the OS.
 */
export function applyThemePreference(pref: ThemePreference): void {
  const root = document.documentElement;
  if (pref === 'system') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', pref);
  }
}

function writeThemePreference(pref: ThemePreference): void {
  try {
    localStorage.setItem(STORAGE_KEY, pref);
  } catch {
    /* ignore */
  }
}

// --- Reactive store backed by `useSyncExternalStore` ---

const listeners = new Set<() => void>();
let current: ThemePreference = 'system';

function notify() {
  for (const l of listeners) l();
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function getSnapshot(): ThemePreference {
  return current;
}

/** Initialize the store from storage and DOM. Call once at startup. */
export function initTheme(): void {
  current = readThemePreference();
  applyThemePreference(current);
}

export function setTheme(pref: ThemePreference): void {
  current = pref;
  applyThemePreference(pref);
  writeThemePreference(pref);
  notify();
}

export function useTheme(): ThemePreference {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/**
 * Returns the *effective* scheme — what the user actually sees, after
 * 'system' resolves against the OS preference. Reactive to OS changes.
 */
export function useResolvedTheme(): 'light' | 'dark' {
  const pref = useTheme();
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => {
      if (pref === 'light') return 'light';
      if (pref === 'dark') return 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
    },
    () => 'light',
  );
}
