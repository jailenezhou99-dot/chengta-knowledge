import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module.js";
import { HealthController } from "./health.controller.js";
import { KnowledgeModule } from "./knowledge/knowledge.module.js";
import { MockChatController } from "./mock/chat.controller.js";
import { MockChatService } from "./mock/chat.service.js";

@Module({
  imports: [AuthModule, KnowledgeModule],
  controllers: [HealthController, MockChatController],
  providers: [MockChatService],
})
export class AppModule {}
