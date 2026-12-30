import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import cookieParser from "cookie-parser";
import { AppModule } from "./app.module";
import { ApiErrorFilter } from "./common/api-error.filter";

async function bootstrap() {
  // rawBody: true enables request.rawBody for webhook signature verification (FR-PAY-002)
  const app = await NestFactory.create(AppModule, { rawBody: true, logger: ["error", "warn", "log"] });

  app.use(cookieParser());

  const web = process.env.WEB_APP_URL ?? "http://localhost:3000";
  app.enableCors({ origin: [web], credentials: true });

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: false, forbidNonWhitelisted: false }),
  );
  app.useGlobalFilters(new ApiErrorFilter());

  // behind proxies (staging/prod)
  const port = Number(process.env.PORT ?? process.env.API_PORT ?? 3001);
  await app.listen(port);
  console.log(`[api] listening on http://localhost:${port}`);
}

bootstrap();
