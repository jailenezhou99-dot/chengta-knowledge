import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller.js";
import { MockChatController } from "./mock/chat.controller.js";
import { MockChatService } from "./mock/chat.service.js";

@Module({
  controllers: [HealthController, MockChatController],
  providers: [MockChatService],
})
export class AppModule {}
