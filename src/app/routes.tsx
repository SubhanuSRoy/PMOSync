import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from './shell/AppShell';
import { Onboarding } from '@/features/onboarding/Onboarding';
import { OnboardingGate } from '@/features/onboarding/OnboardingGate';
import { LogPage } from '@/features/log/LogPage';
import { HistoryPage } from '@/features/history/HistoryPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { InsightsPage } from '@/features/insights/InsightsPage';

export const router = createBrowserRouter([
  { path: '/onboarding/*', element: <Onboarding /> },
  {
    path: '/',
    element: (
      <OnboardingGate>
        <AppShell />
      </OnboardingGate>
    ),
    children: [
      { index: true, element: <LogPage /> },
      { path: 'log/:date', element: <LogPage /> },
      { path: 'history', element: <HistoryPage /> },
      { path: 'insights', element: <InsightsPage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
]);
