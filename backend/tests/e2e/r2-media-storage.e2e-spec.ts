import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { RoleCode } from '@prisma/client';
import sharp from 'sharp';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { JWT_ALGORITHM } from '../../src/modules/auth/auth.constants';
import {
  MEDIA_STORAGE_DRIVER,
  MediaObjectNotFoundError,
  MediaStorageDriver,
  MediaStorageUpstreamError,
} from '../../src/modules/storage/media-storage.interface';
import { UsersService } from '../../src/modules/users/users.service';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('Cloudflare R2 /media HTTP contract (e2e)', () => {
  let app: INestApplication;
  let baseUrl: string;
  let customerToken: string;
  let staffToken: string;
  let adminToken: string;

  const objects = new Map<string, { body: Buffer; contentType: string }>();
  let simulateUpstreamError = false;

  const fakeR2Driver: MediaStorageDriver = {
    driverName: 'r2',
    putObject: async (key, body, contentType) => {
      if (simulateUpstreamError) {
        throw new MediaStorageUpstreamError('putObject', key, 'simulated failure');
      }
      objects.set(key, { body, contentType });
    },
    headObject: async (key) => {
      if (simulateUpstreamError) {
        throw new MediaStorageUpstreamError('headObject', key, 'simulated failure');
      }
      const item = objects.get(key);
      if (!item) {
        throw new MediaObjectNotFoundError(key);
      }
      return { contentType: item.contentType, contentLength: item.body.length, etag: '"r2-etag"' };
    },
    exists: async (key) => {
      if (simulateUpstreamError) {
        throw new MediaStorageUpstreamError('headObject', key, 'simulated failure');
      }
      return objects.has(key);
    },
    getObject: async (key) => {
      if (simulateUpstreamError) {
        throw new MediaStorageUpstreamError('getObject', key, 'simulated failure');
      }
      const item = objects.get(key);
      if (!item) {
        throw new MediaObjectNotFoundError(key);
      }
      return {
        body: item.body,
        contentType: item.contentType,
        contentLength: item.body.length,
        etag: '"r2-etag"',
      };
    },
    deleteObject: async (key) => {
      objects.delete(key);
    },
  };

  const signToken = (jwt: JwtService, sub: string): Promise<string> =>
    jwt.signAsync(
      { sub, typ: 'access', iss: 'ja-tech-api', aud: 'ja-tech-clients' },
      { secret: process.env.JWT_ACCESS_SECRET, algorithm: JWT_ALGORITHM, expiresIn: 300 },
    );

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MEDIA_STORAGE_DRIVER)
      .useValue(fakeR2Driver)
      .overrideProvider(PrismaService)
      .useValue({ onModuleInit: async () => undefined, onModuleDestroy: async () => undefined })
      .overrideProvider(UsersService)
      .useValue({
        findActiveAuthPrincipal: async (id: string) => ({
          id,
          email: `${id}@example.local`,
          isActive: true,
          role: {
            code: id === '3' ? RoleCode.ADMIN : id === '2' ? RoleCode.STAFF : RoleCode.CUSTOMER,
          },
        }),
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);
    baseUrl = await app.getUrl();

    const jwt = app.get(JwtService);
    customerToken = await signToken(jwt, '1');
    staffToken = await signToken(jwt, '2');
    adminToken = await signToken(jwt, '3');
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => {
    simulateUpstreamError = false;
  });

  it('uploads via STAFF/ADMIN to R2 driver, serves GET/HEAD WebP, and distinguishes 404 vs 502', async () => {
    const validPng = await sharp({
      create: { width: 800, height: 400, channels: 3, background: { r: 25, g: 140, b: 90 } },
    })
      .png()
      .toBuffer();

    const makeForm = (): FormData => {
      const form = new FormData();
      form.append('file', new Blob([new Uint8Array(validPng)], { type: 'image/png' }), 'r2-test.png');
      return form;
    };

    expect(
      (await fetch(`${baseUrl}/api/v1/admin/uploads/images`, { method: 'POST', body: makeForm() })).status,
    ).toBe(401);
    expect(
      (
        await fetch(`${baseUrl}/api/v1/admin/uploads/images`, {
          method: 'POST',
          headers: { authorization: `Bearer ${customerToken}` },
          body: makeForm(),
        })
      ).status,
    ).toBe(403);

    const staffUpload = await fetch(`${baseUrl}/api/v1/admin/uploads/images`, {
      method: 'POST',
      headers: { authorization: `Bearer ${staffToken}` },
      body: makeForm(),
    });
    expect(staffUpload.status).toBe(201);
    const { data } = (await staffUpload.json()) as { data: { storageKey: string } };

    for (const variant of ['thumb', 'medium', 'large', 'banner'] as const) {
      const headRes = await fetch(`${baseUrl}/media/${data.storageKey}/${variant}.webp`, { method: 'HEAD' });
      expect(headRes.status).toBe(200);
      expect(headRes.headers.get('content-type')).toContain('image/webp');
      expect(headRes.headers.get('x-content-type-options')).toBe('nosniff');
      expect(headRes.headers.get('cross-origin-resource-policy')).toBe('cross-origin');

      const getRes = await fetch(`${baseUrl}/media/${data.storageKey}/${variant}.webp`);
      expect(getRes.status).toBe(200);
      const buf = Buffer.from(await getRes.arrayBuffer());
      const meta = await sharp(buf).metadata();
      expect(meta.format).toBe('webp');
    }

    // ADMIN also allowed
    const adminUpload = await fetch(`${baseUrl}/api/v1/admin/uploads/images`, {
      method: 'POST',
      headers: { authorization: `Bearer ${adminToken}` },
      body: makeForm(),
    });
    expect(adminUpload.status).toBe(201);

    // Missing object returns 404
    const notFoundRes = await fetch(`${baseUrl}/media/does-not-exist/thumb.webp`);
    expect(notFoundRes.status).toBe(404);

    // Invalid key / traversal blocked
    expect((await fetch(`${baseUrl}/media/bad-key/secret.txt`)).status).toBe(404);
    expect([403, 404]).toContain(
      (await fetch(`${baseUrl}/media/${encodeURIComponent('..')}/thumb.webp`)).status,
    );

    // Upstream failure returns 502, distinct from 404
    simulateUpstreamError = true;
    const upstreamRes = await fetch(`${baseUrl}/media/${data.storageKey}/thumb.webp`);
    expect(upstreamRes.status).toBe(502);
    const upstreamBody = (await upstreamRes.json()) as { error: { code: string } };
    expect(upstreamBody.error.code).toBe('MEDIA_STORAGE_UNAVAILABLE');
  });

  it('normalizes octet-stream metadata to image/webp for valid WebP and rejects invalid objects with 502', async () => {
    const validWebp = await sharp({
      create: { width: 64, height: 64, channels: 3, background: { r: 10, g: 90, b: 180 } },
    })
      .webp()
      .toBuffer();

    objects.set('octet-valid/thumb.webp', {
      body: validWebp,
      contentType: 'application/octet-stream',
    });
    const headOk = await fetch(`${baseUrl}/media/octet-valid/thumb.webp`, { method: 'HEAD' });
    expect(headOk.status).toBe(200);
    expect(headOk.headers.get('content-type')).toBe('image/webp');

    const getOk = await fetch(`${baseUrl}/media/octet-valid/thumb.webp`);
    expect(getOk.status).toBe(200);
    expect(getOk.headers.get('content-type')).toBe('image/webp');

    // Non-WebP bytes disguised under .webp key -> rejected with 502
    objects.set('bad-payload/thumb.webp', {
      body: Buffer.from('not-a-webp-image'),
      contentType: 'application/octet-stream',
    });
    const badGet = await fetch(`${baseUrl}/media/bad-payload/thumb.webp`);
    expect(badGet.status).toBe(502);
    expect(((await badGet.json()) as { error: { code: string } }).error.code).toBe('INVALID_MEDIA_OBJECT');

    // Explicit non-WebP MIME on HEAD -> rejected with 502
    objects.set('html-mime/thumb.webp', {
      body: Buffer.from('<html></html>'),
      contentType: 'text/html',
    });
    const badHead = await fetch(`${baseUrl}/media/html-mime/thumb.webp`, { method: 'HEAD' });
    expect(badHead.status).toBe(502);
  });
});
