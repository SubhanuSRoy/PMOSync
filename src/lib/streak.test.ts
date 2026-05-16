import { describe, expect, it } from 'vitest';
import { currentStreak } from './streak';
import { emptyLevers, emptyResponses, type DailyLog } from '@/data/types';

function log(date: string): DailyLog {
  return {
    date,
    levers: emptyLevers(),
    responses: emptyResponses(),
    createdAt: 0,
    updatedAt: 0,
  };
}

const TODAY = new Date('2026-05-14T10:00:00');

describe('currentStreak', () => {
  it('returns 0 for an empty history', () => {
    expect(currentStreak([], TODAY)).toBe(0);
  });

  it('counts an unbroken run ending today', () => {
    const logs = ['2026-05-12', '2026-05-13', '2026-05-14'].map(log);
    expect(currentStreak(logs, TODAY)).toBe(3);
  });

  it('holds the streak when today is not yet logged', () => {
    const logs = ['2026-05-12', '2026-05-13'].map(log);
    expect(currentStreak(logs, TODAY)).toBe(2);
  });

  it('breaks on a missing day', () => {
    const logs = ['2026-05-10', '2026-05-13', '2026-05-14'].map(log);
    expect(currentStreak(logs, TODAY)).toBe(2);
  });

  it('is 0 when the most recent log is older than yesterday', () => {
    const logs = ['2026-05-10', '2026-05-11'].map(log);
    expect(currentStreak(logs, TODAY)).toBe(0);
  });

  it('ignores future-dated entries', () => {
    const logs = ['2026-05-13', '2026-05-14', '2026-05-15'].map(log);
    expect(currentStreak(logs, TODAY)).toBe(2);
  });
});
