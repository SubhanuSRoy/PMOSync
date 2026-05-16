import { db } from '@/data/db';

/**
 * Dump every table to a JSON file and trigger a browser download.
 * This is the PWA-native equivalent of a "share" — no backend involved.
 */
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

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pmosync-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
