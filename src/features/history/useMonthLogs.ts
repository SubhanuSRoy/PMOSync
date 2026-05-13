import { useLiveQuery } from 'dexie-react-hooks';
import { startOfMonth, endOfMonth } from 'date-fns';
import { dailyLogRepo } from '@/data/repositories/dailyLogRepo';
import { toKey } from '@/lib/date';
import type { DailyLog } from '@/data/types';

/**
 * Returns a Map<YYYY-MM-DD, DailyLog> for the month containing `anchor`.
 * Re-renders automatically when the underlying Dexie data changes.
 */
export function useMonthLogs(anchor: Date): Map<string, DailyLog> | undefined {
  return useLiveQuery(async () => {
    const from = toKey(startOfMonth(anchor));
    const to = toKey(endOfMonth(anchor));
    const logs = await dailyLogRepo.getInRange(from, to);
    return new Map(logs.map((l) => [l.date, l]));
  }, [anchor.getFullYear(), anchor.getMonth()]);
}
