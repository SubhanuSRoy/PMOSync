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
