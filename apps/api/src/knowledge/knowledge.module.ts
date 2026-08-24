import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { KnowledgeController } from "./knowledge.controller.js";
import { KNOWLEDGE_REPOSITORY } from "./knowledge.repository.js";
import { KnowledgeService } from "./knowledge.service.js";
import { MemoryKnowledgeRepository } from "./memory-knowledge.repository.js";

@Module({
  imports: [AuthModule],
  controllers: [KnowledgeController],
  providers: [
    { provide: KNOWLEDGE_REPOSITORY, useFactory: () => new MemoryKnowledgeRepository() },
    KnowledgeService,
  ],
})
export class KnowledgeModule {}
