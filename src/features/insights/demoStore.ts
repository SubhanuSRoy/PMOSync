import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { generateDemoLogs } from './demoSeed';
import type { DailyLog } from '@/data/types';

interface DemoState {
  enabled: boolean;
  demoLogs: DailyLog[]; // computed once on enable
  toggle: () => void;
  setEnabled: (v: boolean) => void;
}

export const useDemoStore = create<DemoState>()(
  persist(
    (set, get) => ({
      enabled: false,
      demoLogs: [],
      toggle: () => {
        const next = !get().enabled;
        set({ enabled: next, demoLogs: next ? generateDemoLogs() : [] });
      },
      setEnabled: (v) => {
        set({ enabled: v, demoLogs: v ? generateDemoLogs() : [] });
      },
    }),
    { name: 'pmosync-demo' },
  ),
);
