import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Download, Trash2, Sparkles, Bug, Code2, HeartPulse, Bell } from 'lucide-react';
import { Card } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { cn } from '@/lib/cn';
import { getDebugLog } from '@/lib/debugLog';
import { versionLine } from '@/lib/version';
import { useDemoStore } from '@/features/insights/demoStore';
import { detectPlatform } from '@/lib/platform';
import {
  enableDailyReminder,
  disableDailyReminder,
  isReminderEnabled,
  getReminderHour,
} from '@/features/reminder/reminder';
import { ThemeSetting } from './ThemeSetting';
import { exportAllData } from './exportData';
import { deleteAllData } from './dangerZone';

const REPO_URL = 'https://github.com/aioverflow/pmosync';

export function SettingsPage() {
  const demoEnabled = useDemoStore((s) => s.enabled);
  const toggleDemo = useDemoStore((s) => s.toggle);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [debugOpen, setDebugOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  const reminderEnabled = useLiveQuery(isReminderEnabled, [], false);
  const reminderHour = useLiveQuery(getReminderHour, [], undefined);
  const platform = detectPlatform();
  const reminderSupported = platform !== 'ios' && typeof window !== 'undefined' && 'Notification' in window;

  async function toggleReminder() {
    if (reminderEnabled) {
      await disableDailyReminder();
      toast.success('Reminder off');
    } else {
      const ok = await enableDailyReminder(20);
      if (ok) toast.success('Reminder set for 8 PM');
      else toast.error('Permission denied. Enable notifications in your browser.');
    }
  }

  async function handleExport() {
    try {
      await exportAllData();
      toast.success('Export downloaded');
    } catch {
      toast.error('Export failed. Try again.');
    }
  }

  async function handleDelete() {
    if (confirmText !== 'DELETE') return;
    try {
      await deleteAllData();
      window.location.href = '/';
    } catch {
      toast.error('Delete failed. Try again.');
    }
  }

  return (
    <div className="space-y-6 pb-4">
      <header>
        <h1 className="text-[28px] font-bold tracking-tight text-text">Settings</h1>
        <p className="mt-1 text-sm text-text-muted">Tune PMOSync to your liking.</p>
      </header>

      <ThemeSetting />

      <Card className="space-y-4">
        <SettingRow
          icon={Download}
          label="Export my data"
          desc="Download everything as a JSON file."
          onClick={handleExport}
        />
        <SettingRow
          icon={Sparkles}
          label={demoEnabled ? 'Demo mode: ON' : 'Demo mode: OFF'}
          desc="Preview Insights with sample data."
          onClick={toggleDemo}
        />
        {reminderSupported && (
          <SettingRow
            icon={Bell}
            label={
              reminderEnabled
                ? `Daily reminder: ${formatHour(reminderHour ?? 20)}`
                : 'Daily reminder: OFF'
            }
            desc="Best-effort — fires only while the app has been opened recently."
            onClick={toggleReminder}
          />
        )}
        <SettingRow
          icon={Bug}
          label="Debug log"
          desc="Copy recent errors to report an issue."
          onClick={() => setDebugOpen(true)}
        />
      </Card>

      <Card className="space-y-4 border-danger-border">
        <SettingRow
          icon={Trash2}
          label="Delete all data"
          desc="Permanently erase everything. Cannot be undone."
          danger
          onClick={() => setConfirmOpen(true)}
        />
      </Card>

      <Card className="space-y-2 text-sm text-text-muted">
        <a
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 transition hover:text-text-soft"
        >
          <Code2 className="h-4 w-4" /> Open source on GitHub
        </a>
        <a
          href={`${REPO_URL}#privacy`}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 transition hover:text-text-soft"
        >
          <HeartPulse className="h-4 w-4" /> Medical disclaimer &amp; privacy
        </a>
        <p className="pt-2 text-xs">
          PMOSync <span className="font-mono">{versionLine()}</span> — MIT licensed.
          Your data never leaves this device.
        </p>
      </Card>

      {/* Delete confirmation */}
      <Sheet
        open={confirmOpen}
        onOpenChange={(o) => {
          setConfirmOpen(o);
          if (!o) setConfirmText('');
        }}
        title="Delete all data?"
        footer={
          <Button
            className="w-full bg-danger text-white shadow-none hover:bg-danger hover:brightness-110"
            disabled={confirmText !== 'DELETE'}
            onClick={handleDelete}
          >
            Permanently delete
          </Button>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-text-soft">
            This erases every log, your profile, and all settings. It cannot be
            undone. Consider exporting first.
          </p>
          <p className="text-sm font-medium text-text">
            Type <span className="font-mono">DELETE</span> to confirm:
          </p>
          <input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            placeholder="DELETE"
            aria-label="Type DELETE to confirm"
          />
        </div>
      </Sheet>

      {/* Debug log */}
      <Sheet
        open={debugOpen}
        onOpenChange={setDebugOpen}
        title="Debug log"
        footer={
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => {
              navigator.clipboard.writeText(getDebugLog());
              toast.success('Copied');
            }}
          >
            Copy to clipboard
          </Button>
        }
      >
        <textarea
          readOnly
          value={getDebugLog()}
          className="h-48 w-full rounded-xl border border-border bg-surface-muted p-2 font-mono text-xs text-text-soft"
        />
      </Sheet>
    </div>
  );
}

function formatHour(h: number): string {
  const am = h < 12;
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr} ${am ? 'AM' : 'PM'}`;
}

function SettingRow({
  icon: Icon,
  label,
  desc,
  onClick,
  danger,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  desc: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-start gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <Icon
        className={cn(
          'mt-0.5 h-5 w-5 shrink-0',
          danger ? 'text-danger' : 'text-primary',
        )}
      />
      <span>
        <span
          className={cn(
            'block text-sm font-medium',
            danger ? 'text-danger' : 'text-text',
          )}
        >
          {label}
        </span>
        <span className="block text-xs text-text-muted">{desc}</span>
      </span>
    </button>
  );
}
