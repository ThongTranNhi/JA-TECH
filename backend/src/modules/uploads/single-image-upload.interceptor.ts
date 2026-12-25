import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  PayloadTooLargeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import multer, { MulterError } from 'multer';
import { Observable } from 'rxjs';

/**
 * Dynamic Multer interceptor enforcing exactly one multipart field named `file`
 * and enforcing UPLOAD_MAX_SIZE_MB (default 5 MB) BEFORE Sharp decodes the buffer.
 */
@Injectable()
export class SingleImageUploadInterceptor implements NestInterceptor {
  constructor(private readonly configService: ConfigService) {}

  /** Parses the incoming multipart request using memoryStorage with strict file/size limits. */
  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const ctx = context.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    const maxMb = this.configService.get<number>('uploadMaxSizeMb') ?? 5;
    const maxBytes = Math.floor(maxMb * 1024 * 1024);

    const upload = multer({
      storage: multer.memoryStorage(),
      limits: {
        files: 1,
        fileSize: maxBytes,
      },
    }).single('file');

    await new Promise<void>((resolve, reject) => {
      upload(req, res, (err: unknown) => {
        if (!err) {
          resolve();
          return;
        }
        if (err instanceof MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            reject(
              new PayloadTooLargeException({
                code: 'FILE_TOO_LARGE',
                message: `Uploaded file exceeds maximum size of ${maxMb} MB`,
              }),
            );
            return;
          }
          reject(
            new BadRequestException({
              code: 'INVALID_UPLOAD_REQUEST',
              message: 'Expected a single multipart file field named "file"',
            }),
          );
          return;
        }
        reject(
          new BadRequestException({
            code: 'INVALID_UPLOAD_REQUEST',
            message: 'Invalid multipart upload request',
          }),
        );
      });
    });

    return next.handle();
  }
}
