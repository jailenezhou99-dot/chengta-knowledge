import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module.js";
import { ChatModule } from "./chat/chat.module.js";
import { HealthController } from "./health.controller.js";
import { KnowledgeModule } from "./knowledge/knowledge.module.js";

@Module({
  imports: [AuthModule, ChatModule, KnowledgeModule],
  controllers: [HealthController],
})
export class AppModule {}
