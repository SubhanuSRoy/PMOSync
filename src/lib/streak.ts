import type { DailyLog } from '@/data/types';
import { toKey } from './date';

/**
 * Consecutive days logged, counting back from today (or yesterday if
 * today isn't logged yet — the streak shouldn't punish you for opening
 * the app before you've logged).
 */
export function currentStreak(logs: DailyLog[], today: Date = new Date()): number {
  const dates = new Set(logs.map((l) => l.date));

  let streak = 0;
  const cursor = new Date(today);
  cursor.setHours(0, 0, 0, 0);

  // If today isn't logged yet, start counting from yesterday so an
  // unlogged morning doesn't visually break the run.
  if (!dates.has(toKey(cursor))) cursor.setDate(cursor.getDate() - 1);

  while (dates.has(toKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
