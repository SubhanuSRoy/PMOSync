import { RouterProvider } from 'react-router-dom';
import { useEffect } from 'react';
import { Toaster } from 'sonner';
import { router } from './routes';
import { ErrorBoundary } from './ErrorBoundary';
import { requestPersistentStorage } from '@/data/db';
import { rearmReminderOnLoad } from '@/features/reminder/reminder';

export function App() {
  useEffect(() => {
    requestPersistentStorage();
    rearmReminderOnLoad();
  }, []);
  return (
    <ErrorBoundary>
      <RouterProvider router={router} />
      <Toaster position="top-center" richColors />
    </ErrorBoundary>
  );
}
