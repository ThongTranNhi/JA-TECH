import { Controller, Get, HttpException, HttpStatus, INestApplication, InternalServerErrorException, Query } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { PaginationQueryDto } from '../../src/common/dto/pagination-query.dto';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';

class NestedBigIntDto {
  constructor(public readonly value: bigint) {}
}

class BigIntResponseDto {
  constructor(
    public readonly id: bigint,
    public readonly nested: NestedBigIntDto,
    public readonly list: NestedBigIntDto[],
  ) {}
}

@Controller('__cp01_test')
class Cp01ProbeController {
  @Get('bigint')
  getBigInt(): Record<string, unknown> {
    return {
      id: 90071992547409931234n,
      nested: { items: [{ amount: -9223372036854775808n }, { ok: true }] },
    };
  }

  @Get('bigint-dto')
  getBigIntDto(): BigIntResponseDto {
    return new BigIntResponseDto(
      90071992547409931234n,
      new NestedBigIntDto(99999999999999999999n),
      [new NestedBigIntDto(-9223372036854775808n)],
    );
  }

  @Get('pagination')
  getPagination(@Query() query: PaginationQueryDto): PaginationQueryDto {
    return query;
  }

  @Get('boom')
  getBoom(): never {
    throw new Error('SECRET_DB_PASSWORD_LEAK');
  }

  @Get('boom-http-500')
  getBoomHttp500(): never {
    throw new InternalServerErrorException('SECRET_INTERNAL_EXCEPTION_LEAK');
  }

  @Get('boom-http-500-details')
  getBoomHttp500Details(): never {
    throw new HttpException(
      { code: 'RAW_DB_ERROR', message: 'SECRET_DETAILS_LEAK', details: ['sql trace line'] },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

describe('CP-01 HTTP contract (e2e)', () => {
  let app: INestApplication;
  let baseUrl: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [Cp01ProbeController],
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

  it('GET /api/v1/health returns 200 with standard success envelope', async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`);
    const body = (await res.json()) as Record<string, unknown>;

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.meta).toBeUndefined();
    const data = body.data as Record<string, unknown>;
    expect(data.status).toBe('ok');
    expect(typeof data.timestamp).toBe('string');
  });

  it('returns 404 with standard error envelope for unknown routes', async () => {
    const res = await fetch(`${baseUrl}/api/v1/does-not-exist`);
    const body = (await res.json()) as Record<string, unknown>;

    expect(res.status).toBe(404);
    expect(body.success).toBe(false);
    expect(body.path).toBe('/api/v1/does-not-exist');
    expect(typeof body.timestamp).toBe('string');
    const error = body.error as Record<string, unknown>;
    expect(error.code).toBe('NOT_FOUND');
    expect(typeof error.message).toBe('string');
  });

  it('returns 400 with VALIDATION_ERROR envelope for invalid pagination query', async () => {
    const res = await fetch(`${baseUrl}/api/v1/__cp01_test/pagination?page=0&pageSize=101`);
    const body = (await res.json()) as Record<string, unknown>;

    expect(res.status).toBe(400);
    expect(body.success).toBe(false);
    const error = body.error as Record<string, unknown>;
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(error.details)).toBe(true);
    expect((error.details as unknown[]).length).toBeGreaterThanOrEqual(2);
  });

  it('returns 500 without leaking stack trace or internal error message', async () => {
    const res = await fetch(`${baseUrl}/api/v1/__cp01_test/boom`);
    const raw = await res.text();
    const body = JSON.parse(raw) as Record<string, unknown>;

    expect(res.status).toBe(500);
    expect(body.success).toBe(false);
    expect(raw).not.toContain('SECRET_DB_PASSWORD_LEAK');
    expect(raw).not.toContain('stack');
    const error = body.error as Record<string, unknown>;
    expect(error.code).toBe('INTERNAL_SERVER_ERROR');
    expect(error.message).toBe('Internal server error');
  });

  it('sanitizes InternalServerErrorException and custom 500 HttpException responses', async () => {
    const r1 = await fetch(`${baseUrl}/api/v1/__cp01_test/boom-http-500`);
    const raw1 = await r1.text();
    const body1 = JSON.parse(raw1) as Record<string, unknown>;
    expect(r1.status).toBe(500);
    expect(raw1).not.toContain('SECRET_INTERNAL_EXCEPTION_LEAK');
    expect(body1.error).toEqual({ code: 'INTERNAL_SERVER_ERROR', message: 'Internal server error' });

    const r2 = await fetch(`${baseUrl}/api/v1/__cp01_test/boom-http-500-details`);
    const raw2 = await r2.text();
    const body2 = JSON.parse(raw2) as Record<string, unknown>;
    expect(r2.status).toBe(500);
    expect(raw2).not.toContain('SECRET_DETAILS_LEAK');
    expect(raw2).not.toContain('sql trace line');
    expect(raw2).not.toContain('RAW_DB_ERROR');
    expect(body2.error).toEqual({ code: 'INTERNAL_SERVER_ERROR', message: 'Internal server error' });
  });

  it('preserves nested BigInt values inside class DTO instances over HTTP', async () => {
    const res = await fetch(`${baseUrl}/api/v1/__cp01_test/bigint-dto`);
    const body = (await res.json()) as Record<string, unknown>;

    expect(res.status).toBe(200);
    expect(body).toEqual({
      success: true,
      data: {
        id: '90071992547409931234',
        nested: { value: '99999999999999999999' },
        list: [{ value: '-9223372036854775808' }],
      },
    });
  });

  it('preserves nested BigInt values above MAX_SAFE_INTEGER as decimal strings over HTTP', async () => {
    const res = await fetch(`${baseUrl}/api/v1/__cp01_test/bigint`);
    const body = (await res.json()) as Record<string, unknown>;

    expect(res.status).toBe(200);
    expect(body).toEqual({
      success: true,
      data: {
        id: '90071992547409931234',
        nested: { items: [{ amount: '-9223372036854775808' }, { ok: true }] },
      },
    });
  });

  it('serves Swagger UI and unwrapped OpenAPI JSON with envelope health schema', async () => {
    const uiRes = await fetch(`${baseUrl}/api/docs`);
    expect(uiRes.status).toBe(200);
    const html = await uiRes.text();
    expect(html.toLowerCase()).toContain('swagger');

    const jsonRes = await fetch(`${baseUrl}/api/docs-json`);
    expect(jsonRes.status).toBe(200);
    const doc = (await jsonRes.json()) as {
      openapi: string;
      paths: Record<string, { get: { responses: Record<string, { content: { 'application/json': { schema: { properties: Record<string, unknown> } } } }> } }>;
    };
    expect(doc.openapi).toBeDefined();
    const healthSchema = doc.paths['/api/v1/health'].get.responses['200'].content['application/json'].schema;
    expect(healthSchema.properties.success).toBeDefined();
    expect(healthSchema.properties.data).toBeDefined();
  });
});
