import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from './shell/AppShell';
import { Onboarding } from '@/features/onboarding/Onboarding';
import { OnboardingGate } from '@/features/onboarding/OnboardingGate';
import { LogPage } from '@/features/log/LogPage';
import { HistoryPage } from '@/features/history/HistoryPage';

const InsightsPage = () => <h1 className="text-xl font-semibold">Insights (Day 4)</h1>;
const SettingsPage = () => <h1 className="text-xl font-semibold">Settings (Day 5)</h1>;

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
