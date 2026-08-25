import { createPrismaClient, type PrismaClient } from "@chengta/database";
import { Global, Inject, Injectable, Module, type OnApplicationShutdown } from "@nestjs/common";
import { PRISMA_CLIENT } from "./database.tokens.js";

function createConfiguredClient(): PrismaClient | null {
  const mode = process.env.DATA_PERSISTENCE ?? (process.env.DATABASE_URL ? "postgres" : "memory");
  if (mode === "memory") return null;
  if (mode !== "postgres") throw new Error("DATA_PERSISTENCE must be memory or postgres");
  return createPrismaClient();
}

@Injectable()
class DatabaseLifecycle implements OnApplicationShutdown {
  constructor(@Inject(PRISMA_CLIENT) private readonly client: PrismaClient | null) {}

  async onApplicationShutdown() {
    await this.client?.$disconnect();
  }
}

@Global()
@Module({
  providers: [{ provide: PRISMA_CLIENT, useFactory: createConfiguredClient }, DatabaseLifecycle],
  exports: [PRISMA_CLIENT],
})
export class DatabaseModule {}
