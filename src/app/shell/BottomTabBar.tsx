import { NavLink } from 'react-router-dom';
import { ClipboardEdit, Calendar, Sparkles, Settings } from 'lucide-react';
import { cn } from '@/lib/cn';

const tabs = [
  { to: '/', label: 'Log', icon: ClipboardEdit, end: true },
  { to: '/history', label: 'History', icon: Calendar, end: false },
  { to: '/insights', label: 'Insights', icon: Sparkles, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
];

export function BottomTabBar() {
  return (
    <nav className="fixed bottom-0 inset-x-0 border-t bg-white dark:bg-deep-amethyst dark:border-indigo-ink">
      <ul className="grid grid-cols-4 max-w-md mx-auto">
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 py-2 text-xs',
                  isActive ? 'text-primary' : 'text-slate-500'
                )
              }
            >
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
