import type { PrismaClient } from "@chengta/database";
import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { PRISMA_CLIENT } from "../database/database.tokens.js";
import { KnowledgeController } from "./knowledge.controller.js";
import { KNOWLEDGE_REPOSITORY } from "./knowledge.repository.js";
import { KnowledgeService } from "./knowledge.service.js";
import { KnowledgeUploadService } from "./knowledge-upload.service.js";
import { MemoryKnowledgeRepository } from "./memory-knowledge.repository.js";
import { PrismaKnowledgeRepository } from "./prisma-knowledge.repository.js";

@Module({
  imports: [AuthModule],
  controllers: [KnowledgeController],
  providers: [
    {
      provide: KNOWLEDGE_REPOSITORY,
      inject: [PRISMA_CLIENT],
      useFactory: (prisma: PrismaClient | null) =>
        prisma ? new PrismaKnowledgeRepository(prisma) : new MemoryKnowledgeRepository(),
    },
    KnowledgeService,
    KnowledgeUploadService,
  ],
})
export class KnowledgeModule {}
