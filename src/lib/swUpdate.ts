import { registerSW } from 'virtual:pwa-register';
import { toast } from 'sonner';

/**
 * Register the service worker and let the user opt in to refreshes.
 *
 * The plugin runs the update check on registration; whenever the
 * deployed SW differs from the installed one, the new SW installs in
 * the background and parks in the 'waiting' state. We then surface a
 * sticky toast — accepting it calls `updateSW(true)`, which sends
 * SKIP_WAITING and reloads the page so the next paint is fully on the
 * new bundle. Declining (or ignoring) keeps the user on the current
 * version; they'll get the same toast again on the next cold start.
 */
export function registerServiceWorker(): void {
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      // Fixed id: if a second update lands while the user is still on
      // the same session, sonner replaces this toast in place rather
      // than stacking a stale duplicate on top. updateSW() always
      // targets the latest waiting SW regardless of which call to
      // onNeedRefresh produced the visible toast.
      toast('Update available', {
        id: 'sw-update',
        description: 'A new version of PMOSync is ready.',
        action: {
          label: 'Refresh',
          onClick: () => {
            void updateSW(true);
          },
        },
        duration: Infinity,
      });
    },
    onOfflineReady() {
      toast.success('Ready to work offline');
    },
  });
}
