import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('CP-09 inventory HTTP exposure (e2e)', () => {
  let app: INestApplication;
  let baseUrl: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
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

  it('requires authentication (401) for all three admin inventory routes', async () => {
    const routes: Array<[string, string]> = [
      ['GET', '/api/v1/admin/inventory'],
      ['GET', '/api/v1/admin/inventory/1/logs'],
      ['PATCH', '/api/v1/admin/inventory/1/adjust'],
    ];

    for (const [method, path] of routes) {
      const res = await fetch(`${baseUrl}${path}`, { method });
      await res.text();
      expect(res.status).toBe(401);
    }
  });

  it('documents all three CP-09 inventory routes in Swagger', async () => {
    const res = await fetch(`${baseUrl}/api/docs-json`);
    expect(res.status).toBe(200);
    const doc = (await res.json()) as { paths: Record<string, Record<string, unknown>> };

    expect(doc.paths['/api/v1/admin/inventory'].get).toBeDefined();
    expect(doc.paths['/api/v1/admin/inventory/{productId}/logs'].get).toBeDefined();
    expect(doc.paths['/api/v1/admin/inventory/{productId}/adjust'].patch).toBeDefined();
  });
});
