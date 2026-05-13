import { create } from 'zustand';
import type { Struggle } from '@/data/types';

interface OnboardingState {
  step: 1 | 2 | 3;
  struggles: Struggle[];
  setStep: (s: 1 | 2 | 3) => void;
  toggleStruggle: (s: Struggle) => void;
  reset: () => void;
}

export const useOnboardingStore = create<OnboardingState>((set) => ({
  step: 1,
  struggles: [],
  setStep: (step) => set({ step }),
  toggleStruggle: (s) =>
    set((state) => {
      const has = state.struggles.includes(s);
      if (has) return { struggles: state.struggles.filter((x) => x !== s) };
      if (state.struggles.length >= 3) return state;
      return { struggles: [...state.struggles, s] };
    }),
  reset: () => set({ step: 1, struggles: [] }),
}));
