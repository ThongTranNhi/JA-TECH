import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('CP-16 Security Hardening (Helmet & Scoped Rate Limit e2e)', () => {
  let app: INestApplication;
  let baseUrl: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({
        onModuleInit: async () => undefined,
        onModuleDestroy: async () => undefined,
        $queryRaw: async () => [{ ok: 1 }],
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);
    baseUrl = await app.getUrl();
  });

  afterAll(async () => {
    await app.close();
  });

  it('sets Helmet security headers on API, /media cross-origin, and Swagger UI/JSON', async () => {
    const health = await fetch(`${baseUrl}/api/v1/health`);
    expect(health.status).toBe(200);
    expect(health.headers.get('x-content-type-options')).toBe('nosniff');
    expect(health.headers.get('x-frame-options')).toBe('SAMEORIGIN');
    expect(health.headers.get('cross-origin-resource-policy')).toBe('same-origin');

    const media = await fetch(`${baseUrl}/media/nonexistent/thumb.webp`);
    expect(media.headers.get('cross-origin-resource-policy')).toBe('cross-origin');
    await media.text();

    const swaggerUi = await fetch(`${baseUrl}/api/docs`);
    expect(swaggerUi.status).toBe(200);
    expect(swaggerUi.headers.get('content-security-policy') ?? '').toContain("'unsafe-inline'");

    const swaggerJson = await fetch(`${baseUrl}/api/docs-json`);
    expect(swaggerJson.status).toBe(200);
  });

  it('throttles auth/login (10/60s), orders checkout (10/60s), and chatbot/query (30/60s) independently', async () => {
    // 1. Auth login: 10 allowed, 11th -> 429
    for (let i = 0; i < 10; i++) {
      const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      await res.text();
      expect(res.status).not.toBe(429);
    }
    const authBlocked = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(authBlocked.status).toBe(429);
    const authBody = (await authBlocked.json()) as {
      success: boolean;
      error: { code: string };
      timestamp: string;
      path: string;
    };
    expect(authBody.success).toBe(false);
    expect(authBody.error.code).toBe('TOO_MANY_REQUESTS');
    expect(authBody.path).toBe('/api/v1/auth/login');

    // 2. Orders checkout: 10 allowed, 11th -> 429 (independent bucket from auth)
    for (let i = 0; i < 10; i++) {
      const res = await fetch(`${baseUrl}/api/v1/orders`, { method: 'POST' });
      await res.text();
      expect(res.status).not.toBe(429);
    }
    const orderBlocked = await fetch(`${baseUrl}/api/v1/orders`, { method: 'POST' });
    await orderBlocked.text();
    expect(orderBlocked.status).toBe(429);

    // 3. Chatbot query: 30 allowed, 31st -> 429 (independent bucket)
    for (let i = 0; i < 30; i++) {
      const res = await fetch(`${baseUrl}/api/v1/chatbot/query`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: 'xin chào' }),
      });
      await res.text();
      expect(res.status).not.toBe(429);
    }
    const botBlocked = await fetch(`${baseUrl}/api/v1/chatbot/query`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message: 'xin chào' }),
    });
    await botBlocked.text();
    expect(botBlocked.status).toBe(429);

    // 4. Out-of-scope route (/health) is NOT throttled
    const health = await fetch(`${baseUrl}/api/v1/health`);
    expect(health.status).toBe(200);
  });
});
