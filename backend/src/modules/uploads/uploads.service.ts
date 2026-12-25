import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mkdir, rm } from 'node:fs/promises';
import * as path from 'node:path';
import sharp, { Metadata } from 'sharp';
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
  constructor(private readonly configService: ConfigService) {}

  /**
   * Validates MIME + magic bytes + dimensions (<= 4000px), rotates by EXIF orientation,
   * strips all metadata, writes four WebP variants (quality 80, fit: inside, no enlargement),
   * and removes the target folder cleanly if any error occurs.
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

    const uploadDir = path.resolve(this.configService.get<string>('uploadDir') ?? './storage/uploads');
    const mediaBaseUrl = (this.configService.get<string>('mediaBaseUrl') ?? 'http://localhost:4000/media').replace(
      /\/+$/,
      '',
    );
    const storageKey = generateStorageKey(file.originalname);
    const targetDir = path.join(uploadDir, storageKey);

    try {
      await mkdir(targetDir, { recursive: true });
      for (const variant of IMAGE_VARIANTS) {
        const destPath = path.join(targetDir, `${variant.key}.webp`);
        await sharp(file.buffer, { failOn: 'error', limitInputPixels: maxPixels })
          .rotate()
          .resize(variant.width, variant.height, {
            fit: 'inside',
            withoutEnlargement: true,
          })
          .webp({ quality: WEBP_QUALITY })
          .toFile(destPath);
      }
    } catch {
      await rm(targetDir, { recursive: true, force: true });
      throw new BadRequestException({
        code: 'CORRUPT_IMAGE',
        message: 'Failed to process image file',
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
