import { Sparkles, Lock } from 'lucide-react';
import { Card } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { MIN_PAIRS } from '@/lib/insights';
import { useInsights } from './useInsights';
import { useDemoStore } from './demoStore';
import { InsightCard } from './InsightCard';

export function InsightsPage() {
  const { insights, daysLogged, loading, error } = useInsights();
  const demoEnabled = useDemoStore((s) => s.enabled);
  const toggleDemo = useDemoStore((s) => s.toggle);

  const isLocked = !demoEnabled && daysLogged < MIN_PAIRS;

  return (
    <div className="space-y-6 pb-4">
      <header className="flex items-baseline justify-between">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-text">Insights</h1>
          <p className="mt-1 text-sm text-text-muted">
            The patterns hiding in your daily logs.
          </p>
        </div>
        {demoEnabled && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
            Demo data
          </span>
        )}
      </header>

      {isLocked && (
        <Card className="space-y-3 text-center">
          <Lock className="mx-auto h-8 w-8 text-text-muted" />
          <p className="font-medium text-text">
            {daysLogged} / {MIN_PAIRS} days logged
          </p>
          <p className="text-sm text-text-muted">
            Insights unlock after {MIN_PAIRS} days. The more you log, the sharper they
            get.
          </p>
          <Button variant="secondary" onClick={toggleDemo} className="w-full">
            <Sparkles className="mr-2 inline h-4 w-4" /> Try with demo data
          </Button>
        </Card>
      )}

      {!isLocked && (
        <div className="space-y-4">
          {error && (
            <Card className="space-y-1">
              <p className="text-sm font-medium text-text">
                Couldn't compute insights
              </p>
              <p className="text-sm text-text-muted">
                Something went wrong crunching your data. Reopen this tab to try
                again — your logs are untouched.
              </p>
            </Card>
          )}
          {loading && (
            <Card className="text-sm text-text-muted">Crunching numbers…</Card>
          )}
          {!loading && !error && insights.length === 0 && (
            <Card className="text-sm text-text-muted">
              No strong patterns found yet. Keep logging — patterns sharpen with more
              data.
            </Card>
          )}
          {!loading &&
            insights.map((i) => (
              <InsightCard key={`${i.lever}-${i.response}-${i.lag}`} insight={i} />
            ))}

          {!loading && insights.length > 0 && (
            <p className="px-1 text-xs text-text-muted">
              Correlations are not causation. Discuss patterns with your doctor before
              changing routines.
            </p>
          )}

          {demoEnabled && (
            <Button variant="ghost" onClick={toggleDemo} className="w-full">
              Exit demo mode
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
