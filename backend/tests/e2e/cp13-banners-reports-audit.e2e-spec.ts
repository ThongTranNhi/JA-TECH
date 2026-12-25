import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('CP-13 Banners, Reports & Audit Logs HTTP exposure (e2e)', () => {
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

  it('requires authentication (401) for all admin banners, reports, and audit-logs routes', async () => {
    const protectedRoutes: Array<[string, string]> = [
      ['GET', '/api/v1/admin/banners'],
      ['POST', '/api/v1/admin/banners'],
      ['PATCH', '/api/v1/admin/banners/1'],
      ['DELETE', '/api/v1/admin/banners/1'],
      ['GET', '/api/v1/admin/reports/overview'],
      ['GET', '/api/v1/admin/reports/revenue?from=2026-12-01&to=2026-12-31'],
      ['GET', '/api/v1/admin/audit-logs'],
    ];
    for (const [method, path] of protectedRoutes) {
      const res = await fetch(`${baseUrl}${path}`, { method });
      await res.text();
      expect(res.status).toBe(401);
    }
  });

  it('documents all CP-13 routes in Swagger', async () => {
    const res = await fetch(`${baseUrl}/api/docs-json`);
    expect(res.status).toBe(200);
    const doc = (await res.json()) as {
      paths: Record<string, Record<string, { responses: Record<string, unknown> }>>;
    };

    expect(doc.paths['/api/v1/banners'].get.responses['200']).toBeDefined();
    expect(doc.paths['/api/v1/admin/banners'].get.responses['200']).toBeDefined();
    expect(doc.paths['/api/v1/admin/banners'].post.responses['201']).toBeDefined();
    expect(doc.paths['/api/v1/admin/banners/{id}'].patch.responses['200']).toBeDefined();
    expect(doc.paths['/api/v1/admin/banners/{id}'].delete.responses['204']).toBeDefined();
    expect(doc.paths['/api/v1/admin/reports/overview'].get.responses['200']).toBeDefined();
    expect(doc.paths['/api/v1/admin/reports/revenue'].get.responses['200']).toBeDefined();
    expect(doc.paths['/api/v1/admin/audit-logs'].get.responses['200']).toBeDefined();
  });
});
