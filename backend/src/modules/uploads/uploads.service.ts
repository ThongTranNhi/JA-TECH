import { BadGatewayException, BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import sharp, { Metadata } from 'sharp';
import {
  MEDIA_STORAGE_DRIVER,
  MediaStorageDriver,
  MediaStorageUpstreamError,
  buildMediaObjectKey,
} from '../storage/media-storage.interface';
import { UploadImageResponseDto } from './dto/upload-image-response.dto';
import { detectImageFormat, generateStorageKey, mimeMatchesFormat } from './image-validation.util';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  IMAGE_VARIANTS,
  MAX_IMAGE_DIMENSION_PX,
  WEBP_QUALITY,
} from './uploads.constants';

/** Service validating uploaded images and converting them into four EXIF-stripped WebP variants. */
@Injectable()
export class UploadsService {
  private readonly logger = new Logger(UploadsService.name);

  constructor(
    private readonly configService: ConfigService,
    @Inject(MEDIA_STORAGE_DRIVER) private readonly storage: MediaStorageDriver,
  ) {}

  /**
   * Validates MIME + magic bytes + dimensions (<= 4000px), rotates by EXIF orientation,
   * strips all metadata, renders four WebP variants (quality 80, fit: inside, no enlargement),
   * writes all objects with `Content-Type: image/webp`, and cleans up written objects on error.
   */
  async processAndStoreImage(file: Express.Multer.File | undefined): Promise<UploadImageResponseDto> {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new BadRequestException({
        code: 'FILE_REQUIRED',
        message: 'A non-empty image file in field "file" is required',
      });
    }

    const mimeType = file.mimetype.toLowerCase();
    if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
      throw new BadRequestException({
        code: 'INVALID_IMAGE_TYPE',
        message: 'Only JPEG, PNG, and WebP images are allowed',
      });
    }

    const detectedFormat = detectImageFormat(file.buffer);
    if (!detectedFormat || !mimeMatchesFormat(mimeType, detectedFormat)) {
      throw new BadRequestException({
        code: 'INVALID_IMAGE_CONTENT',
        message: 'File content does not match the declared image MIME type',
      });
    }

    const maxPixels = MAX_IMAGE_DIMENSION_PX * MAX_IMAGE_DIMENSION_PX;
    let metadata: Metadata;
    try {
      metadata = await sharp(file.buffer, { failOn: 'error', limitInputPixels: maxPixels }).metadata();
    } catch {
      throw new BadRequestException({
        code: 'CORRUPT_IMAGE',
        message: 'Unable to decode image file',
      });
    }

    if (!metadata.format || !['jpeg', 'png', 'webp'].includes(metadata.format)) {
      throw new BadRequestException({
        code: 'INVALID_IMAGE_CONTENT',
        message: 'Unsupported decoded image format',
      });
    }

    const width = metadata.width ?? 0;
    const height = metadata.height ?? 0;
    if (width <= 0 || height <= 0 || width > MAX_IMAGE_DIMENSION_PX || height > MAX_IMAGE_DIMENSION_PX) {
      throw new BadRequestException({
        code: 'IMAGE_DIMENSIONS_EXCEEDED',
        message: `Image dimensions must be between 1 and ${MAX_IMAGE_DIMENSION_PX} pixels per side`,
      });
    }

    const mediaBaseUrl = (this.configService.get<string>('mediaBaseUrl') ?? 'http://localhost:4000/media').replace(
      /\/+$/,
      '',
    );
    const storageKey = generateStorageKey(file.originalname);

    // Render all four WebP buffers before writing anything to storage so corrupt inputs leave no residue.
    const renderedVariants: Array<{ objectKey: string; buffer: Buffer }> = [];
    try {
      for (const variant of IMAGE_VARIANTS) {
        const buffer = await sharp(file.buffer, { failOn: 'error', limitInputPixels: maxPixels })
          .rotate()
          .resize(variant.width, variant.height, {
            fit: 'inside',
            withoutEnlargement: true,
          })
          .webp({ quality: WEBP_QUALITY })
          .toBuffer();
        renderedVariants.push({
          objectKey: buildMediaObjectKey(storageKey, variant.key),
          buffer,
        });
      }
    } catch {
      throw new BadRequestException({
        code: 'CORRUPT_IMAGE',
        message: 'Failed to process image file',
      });
    }

    const attemptedKeys: string[] = [];
    try {
      for (const item of renderedVariants) {
        // Track each key before putObject so a lost response after the backend stored it is still cleaned up.
        attemptedKeys.push(item.objectKey);
        await this.storage.putObject(item.objectKey, item.buffer, 'image/webp');
      }
    } catch (uploadError) {
      const failedCleanupKeys: string[] = [];
      for (const key of attemptedKeys) {
        try {
          await this.storage.deleteObject(key);
        } catch {
          failedCleanupKeys.push(key);
        }
      }

      if (failedCleanupKeys.length > 0) {
        this.logger.error(
          JSON.stringify({
            event: 'media_upload_cleanup_failed',
            driver: this.storage.driverName,
            storageKey,
            failedKeys: failedCleanupKeys,
          }),
        );
        throw new BadGatewayException({
          code: 'MEDIA_UPLOAD_CLEANUP_FAILED',
          message: `Failed to store image variants and could not clean up partial objects for "${storageKey}"`,
        });
      }

      if (uploadError instanceof MediaStorageUpstreamError) {
        throw new BadGatewayException({
          code: 'MEDIA_STORAGE_UNAVAILABLE',
          message: 'Failed to store image file in media storage',
        });
      }

      throw new BadGatewayException({
        code: 'MEDIA_STORAGE_ERROR',
        message: 'Failed to store image file',
      });
    }

    return {
      storageKey,
      urls: {
        thumb: `${mediaBaseUrl}/${storageKey}/thumb.webp`,
        medium: `${mediaBaseUrl}/${storageKey}/medium.webp`,
        large: `${mediaBaseUrl}/${storageKey}/large.webp`,
        banner: `${mediaBaseUrl}/${storageKey}/banner.webp`,
      },
    };
  }
}
