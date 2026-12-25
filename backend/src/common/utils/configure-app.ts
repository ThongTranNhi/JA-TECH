import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import * as path from 'node:path';
import { API_PREFIX, SWAGGER_PATH } from '../api.constants';
import { HttpExceptionFilter } from '../../filters/http-exception.filter';
import { TransformResponseInterceptor } from '../../interceptors/transform-response.interceptor';
import { SAFE_MEDIA_PATH_PATTERN } from '../../modules/uploads/uploads.constants';

/**
 * Registers the /media middleware that serves ONLY processed WebP variants
 * matching `/<storageKey>/(thumb|medium|large|banner).webp`.
 */
function configureMediaRoutes(app: INestApplication): void {
  const configService = app.get(ConfigService);
  const uploadDir = path.resolve(configService.get<string>('uploadDir') ?? './storage/uploads');

  app.use('/media', (req: Request, res: Response, next: NextFunction): void => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.status(405).json({ success: false, error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } });
      return;
    }

    const requestPath = req.path;
    if (requestPath.includes('..') || requestPath.includes('\\') || requestPath.includes('\0')) {
      res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Invalid media path' } });
      return;
    }

    const match = SAFE_MEDIA_PATH_PATTERN.exec(requestPath);
    if (!match) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Media file not found' } });
      return;
    }

    const relativeFile = `${match[1]}/${match[2]}.webp`;
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.type('image/webp');
    res.sendFile(relativeFile, { root: uploadDir, dotfiles: 'deny' }, (err?: Error) => {
      if (err && !res.headersSent) {
        next();
      }
    });
  });
}

/**
 * Applies global HTTP configuration (cookies, /media WebP routes, prefix, validation,
 * response envelope, exception filter, and Swagger UI) to a NestJS application instance.
 */
export function configureApp(app: INestApplication): void {
  const configService = app.get(ConfigService);
  if (configService.get<boolean>('trustProxy')) {
    // Trust exactly 1 reverse-proxy hop (client -> Nginx -> Backend).
    const expressApp = app.getHttpAdapter().getInstance() as { set(setting: string, val: unknown): void };
    expressApp.set('trust proxy', 1);
  }

  const defaultHelmet = helmet({
    crossOriginResourcePolicy: { policy: 'same-origin' },
  });
  const mediaHelmet = helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  });
  const swaggerHelmet = helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
      },
    },
    crossOriginResourcePolicy: { policy: 'same-origin' },
  });

  app.use((req: Request, res: Response, next: NextFunction): void => {
    const p = req.path;
    if (p.startsWith('/media')) {
      mediaHelmet(req, res, next);
      return;
    }
    if (p === `/${SWAGGER_PATH}` || p.startsWith(`/${SWAGGER_PATH}/`)) {
      swaggerHelmet(req, res, next);
      return;
    }
    defaultHelmet(req, res, next);
  });

  app.use(cookieParser());
  configureMediaRoutes(app);
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalInterceptors(new TransformResponseInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('JA-Tech API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup(SWAGGER_PATH, app, SwaggerModule.createDocument(app, swaggerConfig));
}
