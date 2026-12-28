import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { RoleCode } from '@prisma/client';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import sharp from 'sharp';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { JWT_ALGORITHM } from '../../src/modules/auth/auth.constants';
import { UploadsService } from '../../src/modules/uploads/uploads.service';
import { UsersService } from '../../src/modules/users/users.service';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('CP-07 uploads HTTP & /media (e2e)', () => {
  let app: INestApplication;
  let baseUrl: string;
  let tempDir: string;
  let previousUploadDir: string | undefined;
  let previousMediaBaseUrl: string | undefined;
  let customerToken: string;
  let staffToken: string;

  const signToken = (jwt: JwtService, sub: string): Promise<string> =>
    jwt.signAsync(
      { sub, typ: 'access', iss: 'ja-tech-api', aud: 'ja-tech-clients' },
      { secret: process.env.JWT_ACCESS_SECRET, algorithm: JWT_ALGORITHM, expiresIn: 300 },
    );

  beforeAll(async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), 'jatech-cp07-e2e-'));
    previousUploadDir = process.env.UPLOAD_DIR;
    previousMediaBaseUrl = process.env.MEDIA_BASE_URL;
    process.env.UPLOAD_DIR = tempDir;

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ onModuleInit: async () => undefined, onModuleDestroy: async () => undefined })
      .overrideProvider(UsersService)
      .useValue({
        findActiveAuthPrincipal: async (id: string) => ({
          id,
          email: `${id}@example.local`,
          isActive: true,
          role: { code: id === '2' ? RoleCode.STAFF : RoleCode.CUSTOMER },
        }),
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);
    baseUrl = await app.getUrl();
    process.env.MEDIA_BASE_URL = `${baseUrl}/media`;

    const jwt = app.get(JwtService);
    customerToken = await signToken(jwt, '1');
    staffToken = await signToken(jwt, '2');
  });

  afterAll(async () => {
    await app.close();
    if (previousUploadDir === undefined) {
      delete process.env.UPLOAD_DIR;
    } else {
      process.env.UPLOAD_DIR = previousUploadDir;
    }
    if (previousMediaBaseUrl === undefined) {
      delete process.env.MEDIA_BASE_URL;
    } else {
      process.env.MEDIA_BASE_URL = previousMediaBaseUrl;
    }
    await rm(tempDir, { recursive: true, force: true });
  });

  it('enforces RBAC (401/403), returns 201 with 4 WebP URLs, serves WebP from /media, and blocks non-WebP/traversal', async () => {
    const validPng = await sharp({
      create: { width: 1000, height: 500, channels: 3, background: { r: 220, g: 30, b: 60 } },
    })
      .png()
      .toBuffer();

    const makeForm = (buf: Buffer, name: string, type: string): FormData => {
      const form = new FormData();
      form.append('file', new Blob([new Uint8Array(buf)], { type }), name);
      return form;
    };

    expect(
      (await fetch(`${baseUrl}/api/v1/admin/uploads/images`, { method: 'POST', body: makeForm(validPng, 'a.png', 'image/png') }))
        .status,
    ).toBe(401);

    expect(
      (
        await fetch(`${baseUrl}/api/v1/admin/uploads/images`, {
          method: 'POST',
          headers: { authorization: `Bearer ${customerToken}` },
          body: makeForm(validPng, 'a.png', 'image/png'),
        })
      ).status,
    ).toBe(403);

    const okRes = await fetch(`${baseUrl}/api/v1/admin/uploads/images`, {
      method: 'POST',
      headers: { authorization: `Bearer ${staffToken}` },
      body: makeForm(validPng, 'gpu-card.png', 'image/png'),
    });
    expect(okRes.status).toBe(201);
    const body = (await okRes.json()) as {
      data: { storageKey: string; urls: Record<'thumb' | 'medium' | 'large' | 'banner', string> };
    };

    const expectedMax: Record<'thumb' | 'medium' | 'large' | 'banner', [number, number]> = {
      thumb: [300, 150],
      medium: [800, 400],
      large: [1000, 500],
      banner: [1000, 500],
    };

    for (const key of ['thumb', 'medium', 'large', 'banner'] as const) {
      const imgRes = await fetch(`${baseUrl}/media/${body.data.storageKey}/${key}.webp`);
      expect(imgRes.status).toBe(200);
      expect(imgRes.headers.get('content-type')).toContain('image/webp');
      const imgBuf = Buffer.from(await imgRes.arrayBuffer());
      const meta = await sharp(imgBuf).metadata();
      expect(meta.format).toBe('webp');
      expect(meta.width).toBe(expectedMax[key][0]);
      expect(meta.height).toBe(expectedMax[key][1]);
      expect(meta.exif).toBeUndefined();
    }

    // Plant a non-WebP file inside storage and verify /media refuses to serve it
    await writeFile(path.join(tempDir, body.data.storageKey, 'secret.txt'), 'nope');
    expect((await fetch(`${baseUrl}/media/${body.data.storageKey}/secret.txt`)).status).toBe(404);
    expect((await fetch(`${baseUrl}/media/../package.json`)).status).toBe(404);
  });

  it('rejects wrong format with 400, oversized (>5MB) with 413, and leaves no partial files', async () => {
    const before = await readdir(tempDir);

    const badForm = new FormData();
    badForm.append('file', new Blob([Buffer.from('not-an-image')], { type: 'image/jpeg' }), 'fake.jpg');
    const badRes = await fetch(`${baseUrl}/api/v1/admin/uploads/images`, {
      method: 'POST',
      headers: { authorization: `Bearer ${staffToken}` },
      body: badForm,
    });
    expect(badRes.status).toBe(400);

    const hugeBuf = Buffer.alloc(5 * 1024 * 1024 + 1024, 0xaa);
    const hugeForm = new FormData();
    hugeForm.append('file', new Blob([new Uint8Array(hugeBuf)], { type: 'image/jpeg' }), 'huge.jpg');
    const hugeRes = await fetch(`${baseUrl}/api/v1/admin/uploads/images`, {
      method: 'POST',
      headers: { authorization: `Bearer ${staffToken}` },
      body: hugeForm,
    });
    expect(hugeRes.status).toBe(413);

    const after = await readdir(tempDir);
    expect(after).toEqual(before);
  });

  it('normalizes trailing hyphen at the 32-char slug slice boundary so all four /media URLs return 200', async () => {
    const validPng = await sharp({
      create: { width: 400, height: 200, channels: 3, background: { r: 20, g: 120, b: 220 } },
    })
      .png()
      .toBuffer();

    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(validPng)], { type: 'image/png' }), `${'a'.repeat(31)}-boundary.png`);

    const uploadRes = await fetch(`${baseUrl}/api/v1/admin/uploads/images`, {
      method: 'POST',
      headers: { authorization: `Bearer ${staffToken}` },
      body: form,
    });
    expect(uploadRes.status).toBe(201);
    const body = (await uploadRes.json()) as {
      data: { storageKey: string; urls: Record<'thumb' | 'medium' | 'large' | 'banner', string> };
    };
    expect(body.data.storageKey).not.toContain('--');
    expect(body.data.storageKey).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*-[a-f0-9]{16}$/);

    for (const key of ['thumb', 'medium', 'large', 'banner'] as const) {
      const imgRes = await fetch(`${baseUrl}/media/${body.data.storageKey}/${key}.webp`);
      expect(imgRes.status).toBe(200);
    }
  });

  it('rejects a third upload before multipart parsing and frees slots after errors', async () => {
    const png = await sharp({ create: { width: 32, height: 32, channels: 3, background: 'red' } })
      .png()
      .toBuffer();
    const endpoint = `${baseUrl}/api/v1/admin/uploads/images`;
    const authorization = `Bearer ${staffToken}`;
    const uploads = app.get(UploadsService);
    const processImage = uploads.processAndStoreImage.bind(uploads);

    /** Holds an admitted handler until the test releases it. */
    function gate() {
      let enter!: () => void;
      let release!: () => void;
      const entered = new Promise<void>((resolve) => { enter = resolve; });
      const released = new Promise<void>((resolve) => { release = resolve; });
      return { enter, entered, release, released };
    }

    const first = gate();
    const second = gate();
    const spy = jest.spyOn(uploads, 'processAndStoreImage').mockImplementation(async (file) => {
      const hold = file?.originalname === 'first.png' ? first : file?.originalname === 'second.png' ? second : undefined;
      if (hold) {
        hold.enter();
        await hold.released;
      }
      return processImage(file);
    });

    /** Posts an image and fails promptly if the server does not respond. */
    function postImage(name: string, bytes: Buffer) {
      const form = new FormData();
      form.append('file', new Blob([new Uint8Array(bytes)], { type: 'image/png' }), name);
      return fetch(endpoint, { method: 'POST', headers: { authorization }, body: form, signal: AbortSignal.timeout(4000) });
    }

    /** Resolves on admission or fails if the request completes before reaching the handler. */
    async function waitForAdmission(entered: Promise<void>, request: Promise<Response>) {
      await Promise.race([entered, request.then(() => { throw new Error('Upload completed before admission'); })]);
    }

    /** Sends malformed multipart to distinguish early rejection from Multer validation. */
    const malformedUpload = () => fetch(endpoint, {
      method: 'POST', headers: { authorization, 'content-type': 'multipart/form-data' }, body: 'bad multipart',
      signal: AbortSignal.timeout(4000),
    });

    const firstResponse = postImage('first.png', Buffer.from('not an image'));
    const secondResponse = postImage('second.png', png);
    try {
      await Promise.all([waitForAdmission(first.entered, firstResponse), waitForAdmission(second.entered, secondResponse)]);
      const busy = await malformedUpload();
      expect(busy.status).toBe(503);
      expect(busy.headers.get('retry-after')).toBe('2');
      expect((await busy.json()) as unknown).toMatchObject({ success: false, path: '/api/v1/admin/uploads/images' });
      expect(spy).toHaveBeenCalledTimes(2);

      first.release();
      expect((await firstResponse).status).toBe(400);
      expect((await malformedUpload()).status).toBe(400);
      expect((await postImage('retry.png', png)).status).toBe(201);
      second.release();
      expect((await secondResponse).status).toBe(201);
    } finally {
      first.release();
      second.release();
      await Promise.allSettled([firstResponse, secondResponse]);
      spy.mockRestore();
    }
  });

  it('documents multipart image upload in Swagger', async () => {
    const res = await fetch(`${baseUrl}/api/docs-json`);
    expect(res.status).toBe(200);
    const doc = (await res.json()) as {
      paths: Record<string, { post: { requestBody: { content: Record<string, unknown> }; responses: Record<string, unknown> } }>;
    };
    const op = doc.paths['/api/v1/admin/uploads/images'].post;
    expect(op.requestBody.content['multipart/form-data']).toBeDefined();
    expect(op.responses['201']).toBeDefined();
    expect(op.responses['503']).toMatchObject({ headers: { 'Retry-After': expect.any(Object) } });
  });
});
