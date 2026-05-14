import { describe, it, expect } from 'vitest';
import { pearson } from './correlation';

describe('pearson', () => {
  it('returns 1.0 for perfectly correlated vectors', () => {
    expect(pearson([1, 2, 3, 4, 5], [2, 4, 6, 8, 10])!).toBeCloseTo(1.0, 5);
  });

  it('returns -1.0 for perfectly anti-correlated vectors', () => {
    expect(pearson([1, 2, 3, 4, 5], [5, 4, 3, 2, 1])!).toBeCloseTo(-1.0, 5);
  });

  it('returns ~0 for uncorrelated vectors', () => {
    const r = pearson([1, 2, 3, 4, 5, 6], [3, 1, 4, 1, 5, 9]);
    expect(Math.abs(r!)).toBeLessThan(0.7);
  });

  it('returns null when vector lengths differ', () => {
    expect(pearson([1, 2], [1, 2, 3])).toBeNull();
  });

  it('returns null when n < 2', () => {
    expect(pearson([1], [1])).toBeNull();
  });

  it('returns null when one vector has zero variance', () => {
    expect(pearson([1, 1, 1, 1], [1, 2, 3, 4])).toBeNull();
  });

  it('handles a known textbook example', () => {
    const r = pearson([4, 5, 6, 7, 8], [3, 4, 5, 6, 7]);
    expect(r!).toBeCloseTo(1.0, 5);
  });
});
