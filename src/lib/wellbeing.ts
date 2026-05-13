import type { DailyLog, Responses } from '@/data/types';

/**
 * Aggregate well-being score for a day, on a 0..1 scale.
 * Higher = better day. Used only to drive heatmap color intensity —
 * not an insight or clinical metric.
 *
 * Components (all rescaled to 0..1, then averaged):
 *  + energy (1-10), mood (1-5), skin (1-5)
 *  − brainFog (1-5), cravings (1-5)
 */
export function wellbeingScore(responses: Responses): number {
  const norm = (v: number, min: number, max: number) => (v - min) / (max - min);
  const energy = norm(responses.energy, 1, 10);
  const mood = norm(responses.mood, 1, 5);
  const skin = norm(responses.skin, 1, 5);
  const brainFog = 1 - norm(responses.brainFog, 1, 5);
  const cravings = 1 - norm(responses.cravings, 1, 5);
  return clamp01((energy + mood + skin + brainFog + cravings) / 5);
}

export function scoreFromLog(log: DailyLog): number {
  return wellbeingScore(log.responses);
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
