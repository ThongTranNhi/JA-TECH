import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import sharp from 'sharp';
import { LocalMediaStorageService } from '../../src/modules/storage/local-media-storage.service';
import {
  detectImageFormat,
  generateStorageKey,
  mimeMatchesFormat,
} from '../../src/modules/uploads/image-validation.util';
import { UploadsService } from '../../src/modules/uploads/uploads.service';

function makeFile(buffer: Buffer, mimetype: string, originalname = 'test.png'): Express.Multer.File {
  return {
    fieldname: 'file',
    originalname,
    encoding: '7bit',
    mimetype,
    size: buffer.length,
    buffer,
    destination: '',
    filename: '',
    path: '',
    stream: undefined as unknown as Express.Multer.File['stream'],
  };
}

describe('CP-07 uploads (unit)', () => {
  let tempDir: string;
  let service: UploadsService;

  beforeAll(async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), 'jatech-cp07-unit-'));
    service = new UploadsService(
      new ConfigService({
        uploadDir: tempDir,
        mediaBaseUrl: 'http://localhost:4000/media',
      }),
      new LocalMediaStorageService(tempDir),
    );
  });

  afterAll(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('detects magic bytes and sanitizes server-generated storage keys', () => {
    expect(detectImageFormat(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpeg');
    expect(detectImageFormat(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('png');
    expect(detectImageFormat(Buffer.from('RIFF\x00\x00\x00\x00WEBP'))).toBe('webp');
    expect(detectImageFormat(Buffer.from('not an image'))).toBeNull();
    expect(mimeMatchesFormat('image/jpeg', 'jpeg')).toBe(true);
    expect(mimeMatchesFormat('image/jpeg', 'png')).toBe(false);

    const key = generateStorageKey('Ảnh Card Đồ Họa!!.PNG');
    expect(key).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*-[a-f0-9]{16}$/);

    // Hyphen exactly at slice boundary (index 31) must not yield double hyphens
    const boundaryKey = generateStorageKey(`${'a'.repeat(31)}-gpu-image.png`);
    expect(boundaryKey).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*-[a-f0-9]{16}$/);
    expect(boundaryKey).not.toContain('--');
  });

  it('generates four WebP variants preserving ratio without enlargement', async () => {
    const smallPng = await sharp({
      create: { width: 200, height: 100, channels: 3, background: { r: 200, g: 40, b: 60 } },
    })
      .png()
      .toBuffer();

    const result = await service.processAndStoreImage(makeFile(smallPng, 'image/png', 'small.png'));
    expect(result.storageKey).toBeDefined();

    for (const variant of ['thumb', 'medium', 'large', 'banner'] as const) {
      const fileBuf = await readFile(path.join(tempDir, result.storageKey, `${variant}.webp`));
      const meta = await sharp(fileBuf).metadata();
      expect(meta.format).toBe('webp');
      expect(meta.width).toBe(200);
      expect(meta.height).toBe(100);
      expect(meta.exif).toBeUndefined();
    }
  });

  it('rotates according to EXIF orientation and strips EXIF metadata', async () => {
    // 400x200 JPEG with EXIF Orientation 6 (rotate 90 deg CW -> portrait 200x400)
    const jpegWithExif = await sharp({
      create: { width: 400, height: 200, channels: 3, background: { r: 30, g: 90, b: 200 } },
    })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();

    const result = await service.processAndStoreImage(makeFile(jpegWithExif, 'image/jpeg', 'rotated.jpg'));
    const mediumBuf = await readFile(path.join(tempDir, result.storageKey, 'medium.webp'));
    const meta = await sharp(mediumBuf).metadata();
    expect(meta.format).toBe('webp');
    expect(meta.width).toBe(200);
    expect(meta.height).toBe(400);
    expect(meta.exif).toBeUndefined();
  });

  it('rejects spoofed MIME, corrupt images, and images exceeding 4000px with no leftover files', async () => {
    const before = await readdir(tempDir);

    await expect(
      service.processAndStoreImage(makeFile(Buffer.from('plain text fake jpg'), 'image/jpeg', 'fake.jpg')),
    ).rejects.toThrow(BadRequestException);

    const corruptJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
    await expect(service.processAndStoreImage(makeFile(corruptJpeg, 'image/jpeg', 'broken.jpg'))).rejects.toThrow(
      BadRequestException,
    );

    const tooWidePng = await sharp({
      create: { width: 4001, height: 10, channels: 3, background: { r: 0, g: 0, b: 0 } },
    })
      .png()
      .toBuffer();
    await expect(service.processAndStoreImage(makeFile(tooWidePng, 'image/png', 'huge.png'))).rejects.toThrow(
      BadRequestException,
    );

    const after = await readdir(tempDir);
    expect(after).toEqual(before);
  });
});
