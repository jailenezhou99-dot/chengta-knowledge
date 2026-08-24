import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    credentials: true,
    origin: [
      process.env.EMPLOYEE_WEB_URL ?? "http://localhost:3000",
      process.env.ADMIN_WEB_URL ?? "http://localhost:3001",
    ],
  });
  await app.listen(Number(process.env.PORT ?? 4000));
}

void bootstrap();
