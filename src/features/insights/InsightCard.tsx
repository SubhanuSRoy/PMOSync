import { AlertTriangle, TrendingUp } from 'lucide-react';
import { Card } from '@/ui/Card';
import { renderInsight } from '@/lib/insightCopy';
import type { Insight } from '@/lib/insights';
import { cn } from '@/lib/cn';

export function InsightCard({ insight }: { insight: Insight }) {
  const copy = renderInsight(insight);
  const Icon = copy.isWarning ? AlertTriangle : TrendingUp;
  return (
    <Card
      className={cn(
        'flex gap-3 p-4',
        copy.isWarning
          ? 'border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-900/20'
          : 'border-emerald-200 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-900/20',
      )}
    >
      <Icon
        className={cn(
          'mt-0.5 h-5 w-5 shrink-0',
          copy.isWarning ? 'text-amber-600' : 'text-emerald-600',
        )}
      />
      <div className="space-y-1">
        <p className="text-sm font-medium text-text">{copy.headline}</p>
        <p className="text-xs text-text-muted">{copy.detail}</p>
      </div>
    </Card>
  );
}
