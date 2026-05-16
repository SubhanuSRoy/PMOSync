import { useEffect, useMemo, useState } from 'react';
import * as Comlink from 'comlink';
import { useLiveQuery } from 'dexie-react-hooks';
import { subDays, format } from 'date-fns';
import { dailyLogRepo } from '@/data/repositories/dailyLogRepo';
import { toFeatureDay } from '@/lib/features';
import { recordDebug } from '@/lib/debugLog';
import type { Insight } from '@/lib/insights';
import type { InsightsWorkerApi } from '@/workers/insights.worker';
import { useDemoStore } from './demoStore';

let workerProxy: Comlink.Remote<InsightsWorkerApi> | null = null;
function getWorker() {
  if (workerProxy) return workerProxy;
  const w = new Worker(new URL('@/workers/insights.worker.ts', import.meta.url), {
    type: 'module',
  });
  workerProxy = Comlink.wrap<InsightsWorkerApi>(w);
  return workerProxy;
}

interface State {
  loading: boolean;
  error: boolean;
  insights: Insight[];
  daysLogged: number;
}

const WINDOW_DAYS = 30;

export function useInsights(): State {
  const demoEnabled = useDemoStore((s) => s.enabled);
  const demoLogs = useDemoStore((s) => s.demoLogs);

  // Reactive: re-run when logs change. Demo mode swaps the dataset but
  // never touches the real Dexie table.
  const logs = useLiveQuery(async () => {
    if (demoEnabled) return demoLogs;
    const to = format(new Date(), 'yyyy-MM-dd');
    const from = format(subDays(new Date(), WINDOW_DAYS - 1), 'yyyy-MM-dd');
    return dailyLogRepo.getInRange(from, to);
  }, [demoEnabled, demoLogs]);

  const days = useMemo(() => (logs ?? []).map(toFeatureDay), [logs]);

  // A stable signature of the current input — lets us tell whether the
  // worker result on hand matches the data we're looking at right now.
  const daysKey = useMemo(() => `${demoEnabled ? 'demo' : 'real'}:${JSON.stringify(days)}`, [
    demoEnabled,
    days,
  ]);

  const [result, setResult] = useState<{ key: string; insights: Insight[] }>({
    key: '',
    insights: [],
  });
  const [errorKey, setErrorKey] = useState<string | null>(null);

  useEffect(() => {
    if (!logs) return;
    let cancelled = false;
    getWorker()
      .compute(days)
      .then((res) => {
        if (!cancelled) setResult({ key: daysKey, insights: res });
      })
      .catch((err) => {
        if (!cancelled) {
          recordDebug('error', `Insights worker failed: ${String(err)}`);
          setErrorKey(daysKey);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [days, logs, daysKey]);

  const error = errorKey === daysKey;
  const loading = !error && (!logs || result.key !== daysKey);

  return {
    loading,
    error,
    insights: loading || error ? [] : result.insights,
    daysLogged: logs?.length ?? 0,
  };
}
