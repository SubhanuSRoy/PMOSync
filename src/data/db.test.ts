import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { db } from './db';
import { dailyLogRepo } from './repositories/dailyLogRepo';
import { emptyLevers, emptyResponses } from './types';

beforeEach(async () => {
  await db.dailyLogs.clear();
});

describe('dailyLogRepo', () => {
  it('upserts and reads back', async () => {
    await dailyLogRepo.upsert('2026-05-13', emptyLevers(), emptyResponses());
    const got = await dailyLogRepo.get('2026-05-13');
    expect(got?.date).toBe('2026-05-13');
    expect(got?.levers.stress).toBe(5);
  });

  it('upsert preserves createdAt on update', async () => {
    await dailyLogRepo.upsert('2026-05-13', emptyLevers(), emptyResponses());
    const first = await dailyLogRepo.get('2026-05-13');
    await new Promise((r) => setTimeout(r, 5));
    await dailyLogRepo.upsert(
      '2026-05-13',
      { ...emptyLevers(), stress: 9 },
      emptyResponses()
    );
    const second = await dailyLogRepo.get('2026-05-13');
    expect(second?.createdAt).toBe(first?.createdAt);
    expect(second?.updatedAt).toBeGreaterThan(first!.updatedAt);
  });
});
