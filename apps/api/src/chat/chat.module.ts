import { AiQuestionService, createKnowledgeProvider } from "@chengta/ai";
import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { ChatController } from "./chat.controller.js";
import { ChatService } from "./chat.service.js";
import { AI_QUESTION_SERVICE } from "./chat.tokens.js";

@Module({
  imports: [AuthModule],
  controllers: [ChatController],
  providers: [
    {
      provide: AI_QUESTION_SERVICE,
      useFactory: () => new AiQuestionService(createKnowledgeProvider(process.env)),
    },
    ChatService,
  ],
})
export class ChatModule {}
