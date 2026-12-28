import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  PayloadTooLargeException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import multer, { MulterError } from 'multer';
import { defer, lastValueFrom, Observable } from 'rxjs';

const MAX_CONCURRENT_IMAGE_UPLOADS = 2;

/**
 * Dynamic Multer interceptor enforcing exactly one multipart field named `file`
 * and enforcing UPLOAD_MAX_SIZE_MB (default 5 MB) BEFORE Sharp decodes the buffer.
 */
@Injectable()
export class SingleImageUploadInterceptor implements NestInterceptor {
  private activeUploads = 0;

  constructor(private readonly configService: ConfigService) {}

  /** Limits per-process uploads from multipart parsing through image processing and storage. */
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const ctx = context.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    return defer(async () => {
      if (this.activeUploads >= MAX_CONCURRENT_IMAGE_UPLOADS) {
        res.setHeader('Retry-After', '2');
        throw new ServiceUnavailableException();
      }

      this.activeUploads++;
      try {
        await this.parseUpload(req, res);
        // Sharp and storage can continue if the HTTP client disconnects. Hold the slot until the handler settles.
        return await lastValueFrom(next.handle());
      } finally {
        this.activeUploads--;
      }
    });
  }

  /** Parses a single in-memory multipart file with the configured byte limit. */
  private parseUpload(req: Request, res: Response): Promise<void> {
    const maxMb = this.configService.get<number>('uploadMaxSizeMb') ?? 5;
    const maxBytes = Math.floor(maxMb * 1024 * 1024);

    const upload = multer({
      storage: multer.memoryStorage(),
      limits: {
        files: 1,
        fileSize: maxBytes,
      },
    }).single('file');

    return new Promise<void>((resolve, reject) => {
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
  }
}
