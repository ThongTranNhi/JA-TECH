import { CallHandler, ExecutionContext } from '@nestjs/common';
import { firstValueFrom, of } from 'rxjs';
import { serializeBigInt } from '../../src/common/utils/serialize-bigint.util';
import { TransformResponseInterceptor } from '../../src/interceptors/transform-response.interceptor';

class NestedAmountDto {
  constructor(
    public readonly amount: bigint,
    public readonly updatedAt: Date,
  ) {}
}

class SampleResponseDto {
  constructor(
    public readonly id: bigint,
    public readonly pricing: NestedAmountDto,
    public readonly related: NestedAmountDto[],
  ) {}
}

describe('serializeBigInt', () => {
  it('converts nested BigInt values above MAX_SAFE_INTEGER to exact decimal strings', () => {
    const huge = 90071992547409931234n;
    const negHuge = -9223372036854775808n;
    const createdAt = new Date('2026-12-22T09:00:00.000Z');

    const output = serializeBigInt({
      id: huge,
      nested: {
        price: 15990000n,
        items: [{ skuId: negHuge }, { count: 2 }],
      },
      createdAt,
      empty: null,
    });

    expect(output).toEqual({
      id: '90071992547409931234',
      nested: {
        price: '15990000',
        items: [{ skuId: '-9223372036854775808' }, { count: 2 }],
      },
      createdAt: '2026-12-22T09:00:00.000Z',
      empty: null,
    });
    expect(() => JSON.stringify(output)).not.toThrow();
  });

  it('converts BigInt values inside nested class DTO instances without losing precision', () => {
    const updatedAt = new Date('2026-12-22T10:00:00.000Z');
    const dto = new SampleResponseDto(
      90071992547409931234n,
      new NestedAmountDto(99999999999999999999n, updatedAt),
      [new NestedAmountDto(-9223372036854775808n, updatedAt)],
    );

    const output = serializeBigInt(dto);

    expect(output).toEqual({
      id: '90071992547409931234',
      pricing: { amount: '99999999999999999999', updatedAt: '2026-12-22T10:00:00.000Z' },
      related: [{ amount: '-9223372036854775808', updatedAt: '2026-12-22T10:00:00.000Z' }],
    });
    expect(() => JSON.stringify(output)).not.toThrow();
  });
});

describe('TransformResponseInterceptor', () => {
  const interceptor = new TransformResponseInterceptor();
  const context = {
    switchToHttp: () => ({ getResponse: () => ({ statusCode: 200 }) }),
  } as unknown as ExecutionContext;

  it('wraps regular payloads with serialized BigInt values', async () => {
    const next: CallHandler = { handle: () => of({ id: 90071992547409931234n }) };
    const result = await firstValueFrom(interceptor.intercept(context, next));

    expect(result).toEqual({
      success: true,
      data: { id: '90071992547409931234' },
    });
  });

  it('hoists pagination meta when controller returns { data, meta }', async () => {
    const meta = { page: 1, pageSize: 20, total: 1, totalPages: 1 };
    const next: CallHandler = { handle: () => of({ data: [{ id: 1n }], meta }) };
    const result = await firstValueFrom(interceptor.intercept(context, next));

    expect(result).toEqual({
      success: true,
      data: [{ id: '1' }],
      meta,
    });
  });
});
