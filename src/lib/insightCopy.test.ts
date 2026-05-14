import { describe, it, expect } from 'vitest';
import { renderInsight } from './insightCopy';
import type { Insight } from './insights';

const base: Insight = {
  lever: 'stress',
  response: 'brainFog',
  r: 0.6,
  lag: 0,
  n: 20,
  direction: 'positive',
};

describe('renderInsight', () => {
  it('flags positive r on a negative response as a warning', () => {
    const c = renderInsight(base);
    expect(c.isWarning).toBe(true);
    expect(c.headline).toMatch(/gets worse/);
    expect(c.detail).toContain('60%');
  });

  it('frames positive r on a positive response as improvement', () => {
    const c = renderInsight({ ...base, response: 'energy' });
    expect(c.isWarning).toBe(false);
    expect(c.headline).toMatch(/improves/);
  });

  it('frames negative r on a negative response as improvement', () => {
    const c = renderInsight({ ...base, lever: 'sleepHours', direction: 'negative' });
    expect(c.isWarning).toBe(false);
    expect(c.headline).toMatch(/improves/);
  });

  it('frames negative r on a positive response as a warning', () => {
    const c = renderInsight({
      ...base,
      lever: 'sleepHours',
      response: 'energy',
      direction: 'negative',
    });
    expect(c.isWarning).toBe(true);
    expect(c.headline).toMatch(/gets worse/);
  });

  it('appends "the next day" for lag-1 insights', () => {
    const c = renderInsight({ ...base, lag: 1 });
    expect(c.headline).toMatch(/the next day/);
  });
});
