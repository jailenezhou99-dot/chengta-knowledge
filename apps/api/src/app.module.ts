import { Module } from "@nestjs/common";
import { AnalyticsModule } from "./analytics/analytics.module.js";
import { AuthModule } from "./auth/auth.module.js";
import { ChatModule } from "./chat/chat.module.js";
import { DatabaseModule } from "./database/database.module.js";
import { HealthController } from "./health.controller.js";
import { KnowledgeModule } from "./knowledge/knowledge.module.js";
import { StorageModule } from "./storage/storage.module.js";

@Module({
  imports: [
    DatabaseModule,
    StorageModule,
    AnalyticsModule,
    AuthModule,
    ChatModule,
    KnowledgeModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
