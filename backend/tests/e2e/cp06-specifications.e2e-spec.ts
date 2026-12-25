import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('CP-06 specifications HTTP exposure (e2e)', () => {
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

  it('requires authentication (401) for all admin spec-definition endpoints', async () => {
    const endpoints: Array<[string, string]> = [
      ['GET', '/api/v1/admin/spec-definitions'],
      ['POST', '/api/v1/admin/spec-definitions'],
      ['PATCH', '/api/v1/admin/spec-definitions/1'],
      ['DELETE', '/api/v1/admin/spec-definitions/1'],
    ];
    for (const [method, path] of endpoints) {
      const res = await fetch(`${baseUrl}${path}`, { method });
      expect(res.status).toBe(401);
    }
  });

  it('documents public and admin spec-definition endpoints in Swagger', async () => {
    const res = await fetch(`${baseUrl}/api/docs-json`);
    expect(res.status).toBe(200);
    const doc = (await res.json()) as { paths: Record<string, Record<string, { responses: Record<string, unknown> }>> };

    expect(doc.paths['/api/v1/categories/{slug}/spec-definitions'].get).toBeDefined();
    expect(doc.paths['/api/v1/admin/spec-definitions'].get).toBeDefined();
    expect(doc.paths['/api/v1/admin/spec-definitions'].post).toBeDefined();
    expect(doc.paths['/api/v1/admin/spec-definitions/{id}'].patch).toBeDefined();
    expect(doc.paths['/api/v1/admin/spec-definitions/{id}'].delete.responses['204']).toBeDefined();
  });
});
