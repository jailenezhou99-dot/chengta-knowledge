import { AiQuestionService, createKnowledgeProvider } from "@chengta/ai";
import type { PrismaClient } from "@chengta/database";
import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { PRISMA_CLIENT } from "../database/database.tokens.js";
import { ChatController } from "./chat.controller.js";
import { ChatService } from "./chat.service.js";
import { AI_QUESTION_SERVICE } from "./chat.tokens.js";
import { DatabaseKnowledgeProvider } from "./database-knowledge.provider.js";

@Module({
  imports: [AuthModule],
  controllers: [ChatController],
  providers: [
    {
      provide: AI_QUESTION_SERVICE,
      inject: [PRISMA_CLIENT],
      useFactory: (prisma: PrismaClient | null) => {
        const selection = process.env.KNOWLEDGE_PROVIDER ?? (prisma ? "database" : "mock");
        const provider =
          selection === "database" && prisma
            ? new DatabaseKnowledgeProvider(prisma)
            : createKnowledgeProvider({ ...process.env, KNOWLEDGE_PROVIDER: selection });
        return new AiQuestionService(provider);
      },
    },
    ChatService,
  ],
})
export class ChatModule {}
