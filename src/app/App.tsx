import { RouterProvider } from 'react-router-dom';
import { useEffect } from 'react';
import { Toaster } from 'sonner';
import { router } from './routes';
import { requestPersistentStorage } from '@/data/db';

export function App() {
  useEffect(() => {
    requestPersistentStorage();
  }, []);
  return (
    <>
      <RouterProvider router={router} />
      <Toaster position="top-center" richColors />
    </>
  );
}
