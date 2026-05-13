import { Outlet } from 'react-router-dom';
import { BottomTabBar } from './BottomTabBar';

export function AppShell() {
  return (
    <div className="min-h-full max-w-md mx-auto pb-24">
      <main className="px-5 pt-6">
        <Outlet />
      </main>
      <BottomTabBar />
    </div>
  );
}
