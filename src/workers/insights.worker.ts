import * as Comlink from 'comlink';
import { computeInsights, type ComputeOptions } from '@/lib/insights';
import type { FeatureDay } from '@/lib/features';

const api = {
  compute(days: FeatureDay[], opts?: ComputeOptions) {
    return computeInsights(days, opts);
  },
};

export type InsightsWorkerApi = typeof api;

Comlink.expose(api);
