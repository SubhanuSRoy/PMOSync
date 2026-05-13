import { ThemeSetting } from './ThemeSetting';

export function SettingsPage() {
  return (
    <div className="space-y-6 pb-4">
      <header>
        <h1 className="text-[28px] font-bold tracking-tight text-text">Settings</h1>
        <p className="mt-1 text-sm text-text-muted">Tune PMOSync to your liking.</p>
      </header>

      <ThemeSetting />
    </div>
  );
}
