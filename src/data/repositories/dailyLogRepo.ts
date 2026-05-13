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
