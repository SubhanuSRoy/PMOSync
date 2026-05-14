/**
 * Pearson correlation coefficient between two equal-length numeric vectors.
 * Returns null if vectors are too short, lengths differ, or either has
 * zero variance (in which case correlation is undefined).
 */
export function pearson(xs: number[], ys: number[]): number | null {
  if (xs.length !== ys.length) return null;
  const n = xs.length;
  if (n < 2) return null;

  const meanX = mean(xs);
  const meanY = mean(ys);

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  if (denX === 0 || denY === 0) return null; // zero variance
  return num / Math.sqrt(denX * denY);
}

const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;
