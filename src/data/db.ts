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

export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  return navigator.storage.persist();
}
