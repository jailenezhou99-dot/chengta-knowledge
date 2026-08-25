import type { AnalyticsEventRecord } from "./analytics.types.js";

export const ANALYTICS_REPOSITORY = Symbol("ANALYTICS_REPOSITORY");

export interface AnalyticsRepository {
  append(event: AnalyticsEventRecord): Promise<AnalyticsEventRecord>;
  list(): Promise<AnalyticsEventRecord[]>;
}
