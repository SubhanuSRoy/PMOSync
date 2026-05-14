import { describe, it, expect } from 'vitest';
import { computeInsights } from './insights';
import type { FeatureDay } from './features';

function day(d: string, stress: number, brainFog: number): FeatureDay {
  return {
    date: d,
    levers: { sugar: 0, caffeineCups: 0, stress, sleepHours: 7, sleepQuality: 3, exercise: 0 },
    responses: { energy: 5, skin: 3, brainFog, cravings: 3, mood: 3 },
  };
}

describe('computeInsights', () => {
  it('returns empty when n < 14', () => {
    const days: FeatureDay[] = [];
    for (let i = 0; i < 10; i++) {
      const d = `2026-05-${String(i + 1).padStart(2, '0')}`;
      days.push(day(d, i, i / 2));
    }
    expect(computeInsights(days)).toHaveLength(0);
  });

  it('surfaces a strong positive correlation between stress and brain fog', () => {
    const days: FeatureDay[] = [];
    for (let i = 0; i < 20; i++) {
      const d = `2026-05-${String(i + 1).padStart(2, '0')}`;
      // brainFog ≈ stress / 2 — strong positive lag-0
      days.push(
        day(d, (i % 10) + 1, Math.min(5, Math.max(1, Math.round(((i % 10) + 1) / 2)))),
      );
    }
    const insights = computeInsights(days);
    const stressFog = insights.find(
      (i) => i.lever === 'stress' && i.response === 'brainFog',
    );
    expect(stressFog).toBeDefined();
    expect(stressFog!.r).toBeGreaterThan(0.4);
    expect(stressFog!.lag).toBe(0);
  });

  it('skips pairs with |r| < threshold', () => {
    const days: FeatureDay[] = [];
    for (let i = 0; i < 20; i++) {
      const d = `2026-05-${String(i + 1).padStart(2, '0')}`;
      // random-ish — should not cross 0.4
      days.push(day(d, ((i * 7) % 10) + 1, ((i * 11) % 5) + 1));
    }
    const insights = computeInsights(days);
    insights.forEach((i) => expect(Math.abs(i.r)).toBeGreaterThanOrEqual(0.4));
  });
});
