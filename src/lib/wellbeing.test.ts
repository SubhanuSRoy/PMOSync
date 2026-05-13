import { describe, it, expect } from 'vitest';
import { wellbeingScore } from './wellbeing';
import { emptyResponses } from '@/data/types';

describe('wellbeingScore', () => {
  it('returns ~0.5 for neutral defaults', () => {
    expect(wellbeingScore(emptyResponses())).toBeCloseTo(0.5, 1);
  });

  it('returns 1.0 for a maximally-good day', () => {
    expect(
      wellbeingScore({ energy: 10, mood: 5, skin: 5, brainFog: 1, cravings: 1 })
    ).toBeCloseTo(1.0, 5);
  });

  it('returns 0.0 for a maximally-bad day', () => {
    expect(
      wellbeingScore({ energy: 1, mood: 1, skin: 1, brainFog: 5, cravings: 5 })
    ).toBeCloseTo(0.0, 5);
  });

  it('inverts brain fog correctly', () => {
    const high = wellbeingScore({ energy: 5, mood: 3, skin: 3, brainFog: 1, cravings: 3 });
    const low = wellbeingScore({ energy: 5, mood: 3, skin: 3, brainFog: 5, cravings: 3 });
    expect(high).toBeGreaterThan(low);
  });
});
