import { settingsRepo } from '@/data/repositories/settingsRepo';
import { detectPlatform } from '@/lib/platform';

const HOUR_KEY = 'reminderHour';
const ENABLED_KEY = 'reminderEnabled';

let timer: number | null = null;

/** Cancel any scheduled wake-up. Idempotent. */
function clear(): void {
  if (timer !== null) {
    window.clearTimeout(timer);
    timer = null;
  }
}

/**
 * setTimeout-based scheduler: fire once at the next occurrence of `hour`,
 * then re-arm. PWAs don't run reliably in the background, so this only
 * works while the app is open or recently opened — surface that to users.
 */
function scheduleNext(hour: number): void {
  clear();
  const now = new Date();
  const next = new Date();
  next.setHours(hour, 0, 0, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  const ms = next.getTime() - now.getTime();
  timer = window.setTimeout(() => {
    try {
      new Notification('PMOSync', {
        body: 'Time to log your levers & responses 🌙',
        icon: '/icons/icon-192.png',
      });
    } catch {
      /* permission revoked between schedule and fire — ignore */
    }
    scheduleNext(hour);
  }, ms);
}

export async function enableDailyReminder(hour = 20): Promise<boolean> {
  if (detectPlatform() === 'ios') return false; // unsupported in v1
  if (!('Notification' in window)) return false;

  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return false;

  await settingsRepo.set(HOUR_KEY, hour);
  await settingsRepo.set(ENABLED_KEY, true);
  scheduleNext(hour);
  return true;
}

export async function disableDailyReminder(): Promise<void> {
  clear();
  await settingsRepo.set(ENABLED_KEY, false);
}

export async function isReminderEnabled(): Promise<boolean> {
  return (await settingsRepo.get<boolean>(ENABLED_KEY)) ?? false;
}

export async function getReminderHour(): Promise<number | undefined> {
  return settingsRepo.get<number>(HOUR_KEY);
}

/** Re-arm a previously-saved reminder when the app loads. Best-effort. */
export async function rearmReminderOnLoad(): Promise<void> {
  if (detectPlatform() === 'ios') return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const enabled = await settingsRepo.get<boolean>(ENABLED_KEY);
  const hour = await settingsRepo.get<number>(HOUR_KEY);
  if (enabled && typeof hour === 'number') scheduleNext(hour);
}
