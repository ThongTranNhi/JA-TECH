import { BadGatewayException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import sharp from 'sharp';
import { ensurePlaceholderWebpBundle } from '../../prisma/seed/assets.seed';
import { BannersService } from '../../src/modules/banners/banners.service';
import { assertStorageKeyExists } from '../../src/modules/products/product-validation.util';
import {
  MediaObjectNotFoundError,
  MediaStorageDriver,
  MediaStorageUpstreamError,
} from '../../src/modules/storage/media-storage.interface';
import { createMediaStorageDriver } from '../../src/modules/storage/media-storage.module';
import { R2MediaStorageService, assertR2Config } from '../../src/modules/storage/r2-media-storage.service';
import { UploadsService } from '../../src/modules/uploads/uploads.service';

const validR2Config = {
  endpoint: 'https://account-id.r2.cloudflarestorage.com',
  bucket: 'ja-tech-staging-media',
  accessKeyId: 'test-access-key',
  secretAccessKey: 'test-secret-key',
};

function makeFile(buffer: Buffer, mimetype = 'image/png', originalname = 'gpu.png'): Express.Multer.File {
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

describe('Cloudflare R2 media storage driver (unit)', () => {
  describe('startup configuration validation', () => {
    it('defaults to local driver and rejects unknown drivers', () => {
      const local = createMediaStorageDriver(new ConfigService({ uploadDir: './storage/uploads' }));
      expect(local.driverName).toBe('local');

      expect(() =>
        createMediaStorageDriver(new ConfigService({ mediaStorageDriver: 'gcs' })),
      ).toThrow(/Unsupported MEDIA_STORAGE_DRIVER/);
    });

    it('rejects missing required R2 env vars and invalid endpoints', () => {
      expect(() => assertR2Config({})).toThrow(/R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY/);
      expect(() =>
        assertR2Config({ ...validR2Config, secretAccessKey: '   ' }),
      ).toThrow(/R2_SECRET_ACCESS_KEY/);
      expect(() =>
        assertR2Config({ ...validR2Config, endpoint: 'not-a-url' }),
      ).toThrow(/valid HTTP\/HTTPS URL/);
      expect(() =>
        assertR2Config({ ...validR2Config, endpoint: 'ftp://example.com' }),
      ).toThrow(/http or https/);

      const r2 = createMediaStorageDriver(
        new ConfigService({
          mediaStorageDriver: 'r2',
          r2Endpoint: validR2Config.endpoint,
          r2Bucket: validR2Config.bucket,
          r2AccessKeyId: validR2Config.accessKeyId,
          r2SecretAccessKey: validR2Config.secretAccessKey,
        }),
      );
      expect(r2.driverName).toBe('r2');
    });
  });

  describe('R2MediaStorageService S3 command mapping', () => {
    it('puts, heads, checks existence, gets, and deletes objects with WebP metadata', async () => {
      const store = new Map<string, { body: Buffer; contentType: string }>();
      const send = jest.fn(async (cmd: unknown) => {
        if (cmd instanceof PutObjectCommand) {
          store.set(cmd.input.Key!, {
            body: cmd.input.Body as Buffer,
            contentType: cmd.input.ContentType ?? 'application/octet-stream',
          });
          return {};
        }
        if (cmd instanceof HeadObjectCommand) {
          const item = store.get(cmd.input.Key!);
          if (!item) {
            throw Object.assign(new Error('Not Found'), { name: 'NotFound', $metadata: { httpStatusCode: 404 } });
          }
          return { ContentType: item.contentType, ContentLength: item.body.length, ETag: '"abc"' };
        }
        if (cmd instanceof HeadBucketCommand) {
          return {};
        }
        if (cmd instanceof GetObjectCommand) {
          const item = store.get(cmd.input.Key!);
          if (!item) {
            throw Object.assign(new Error('NoSuchKey'), { name: 'NoSuchKey', $metadata: { httpStatusCode: 404 } });
          }
          return {
            ContentType: item.contentType,
            ContentLength: item.body.length,
            ETag: '"abc"',
            Body: { transformToByteArray: async () => new Uint8Array(item.body) },
          };
        }
        if (cmd instanceof DeleteObjectCommand) {
          store.delete(cmd.input.Key!);
          return {};
        }
        throw new Error('Unexpected command');
      });

      const driver = new R2MediaStorageService(validR2Config, { send });
      const key = 'rtx-4060-a1b2c3d4e5f60708/thumb.webp';
      const payload = Buffer.from('RIFFtestWEBP');

      await driver.putObject(key, payload, 'image/webp');
      expect(store.get(key)?.contentType).toBe('image/webp');

      expect(await driver.exists(key)).toBe(true);
      expect(await driver.exists('missing-key/thumb.webp')).toBe(false);

      const head = await driver.headObject(key);
      expect(head).toEqual({ contentType: 'image/webp', contentLength: payload.length, etag: '"abc"' });

      const obj = await driver.getObject(key);
      expect(obj.body.equals(payload)).toBe(true);
      expect(obj.contentType).toBe('image/webp');

      await driver.deleteObject(key);
      await expect(driver.getObject(key)).rejects.toThrow(MediaObjectNotFoundError);
    });

    it('distinguishes upstream errors from 404 and rejects invalid object keys', async () => {
      const send = jest.fn(async () => {
        throw Object.assign(new Error('ECONNRESET'), { name: 'TimeoutError', $metadata: { httpStatusCode: 503 } });
      });
      const driver = new R2MediaStorageService(validR2Config, { send });

      await expect(driver.getObject('valid-key/thumb.webp')).rejects.toThrow(MediaStorageUpstreamError);
      await expect(driver.headObject('valid-key/thumb.webp')).rejects.toThrow(MediaStorageUpstreamError);
      await expect(driver.exists('valid-key/thumb.webp')).rejects.toThrow(MediaStorageUpstreamError);
      await expect(driver.putObject('valid-key/thumb.webp', Buffer.from('x'), 'image/webp')).rejects.toThrow(
        MediaStorageUpstreamError,
      );

      // Invalid keys are rejected locally without issuing S3 requests
      send.mockClear();
      await expect(driver.getObject('../secret.txt')).rejects.toThrow(MediaObjectNotFoundError);
      await expect(driver.putObject('bad-key/file.png', Buffer.from('x'), 'image/png')).rejects.toThrow(
        MediaObjectNotFoundError,
      );
      expect(send).not.toHaveBeenCalled();
    });

    it('treats NoSuchBucket and failed HEAD bucket verification as upstream errors, not 404', async () => {
      const noSuchBucketSend = jest.fn(async (cmd: unknown) => {
        if (cmd instanceof GetObjectCommand || cmd instanceof HeadObjectCommand) {
          throw Object.assign(new Error('The specified bucket does not exist'), {
            name: 'NoSuchBucket',
            Code: 'NoSuchBucket',
            $metadata: { httpStatusCode: 404 },
          });
        }
        throw new Error('Unexpected command');
      });
      const noSuchBucketDriver = new R2MediaStorageService(validR2Config, { send: noSuchBucketSend });
      await expect(noSuchBucketDriver.getObject('valid-key/thumb.webp')).rejects.toThrow(MediaStorageUpstreamError);
      await expect(noSuchBucketDriver.headObject('valid-key/thumb.webp')).rejects.toThrow(MediaStorageUpstreamError);

      // Generic HEAD 404 when HeadBucket also fails -> upstream error (502)
      const genericHeadMissingBucketSend = jest.fn(async (cmd: unknown) => {
        if (cmd instanceof HeadObjectCommand) {
          throw Object.assign(new Error('NotFound'), {
            name: 'NotFound',
            $metadata: { httpStatusCode: 404 },
          });
        }
        if (cmd instanceof HeadBucketCommand) {
          throw Object.assign(new Error('NoSuchBucket'), {
            name: 'NoSuchBucket',
            $metadata: { httpStatusCode: 404 },
          });
        }
        throw new Error('Unexpected command');
      });
      const genericMissingBucketDriver = new R2MediaStorageService(validR2Config, {
        send: genericHeadMissingBucketSend,
      });
      await expect(genericMissingBucketDriver.headObject('valid-key/thumb.webp')).rejects.toThrow(
        MediaStorageUpstreamError,
      );

      // Generic HEAD 404 when HeadBucket succeeds -> object missing (404)
      const genericHeadExistingBucketSend = jest.fn(async (cmd: unknown) => {
        if (cmd instanceof HeadObjectCommand) {
          throw Object.assign(new Error('NotFound'), {
            name: 'NotFound',
            $metadata: { httpStatusCode: 404 },
          });
        }
        if (cmd instanceof HeadBucketCommand) {
          return {};
        }
        throw new Error('Unexpected command');
      });
      const genericExistingBucketDriver = new R2MediaStorageService(validR2Config, {
        send: genericHeadExistingBucketSend,
      });
      await expect(genericExistingBucketDriver.headObject('valid-key/thumb.webp')).rejects.toThrow(
        MediaObjectNotFoundError,
      );
    });
  });

  describe('UploadsService with R2 driver', () => {
    it('uploads all four WebP variants with Content-Type image/webp', async () => {
      const written: Array<{ key: string; contentType: string; size: number }> = [];
      const driver: MediaStorageDriver = {
        driverName: 'r2',
        putObject: jest.fn(async (key, body, contentType) => {
          written.push({ key, contentType, size: body.length });
        }),
        headObject: jest.fn(),
        exists: jest.fn(),
        getObject: jest.fn(),
        deleteObject: jest.fn(),
      };

      const service = new UploadsService(
        new ConfigService({ mediaBaseUrl: 'https://api.example.com/media' }),
        driver,
      );
      const png = await sharp({
        create: { width: 600, height: 300, channels: 3, background: { r: 10, g: 120, b: 240 } },
      })
        .png()
        .toBuffer();

      const res = await service.processAndStoreImage(makeFile(png));
      expect(written).toHaveLength(4);
      expect(written.map((w) => w.contentType)).toEqual([
        'image/webp',
        'image/webp',
        'image/webp',
        'image/webp',
      ]);
      expect(res.urls.thumb).toBe(`https://api.example.com/media/${res.storageKey}/thumb.webp`);
      expect(res.urls.banner).toBe(`https://api.example.com/media/${res.storageKey}/banner.webp`);
    });

    it('cleans up previously written objects AND the in-flight key when putObject response is lost', async () => {
      const stored = new Map<string, Buffer>();
      const deleted: string[] = [];
      let putCount = 0;
      const driver: MediaStorageDriver = {
        driverName: 'r2',
        putObject: jest.fn(async (key, body) => {
          putCount += 1;
          stored.set(key, body);
          if (putCount === 2) {
            // Simulate backend persisting medium.webp before the HTTP response was lost.
            throw new MediaStorageUpstreamError('putObject', key, 'connection reset after write');
          }
        }),
        headObject: jest.fn(),
        exists: jest.fn(),
        getObject: jest.fn(),
        deleteObject: jest.fn(async (key) => {
          deleted.push(key);
          stored.delete(key);
        }),
      };

      const service = new UploadsService(
        new ConfigService({ mediaBaseUrl: 'http://localhost:4000/media' }),
        driver,
      );
      const png = await sharp({
        create: { width: 100, height: 100, channels: 3, background: { r: 20, g: 20, b: 20 } },
      })
        .png()
        .toBuffer();

      await expect(service.processAndStoreImage(makeFile(png))).rejects.toThrow(BadGatewayException);
      expect(deleted).toHaveLength(2);
      expect(deleted[0]).toMatch(/\/thumb\.webp$/);
      expect(deleted[1]).toMatch(/\/medium\.webp$/);
      expect(stored.size).toBe(0);
    });

    it('reports cleanup failure explicitly when partial object deletion also fails', async () => {
      let putCount = 0;
      const driver: MediaStorageDriver = {
        driverName: 'r2',
        putObject: jest.fn(async () => {
          putCount += 1;
          if (putCount === 2) {
            throw new MediaStorageUpstreamError('putObject', 'k', 'write failed');
          }
        }),
        headObject: jest.fn(),
        exists: jest.fn(),
        getObject: jest.fn(),
        deleteObject: jest.fn(async () => {
          throw new MediaStorageUpstreamError('deleteObject', 'k', 'cleanup failed');
        }),
      };

      const service = new UploadsService(
        new ConfigService({ mediaBaseUrl: 'http://localhost:4000/media' }),
        driver,
      );
      const png = await sharp({
        create: { width: 100, height: 100, channels: 3, background: { r: 20, g: 20, b: 20 } },
      })
        .png()
        .toBuffer();

      try {
        await service.processAndStoreImage(makeFile(png));
        fail('Expected upload to throw');
      } catch (err) {
        expect(err).toBeInstanceOf(BadGatewayException);
        const res = (err as BadGatewayException).getResponse() as { code: string; message: string };
        expect(res.code).toBe('MEDIA_UPLOAD_CLEANUP_FAILED');
        expect(res.message).toMatch(/could not clean up partial objects/i);
      }
    });
  });

  describe('Products, Banners, and Seed using shared storage driver', () => {
    it('checks thumb/medium/large for products and propagates upstream error as 502', async () => {
      const present = new Set<string>(['ok-key/thumb.webp', 'ok-key/medium.webp', 'ok-key/large.webp']);
      const driver: MediaStorageDriver = {
        driverName: 'r2',
        putObject: jest.fn(),
        headObject: jest.fn(),
        exists: jest.fn(async (key) => {
          if (key.startsWith('down-key/')) {
            throw new MediaStorageUpstreamError('headObject', key, 'upstream down');
          }
          return present.has(key);
        }),
        getObject: jest.fn(),
        deleteObject: jest.fn(),
      };

      await expect(assertStorageKeyExists(driver, 'ok-key')).resolves.toBeUndefined();
      await expect(assertStorageKeyExists(driver, 'missing-key')).rejects.toThrow(BadRequestException);
      await expect(assertStorageKeyExists(driver, '../bad')).rejects.toThrow(BadRequestException);
      await expect(assertStorageKeyExists(driver, 'down-key')).rejects.toThrow(BadGatewayException);
    });

    it('checks banner.webp through the injected driver in BannersService', async () => {
      const driver: MediaStorageDriver = {
        driverName: 'r2',
        putObject: jest.fn(),
        headObject: jest.fn(),
        exists: jest.fn(async (key) => {
          if (key === 'down-banner/banner.webp') {
            throw new MediaStorageUpstreamError('headObject', key, 'upstream down');
          }
          return key === 'good-banner/banner.webp';
        }),
        getObject: jest.fn(),
        deleteObject: jest.fn(),
      };

      const prismaMock = {
        $transaction: jest.fn(async (fn: (tx: unknown) => Promise<unknown>) =>
          fn({
            $executeRaw: jest.fn(),
            $queryRaw: jest.fn(async (strings: TemplateStringsArray) => {
              const sql = strings.join('');
              if (sql.includes('LAST_INSERT_ID')) return [{ id: '10' }];
              return [
                {
                  id: '10',
                  title: 'Test',
                  subtitle: null,
                  image_url: 'http://localhost:4000/media/good-banner/banner.webp',
                  link_url: null,
                  position: 'HOME_HERO',
                  sort_order: 0,
                  is_active: 1,
                  starts_at: null,
                  ends_at: null,
                  created_at: new Date(),
                  updated_at: new Date(),
                },
              ];
            }),
          }),
        ),
      };
      const auditMock = { log: jest.fn() };
      const service = new BannersService(
        prismaMock as never,
        new ConfigService({ mediaBaseUrl: 'http://localhost:4000/media' }),
        auditMock as never,
        driver,
      );

      await expect(
        service.create('1', { title: 'Test', storageKey: 'missing-banner' }),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.create('1', { title: 'Test', storageKey: 'down-banner' }),
      ).rejects.toThrow(BadGatewayException);

      const created = await service.create('1', { title: 'Test', storageKey: 'good-banner' });
      expect(created.imageUrl).toBe('http://localhost:4000/media/good-banner/banner.webp');
    });

    it('restores only missing seed WebP variants without overwriting existing objects', async () => {
      const store = new Map<string, Buffer>([['seed-key/thumb.webp', Buffer.from('existing-thumb')]]);
      const driver: MediaStorageDriver = {
        driverName: 'r2',
        putObject: jest.fn(async (key, body) => {
          store.set(key, body);
        }),
        headObject: jest.fn(),
        exists: jest.fn(async (key) => store.has(key)),
        getObject: jest.fn(),
        deleteObject: jest.fn(),
      };

      await ensurePlaceholderWebpBundle('./unused', 'https://api.example.com/media', 'seed-key', '#2563eb', driver);
      expect(store.get('seed-key/thumb.webp')?.toString()).toBe('existing-thumb');
      expect(driver.putObject).toHaveBeenCalledTimes(3);
      expect(store.has('seed-key/medium.webp')).toBe(true);
      expect(store.has('seed-key/large.webp')).toBe(true);
      expect(store.has('seed-key/banner.webp')).toBe(true);
    });
  });
});
