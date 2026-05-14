import type { DailyLog, Levers, Responses } from '@/data/types';

// String-encoded levers get mapped to ordinal numeric values.
const SUGAR_MAP: Record<Levers['sugar'], number> = { none: 0, some: 1, a_lot: 2 };
const EXERCISE_MAP: Record<Levers['exercise'], number> = { none: 0, low: 1, high: 2 };

export type LeverKey = keyof NumericLevers;
export type ResponseKey = keyof Responses;

export interface NumericLevers {
  sugar: number;
  caffeineCups: number;
  stress: number;
  sleepHours: number;
  sleepQuality: number;
  exercise: number;
}

export const LEVER_KEYS: LeverKey[] = [
  'sugar',
  'caffeineCups',
  'stress',
  'sleepHours',
  'sleepQuality',
  'exercise',
];
export const RESPONSE_KEYS: ResponseKey[] = [
  'energy',
  'skin',
  'brainFog',
  'cravings',
  'mood',
];

export function leverVector(L: Levers): NumericLevers {
  return {
    sugar: SUGAR_MAP[L.sugar],
    caffeineCups: L.caffeineCups,
    stress: L.stress,
    sleepHours: L.sleepHours,
    sleepQuality: L.sleepQuality,
    exercise: EXERCISE_MAP[L.exercise],
  };
}

export function responseVector(R: Responses): Responses {
  return { ...R };
}

/** A day's full feature record, keyed by date. */
export interface FeatureDay {
  date: string;
  levers: NumericLevers;
  responses: Responses;
}

export function toFeatureDay(log: DailyLog): FeatureDay {
  return {
    date: log.date,
    levers: leverVector(log.levers),
    responses: responseVector(log.responses),
  };
}

/**
 * TRADE-OFF: sugar/exercise are 3-category enums, ordinal-coded above.
 * Pearson's r assumes interval data; with n >= 14 the rank-vs-interval
 * distinction barely matters, and ordinal-coded Pearson is a common
 * pragmatic shortcut. If real-user data exposes ordinality issues, swap
 * to Spearman — same API shape, different inner computation.
 *
 * Supplements (free-text tags) are intentionally excluded from v1
 * correlations — picking which tag becomes a feature is its own design
 * problem. Deferred to v1.1.
 */
