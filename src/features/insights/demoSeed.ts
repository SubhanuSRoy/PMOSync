import type { DailyLog } from '@/data/types';
import { subDays, format } from 'date-fns';

/**
 * 30 days of plausible PCOS-ish data with two strong patterns baked in,
 * so the Insights tab has something compelling to show on first visit:
 *   1) higher stress  → more brain fog (lag-0, strong positive)
 *   2) less sleep     → more cravings the next day (lag-1, strong)
 *
 * Other levers are noise. Deterministic — same seed every call.
 */
export function generateDemoLogs(): DailyLog[] {
  const out: DailyLog[] = [];
  const today = new Date();
  let seed = 42;
  const rand = () => {
    // tiny LCG for deterministic demo data
    seed = (seed * 1664525 + 1013904223) % 2 ** 32;
    return seed / 2 ** 32;
  };
  const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

  for (let i = 29; i >= 0; i--) {
    const date = format(subDays(today, i), 'yyyy-MM-dd');
    const stress = Math.round(1 + rand() * 9);
    const sleepHours = 5 + rand() * 4; // 5..9

    // Pattern 1: brain fog tracks stress (with a little noise).
    const brainFog = clamp(Math.round(stress / 2 + (rand() - 0.5) * 1.2), 1, 5);

    // Pattern 2: tomorrow's cravings spike when today's sleep is short.
    // We read "yesterday's" sleep when populating today, so the array
    // produces the lag-1 relationship.
    const yesterdaySleep = i < 29 ? out[out.length - 1].levers.sleepHours : 7;
    const cravingsBase = yesterdaySleep < 6.5 ? 4 : 2;
    const cravings = clamp(Math.round(cravingsBase + (rand() - 0.5) * 1.2), 1, 5);

    const now = Date.now() - i * 86_400_000;
    out.push({
      date,
      levers: {
        sugar: (['none', 'some', 'a_lot'] as const)[Math.floor(rand() * 3)],
        caffeineCups: Math.floor(rand() * 4),
        stress,
        sleepHours: Math.round(sleepHours * 2) / 2,
        sleepQuality: Math.round(1 + rand() * 4),
        exercise: (['none', 'low', 'high'] as const)[Math.floor(rand() * 3)],
        supplements: [],
      },
      responses: {
        energy: clamp(Math.round(8 - stress * 0.4 + (rand() - 0.5) * 2), 1, 10),
        skin: clamp(Math.round(3 + (rand() - 0.5) * 3), 1, 5),
        brainFog,
        cravings,
        mood: clamp(Math.round(5 - stress * 0.3 + (rand() - 0.5) * 2), 1, 5),
      },
      createdAt: now,
      updatedAt: now,
    });
  }
  return out;
}
