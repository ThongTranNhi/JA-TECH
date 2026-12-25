import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('CP-04 auth & admin route protection (e2e)', () => {
  let app: INestApplication;
  let baseUrl: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ onModuleInit: async () => undefined, onModuleDestroy: async () => undefined })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);
    baseUrl = await app.getUrl();
  });

  afterAll(async () => {
    await app.close();
  });

  it('requires authentication (401) for /users/me and all 5 admin routes', async () => {
    const protectedEndpoints: Array<[string, string]> = [
      ['GET', '/api/v1/users/me'],
      ['PATCH', '/api/v1/users/me'],
      ['GET', '/api/v1/admin/roles'],
      ['GET', '/api/v1/admin/users'],
      ['GET', '/api/v1/admin/users/1'],
      ['PATCH', '/api/v1/admin/users/1/status'],
      ['PATCH', '/api/v1/admin/users/1/role'],
    ];

    for (const [method, path] of protectedEndpoints) {
      const res = await fetch(`${baseUrl}${path}`, { method });
      const body = (await res.json()) as Record<string, unknown>;
      expect(res.status).toBe(401);
      expect(body.success).toBe(false);
      expect((body.error as Record<string, unknown>).code).toBe('UNAUTHORIZED');
    }
  });

  it('blocks cookie-based /auth/refresh and /auth/logout with untrusted or missing Origin (403 CSRF)', async () => {
    for (const path of ['/api/v1/auth/refresh', '/api/v1/auth/logout']) {
      const missingRes = await fetch(`${baseUrl}${path}`, { method: 'POST' });
      const missingBody = (await missingRes.json()) as Record<string, unknown>;
      expect(missingRes.status).toBe(403);
      expect((missingBody.error as Record<string, unknown>).code).toBe('CSRF_ORIGIN_DENIED');

      const evilRes = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: { origin: 'https://attacker.example' },
      });
      const evilBody = (await evilRes.json()) as Record<string, unknown>;
      expect(evilRes.status).toBe(403);
      expect((evilBody.error as Record<string, unknown>).code).toBe('CSRF_ORIGIN_DENIED');
    }
  });

  it('publishes auth, users, and admin routes in Swagger without exposing passwordHash or refreshToken', async () => {
    const res = await fetch(`${baseUrl}/api/docs-json`);
    expect(res.status).toBe(200);
    const raw = await res.text();
    const doc = JSON.parse(raw) as { paths: Record<string, unknown> };

    expect(doc.paths['/api/v1/auth/register']).toBeDefined();
    expect(doc.paths['/api/v1/auth/login']).toBeDefined();
    expect(doc.paths['/api/v1/auth/refresh']).toBeDefined();
    expect(doc.paths['/api/v1/auth/logout']).toBeDefined();
    expect(doc.paths['/api/v1/users/me']).toBeDefined();
    expect(doc.paths['/api/v1/admin/roles']).toBeDefined();
    expect(doc.paths['/api/v1/admin/users']).toBeDefined();
    expect(raw).not.toContain('passwordHash');
    expect(raw).not.toContain('"refreshToken"');
  });

  it('refuses to initialize AppModule when JWT_ACCESS_SECRET is missing', async () => {
    const previous = process.env.JWT_ACCESS_SECRET;
    process.env.JWT_ACCESS_SECRET = '';
    try {
      const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
        .overrideProvider(PrismaService)
        .useValue({ onModuleInit: async () => undefined, onModuleDestroy: async () => undefined })
        .compile();
      const missingSecretApp = moduleRef.createNestApplication();
      await expect(missingSecretApp.init()).rejects.toThrow(/JWT_ACCESS_SECRET is required/);
      await missingSecretApp.close();
    } finally {
      if (previous === undefined) {
        delete process.env.JWT_ACCESS_SECRET;
      } else {
        process.env.JWT_ACCESS_SECRET = previous;
      }
    }
  });
});
