import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './common/utils/configure-app';
import { loadAppConfig } from './config/app.config';

/** Bootstraps the NestJS application with global middleware, envelope, validation, CORS and Swagger. */
async function bootstrap(): Promise<void> {
  const config = loadAppConfig();
  const app = await NestFactory.create(AppModule);

  app.enableCors({ origin: config.corsOrigins, credentials: true });
  configureApp(app);

  await app.listen(config.port);
}

void bootstrap();
