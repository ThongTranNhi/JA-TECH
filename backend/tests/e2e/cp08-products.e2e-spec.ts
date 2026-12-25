import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('CP-08 products HTTP exposure (e2e)', () => {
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

  it('requires authentication (401) for all admin product endpoints', async () => {
    const endpoints: Array<[string, string]> = [
      ['GET', '/api/v1/admin/products'],
      ['GET', '/api/v1/admin/products/1'],
      ['POST', '/api/v1/admin/products'],
      ['PATCH', '/api/v1/admin/products/1'],
      ['DELETE', '/api/v1/admin/products/1'],
    ];
    for (const [method, path] of endpoints) {
      const res = await fetch(`${baseUrl}${path}`, { method });
      expect(res.status).toBe(401);
    }
  });

  it('documents public and admin product routes in Swagger', async () => {
    const res = await fetch(`${baseUrl}/api/docs-json`);
    expect(res.status).toBe(200);
    const doc = (await res.json()) as { paths: Record<string, Record<string, { responses: Record<string, unknown> }>> };

    expect(doc.paths['/api/v1/products'].get).toBeDefined();
    expect(doc.paths['/api/v1/products/{slug}'].get).toBeDefined();
    expect(doc.paths['/api/v1/admin/products'].get).toBeDefined();
    expect(doc.paths['/api/v1/admin/products'].post).toBeDefined();
    expect(doc.paths['/api/v1/admin/products/{id}'].get).toBeDefined();
    expect(doc.paths['/api/v1/admin/products/{id}'].patch).toBeDefined();
    expect(doc.paths['/api/v1/admin/products/{id}'].delete.responses['204']).toBeDefined();
  });
});
