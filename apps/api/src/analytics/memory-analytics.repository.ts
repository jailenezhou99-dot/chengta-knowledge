import type { AnalyticsRepository } from "./analytics.repository.js";
import type { AnalyticsEventRecord } from "./analytics.types.js";

export class MemoryAnalyticsRepository implements AnalyticsRepository {
  private readonly events = new Map<string, AnalyticsEventRecord>();

  async append(event: AnalyticsEventRecord) {
    const existing = this.events.get(event.id);
    if (existing) return structuredClone(existing);
    this.events.set(event.id, structuredClone(event));
    return structuredClone(event);
  }

  async list() {
    return structuredClone([...this.events.values()]);
  }
}
