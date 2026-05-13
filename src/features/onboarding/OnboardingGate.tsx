import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { userProfileRepo } from '@/data/repositories/userProfileRepo';

type Status = 'loading' | 'onboarded' | 'new';

export function OnboardingGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const location = useLocation();

  useEffect(() => {
    userProfileRepo.get().then((p) => setStatus(p ? 'onboarded' : 'new'));
  }, []);

  if (status === 'loading') return null;
  if (status === 'new') return <Navigate to="/onboarding" replace state={{ from: location }} />;
  return <>{children}</>;
}
