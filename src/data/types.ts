export type LogDate = string;

export type SugarLevel = 'none' | 'some' | 'a_lot';
export type ExerciseType = 'none' | 'low' | 'high';

export interface Levers {
  sugar: SugarLevel;
  caffeineCups: number;
  stress: number;
  sleepHours: number;
  sleepQuality: number;
  exercise: ExerciseType;
  supplements: string[];
}

export interface Responses {
  energy: number;
  skin: number;
  brainFog: number;
  cravings: number;
  mood: number;
}

export interface DailyLog {
  date: LogDate;
  levers: Levers;
  responses: Responses;
  createdAt: number;
  updatedAt: number;
}

export type Struggle =
  | 'weight'
  | 'fatigue'
  | 'acne'
  | 'mood'
  | 'brain_fog'
  | 'cravings'
  | 'hirsutism'
  | 'sleep';

export interface UserProfile {
  id: 'me';
  topStruggles: Struggle[];
  onboardedAt: number;
}

export interface SettingsRow {
  key: string;
  value: unknown;
}

export const emptyLevers = (): Levers => ({
  sugar: 'none',
  caffeineCups: 0,
  stress: 5,
  sleepHours: 7,
  sleepQuality: 3,
  exercise: 'none',
  supplements: [],
});

export const emptyResponses = (): Responses => ({
  energy: 5,
  skin: 3,
  brainFog: 3,
  cravings: 3,
  mood: 3,
});
