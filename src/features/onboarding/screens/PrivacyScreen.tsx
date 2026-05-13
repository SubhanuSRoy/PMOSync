import { useNavigate } from 'react-router-dom';
import { ShieldCheck, WifiOff, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/ui/Button';
import { ProgressDots } from '../ProgressDots';
import { useOnboardingStore } from '../store';
import { userProfileRepo } from '@/data/repositories/userProfileRepo';

export function PrivacyScreen() {
  const nav = useNavigate();
  const { struggles, reset } = useOnboardingStore();

  async function finish() {
    try {
      await userProfileRepo.save(struggles);
      reset();
      nav('/', { replace: true });
    } catch {
      toast.error('Could not save profile. Please try again.');
    }
  }

  return (
    <>
      <ProgressDots step={3} />
      <div className="flex-1 flex flex-col gap-6 justify-center">
        <h2 className="text-2xl font-semibold text-center">Your data stays here.</h2>
        <ul className="space-y-4 text-slate-700 dark:text-slate-300">
          <li className="flex gap-3">
            <ShieldCheck className="text-primary mt-0.5 shrink-0" />
            <span>
              <strong>No account.</strong> Nothing to sign up for.
            </span>
          </li>
          <li className="flex gap-3">
            <WifiOff className="text-primary mt-0.5 shrink-0" />
            <span>
              <strong>No servers.</strong> Your logs live in your browser's local storage.
            </span>
          </li>
          <li className="flex gap-3">
            <Lock className="text-primary mt-0.5 shrink-0" />
            <span>
              <strong>Open source.</strong> The code is on GitHub — you can audit every byte.
            </span>
          </li>
        </ul>
        <p className="text-xs text-center text-slate-500 px-4">
          PMOSync is a wellness journal, not medical advice. Talk to your doctor about diagnoses and
          treatment.
        </p>
      </div>
      <Button onClick={finish}>Start tracking</Button>
    </>
  );
}
