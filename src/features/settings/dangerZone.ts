import { db } from '@/data/db';

/**
 * Wipe every table in a single transaction. With no profile left, the
 * onboarding gate takes over on the next load — the caller should follow
 * this with a hard reload so all in-memory stores reset too.
 */
export async function deleteAllData(): Promise<void> {
  await db.transaction(
    'rw',
    db.dailyLogs,
    db.userProfile,
    db.settings,
    async () => {
      await db.dailyLogs.clear();
      await db.userProfile.clear();
      await db.settings.clear();
    },
  );
}
