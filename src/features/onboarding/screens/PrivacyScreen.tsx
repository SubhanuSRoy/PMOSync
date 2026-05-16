import { useNavigate } from 'react-router-dom';
import { ShieldCheck, WifiOff, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/ui/Button';
import { ProgressDots } from '../ProgressDots';
import { useOnboardingStore } from '../store';
import { userProfileRepo } from '@/data/repositories/userProfileRepo';
import { InstallCard } from '@/features/install/InstallCard';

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
        <h2 className="text-2xl font-bold tracking-tight text-center text-text">
          Your data stays here.
        </h2>
        <ul className="space-y-3 text-sm text-text-soft">
          <PromiseItem icon={ShieldCheck} title="No account">
            Nothing to sign up for.
          </PromiseItem>
          <PromiseItem icon={WifiOff} title="No servers">
            Your logs live in your browser's local storage.
          </PromiseItem>
          <PromiseItem icon={Lock} title="Open source">
            The code is on GitHub — you can audit every byte.
          </PromiseItem>
        </ul>
        <p className="text-xs text-center text-text-muted px-4">
          PMOSync is a wellness journal, not medical advice. Talk to your doctor
          about diagnoses and treatment.
        </p>
        <InstallCard />
      </div>
      <Button onClick={finish} className="w-full">
        Start tracking
      </Button>
    </>
  );
}

function PromiseItem({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof ShieldCheck;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex gap-3 rounded-2xl border border-border bg-surface p-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-strong">
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <div className="font-semibold text-text">{title}</div>
        <p className="text-text-muted">{children}</p>
      </div>
    </li>
  );
}
