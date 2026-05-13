import { Outlet } from 'react-router-dom';
import { BottomTabBar } from './BottomTabBar';

export function AppShell() {
  return (
    <div className="min-h-full max-w-md mx-auto pb-16">
      <main className="px-4 pt-4">
        <Outlet />
      </main>
      <BottomTabBar />
    </div>
  );
}
