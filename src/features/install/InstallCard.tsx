import { useState } from 'react';
import { Share, Plus, X } from 'lucide-react';
import { Card } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { detectPlatform, isStandalone } from '@/lib/platform';
import { useInstallPrompt } from './useInstallPrompt';

const SNOOZE_KEY = 'pmosync-install-snooze';
const SNOOZE_MS = 7 * 86_400_000;

function readSnoozeUntil(): number {
  try {
    return Number(localStorage.getItem(SNOOZE_KEY) ?? 0);
  } catch {
    return 0;
  }
}

function writeSnooze(): void {
  try {
    localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_MS));
  } catch {
    /* ignore — snooze is best-effort */
  }
}

/**
 * Platform-aware "add to home screen" nudge.
 *  - Android / desktop Chrome → a real button wired to the native prompt.
 *  - iOS Safari → manual Share-sheet instructions (no programmatic prompt).
 *  - Already installed → renders nothing.
 * Pass `dismissible` to show an X that snoozes the card for 7 days.
 */
export function InstallCard({ dismissible = false }: { dismissible?: boolean }) {
  const platform = detectPlatform();
  const { available, promptInstall } = useInstallPrompt();
  const [hidden, setHidden] = useState(() => {
    if (isStandalone()) return true;
    if (!dismissible) return false;
    return Date.now() < readSnoozeUntil();
  });

  if (hidden) return null;

  function snooze() {
    writeSnooze();
    setHidden(true);
  }

  // iOS: no programmatic prompt — show manual instructions.
  if (platform === 'ios') {
    return (
      <Card className="relative space-y-2 bg-primary-soft/50">
        {dismissible && <DismissBtn onClick={snooze} />}
        <p className="text-sm font-medium text-text">Install for offline use</p>
        <p className="text-xs text-text-soft">
          Tap <Share className="inline h-3.5 w-3.5" /> below, then “Add to Home
          Screen” <Plus className="inline h-3.5 w-3.5" />.
        </p>
      </Card>
    );
  }

  // Android / desktop Chrome: programmatic prompt.
  if (available) {
    return (
      <Card className="relative space-y-2 bg-primary-soft/50">
        {dismissible && <DismissBtn onClick={snooze} />}
        <p className="text-sm font-medium text-text">Install PMOSync</p>
        <p className="text-xs text-text-soft">
          Add it to your home screen — works fully offline.
        </p>
        <Button onClick={promptInstall} className="w-full">
          Add to Home Screen
        </Button>
      </Card>
    );
  }

  return null; // already installed, or the browser doesn't support it
}

function DismissBtn({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Dismiss"
      className="absolute right-3 top-3 rounded-full p-1 text-text-muted transition hover:bg-surface-muted hover:text-text"
    >
      <X className="h-4 w-4" />
    </button>
  );
}
