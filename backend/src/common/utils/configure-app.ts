import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { API_PREFIX, SWAGGER_PATH } from '../api.constants';
import { HttpExceptionFilter } from '../../filters/http-exception.filter';
import { TransformResponseInterceptor } from '../../interceptors/transform-response.interceptor';
import {
  MEDIA_STORAGE_DRIVER,
  MediaObjectNotFoundError,
  MediaStorageDriver,
  MediaStorageUpstreamError,
} from '../../modules/storage/media-storage.interface';
import { SAFE_MEDIA_PATH_PATTERN } from '../../modules/uploads/uploads.constants';

/** Validates WebP container magic bytes (`RIFF....WEBP`). */
function isWebpBuffer(buf: Buffer): boolean {
  return (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  );
}

/** Normalizes upstream Content-Type for HEAD responses (allows image/webp or generic octet-stream). */
function isAllowedHeadMediaMime(rawContentType: string | undefined): boolean {
  if (!rawContentType || rawContentType.trim().length === 0) {
    return true;
  }
  const normalized = rawContentType.split(';', 1)[0].trim().toLowerCase();
  return normalized === 'image/webp' || normalized === 'application/octet-stream';
}

/**
 * Registers the /media middleware that serves ONLY processed WebP variants
 * matching `/<storageKey>/(thumb|medium|large|banner).webp` via the configured storage driver.
 */
function configureMediaRoutes(app: INestApplication): void {
  const storage = app.get<MediaStorageDriver>(MEDIA_STORAGE_DRIVER);

  app.use('/media', (req: Request, res: Response): void => {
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

    const objectKey = `${match[1]}/${match[2]}.webp`;

    void (async () => {
      try {
        if (req.method === 'HEAD') {
          const meta = await storage.headObject(objectKey);
          if (!isAllowedHeadMediaMime(meta.contentType)) {
            res.status(502).json({
              success: false,
              error: { code: 'INVALID_MEDIA_OBJECT', message: 'Stored media object is not a valid WebP image' },
            });
            return;
          }
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('Content-Type', 'image/webp');
          res.setHeader('Content-Length', String(meta.contentLength));
          if (meta.etag) {
            res.setHeader('ETag', meta.etag);
          }
          res.status(200).end();
          return;
        }

        const obj = await storage.getObject(objectKey);
        if (!isWebpBuffer(obj.body)) {
          res.status(502).json({
            success: false,
            error: { code: 'INVALID_MEDIA_OBJECT', message: 'Stored media object is not a valid WebP image' },
          });
          return;
        }
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Type', 'image/webp');
        res.setHeader('Content-Length', String(obj.body.length));
        if (obj.etag) {
          res.setHeader('ETag', obj.etag);
        }
        res.status(200).send(obj.body);
      } catch (error) {
        if (res.headersSent) {
          return;
        }
        if (error instanceof MediaObjectNotFoundError) {
          res.status(404).json({
            success: false,
            error: { code: 'NOT_FOUND', message: 'Media file not found' },
          });
          return;
        }
        if (error instanceof MediaStorageUpstreamError) {
          res.status(502).json({
            success: false,
            error: { code: 'MEDIA_STORAGE_UNAVAILABLE', message: 'Media storage is temporarily unavailable' },
          });
          return;
        }
        res.status(502).json({
          success: false,
          error: { code: 'MEDIA_STORAGE_UNAVAILABLE', message: 'Media storage is temporarily unavailable' },
        });
      }
    })();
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
