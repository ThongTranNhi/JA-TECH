import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('CP-10 Cart HTTP exposure (e2e)', () => {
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

  it('requires authentication (401) for all five cart endpoints', async () => {
    const endpoints: Array<[string, string]> = [
      ['GET', '/api/v1/cart'],
      ['POST', '/api/v1/cart/items'],
      ['PATCH', '/api/v1/cart/items/1'],
      ['DELETE', '/api/v1/cart/items/1'],
      ['DELETE', '/api/v1/cart'],
    ];
    for (const [method, path] of endpoints) {
      const res = await fetch(`${baseUrl}${path}`, { method });
      await res.text();
      expect(res.status).toBe(401);
    }
  });

  it('documents all five cart routes in Swagger', async () => {
    const res = await fetch(`${baseUrl}/api/docs-json`);
    expect(res.status).toBe(200);
    const doc = (await res.json()) as {
      paths: Record<string, Record<string, { responses: Record<string, unknown> }>>;
    };

    expect(doc.paths['/api/v1/cart'].get).toBeDefined();
    expect(doc.paths['/api/v1/cart'].delete.responses['204']).toBeDefined();
    expect(doc.paths['/api/v1/cart/items'].post.responses['201']).toBeDefined();
    expect(doc.paths['/api/v1/cart/items'].post.responses['200']).toBeDefined();
    expect(doc.paths['/api/v1/cart/items/{productId}'].patch).toBeDefined();
    expect(doc.paths['/api/v1/cart/items/{productId}'].delete.responses['204']).toBeDefined();
  });
});
