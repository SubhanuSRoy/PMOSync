import { useNavigate } from 'react-router-dom';
import { Button } from '@/ui/Button';
import { ProgressDots } from '../ProgressDots';

export function WelcomeScreen() {
  const nav = useNavigate();
  return (
    <>
      <ProgressDots step={1} />
      <div className="flex-1 flex flex-col justify-center text-center gap-5">
        <div
          aria-hidden
          className="mx-auto h-16 w-16 rounded-2xl bg-gradient-to-br from-vivid-royal-500 via-majorelle-blue-500 to-dragonfruit-500 shadow-lg shadow-vivid-royal-500/30"
        />
        <h1 className="text-3xl font-bold tracking-tight text-text">
          Your symptoms aren't random.
        </h1>
        <p className="text-text-muted">
          PMOSync helps you spot the lifestyle patterns behind your PCOS —
          privately, on your phone.
        </p>
      </div>
      <Button onClick={() => nav('/onboarding/struggles')} className="w-full">
        Get started
      </Button>
    </>
  );
}
