import type { PrismaClient } from "@chengta/database";
import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { PRISMA_CLIENT } from "../database/database.tokens.js";
import { AnalyticsController } from "./analytics.controller.js";
import { ANALYTICS_REPOSITORY } from "./analytics.repository.js";
import { AnalyticsService } from "./analytics.service.js";
import { MemoryAnalyticsRepository } from "./memory-analytics.repository.js";
import { PrismaAnalyticsRepository } from "./prisma-analytics.repository.js";

@Module({
  imports: [AuthModule],
  controllers: [AnalyticsController],
  providers: [
    {
      provide: ANALYTICS_REPOSITORY,
      inject: [PRISMA_CLIENT],
      useFactory: (prisma: PrismaClient | null) =>
        prisma ? new PrismaAnalyticsRepository(prisma) : new MemoryAnalyticsRepository(),
    },
    AnalyticsService,
  ],
})
export class AnalyticsModule {}
