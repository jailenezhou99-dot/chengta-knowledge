import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { AnalyticsController } from "./analytics.controller.js";
import { ANALYTICS_REPOSITORY } from "./analytics.repository.js";
import { AnalyticsService } from "./analytics.service.js";
import { MemoryAnalyticsRepository } from "./memory-analytics.repository.js";

@Module({
  imports: [AuthModule],
  controllers: [AnalyticsController],
  providers: [
    { provide: ANALYTICS_REPOSITORY, useFactory: () => new MemoryAnalyticsRepository() },
    AnalyticsService,
  ],
})
export class AnalyticsModule {}
