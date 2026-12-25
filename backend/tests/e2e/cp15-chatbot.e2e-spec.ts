import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('CP-15 Chatbot HTTP exposure and DTO validation (e2e)', () => {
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

  it('rejects empty, non-string, >500 chars, and extra fields with 400', async () => {
    for (const body of [
      { message: '   ' },
      { message: 12345 },
      { message: 'a'.repeat(501) },
      { message: 'VGA', extraField: true },
    ]) {
      const res = await fetch(`${baseUrl}/api/v1/chatbot/query`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      await res.text();
      expect(res.status).toBe(400);
    }
  });

  it('documents POST /api/v1/chatbot/query in Swagger', async () => {
    const res = await fetch(`${baseUrl}/api/docs-json`);
    expect(res.status).toBe(200);
    const doc = (await res.json()) as {
      paths: Record<string, Record<string, { responses: Record<string, unknown> }>>;
    };
    expect(doc.paths['/api/v1/chatbot/query'].post.responses['200']).toBeDefined();
  });
});
