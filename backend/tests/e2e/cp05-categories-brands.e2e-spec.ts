import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('CP-05 categories & brands HTTP exposure (e2e)', () => {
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

  it('requires authentication (401) for all admin category and brand routes', async () => {
    const endpoints: Array<[string, string]> = [
      ['POST', '/api/v1/admin/categories'],
      ['PATCH', '/api/v1/admin/categories/1'],
      ['DELETE', '/api/v1/admin/categories/1'],
      ['POST', '/api/v1/admin/brands'],
      ['PATCH', '/api/v1/admin/brands/1'],
      ['DELETE', '/api/v1/admin/brands/1'],
    ];
    for (const [method, path] of endpoints) {
      const res = await fetch(`${baseUrl}${path}`, { method });
      expect(res.status).toBe(401);
    }
  });

  it('documents public and admin categories/brands routes in Swagger', async () => {
    const res = await fetch(`${baseUrl}/api/docs-json`);
    expect(res.status).toBe(200);
    const doc = (await res.json()) as { paths: Record<string, Record<string, { responses: Record<string, unknown> }>> };

    expect(doc.paths['/api/v1/categories']).toBeDefined();
    expect(doc.paths['/api/v1/categories/{slug}']).toBeDefined();
    expect(doc.paths['/api/v1/brands']).toBeDefined();
    expect(doc.paths['/api/v1/brands/{slug}']).toBeDefined();
    expect(doc.paths['/api/v1/admin/categories'].post).toBeDefined();
    expect(doc.paths['/api/v1/admin/categories/{id}'].delete.responses['204']).toBeDefined();
    expect(doc.paths['/api/v1/admin/brands'].post).toBeDefined();
    expect(doc.paths['/api/v1/admin/brands/{id}'].delete.responses['204']).toBeDefined();
  });
});
