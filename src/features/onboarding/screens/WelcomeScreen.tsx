import { useNavigate } from 'react-router-dom';
import { Button } from '@/ui/Button';
import { ProgressDots } from '../ProgressDots';

export function WelcomeScreen() {
  const nav = useNavigate();
  return (
    <>
      <ProgressDots step={1} />
      <div className="flex-1 flex flex-col justify-center text-center gap-4">
        <h1 className="text-3xl font-semibold">Your symptoms aren't random.</h1>
        <p className="text-slate-600 dark:text-slate-300">
          PMOSync helps you spot the lifestyle patterns behind your PCOS — privately, on your phone.
        </p>
      </div>
      <Button onClick={() => nav('/onboarding/struggles')}>Get started</Button>
    </>
  );
}
