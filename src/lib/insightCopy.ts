import type { Insight } from './insights';

const LEVER_LABEL: Record<string, string> = {
  sugar: 'eat more sugar',
  caffeineCups: 'have more caffeine',
  stress: 'feel more stressed',
  sleepHours: 'sleep longer',
  sleepQuality: 'sleep better',
  exercise: 'do more intense exercise',
};

const RESPONSE_LABEL: Record<string, string> = {
  energy: 'energy',
  skin: 'skin clarity',
  brainFog: 'brain fog',
  cravings: 'cravings',
  mood: 'mood',
};

// Some responses are "good" things (energy, mood, skin) and some are "bad"
// (brain fog, cravings). The verb we use should match.
const IS_NEGATIVE_RESPONSE: Record<string, boolean> = {
  energy: false,
  skin: false,
  mood: false,
  brainFog: true,
  cravings: true,
};

export interface InsightCopy {
  headline: string;
  detail: string;
  isWarning: boolean;
}

export function renderInsight(i: Insight): InsightCopy {
  const leverPhrase = LEVER_LABEL[i.lever];
  const responseLabel = RESPONSE_LABEL[i.response];
  const responseIsBad = IS_NEGATIVE_RESPONSE[i.response];

  // direction & "good thing or bad thing happens" → verb
  // positive r + bad response = worse (warning)
  // positive r + good response = better
  // negative r + bad response = better
  // negative r + good response = worse (warning)
  const responseImproves =
    (i.direction === 'positive' && !responseIsBad) ||
    (i.direction === 'negative' && responseIsBad);

  const verb = responseImproves ? 'improves' : 'gets worse';
  const isWarning = !responseImproves;
  const lagSuffix = i.lag === 1 ? ' the next day' : '';
  const pct = Math.round(Math.abs(i.r) * 100);

  return {
    headline: `When you ${leverPhrase}, your ${responseLabel} tends to ${verb}${lagSuffix}.`,
    detail: `${pct}% correlation, based on ${i.n} days of data.`,
    isWarning,
  };
}
