import { CallHandler, ExecutionContext, HttpStatus } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { firstValueFrom, of } from 'rxjs';
import { TransformResponseInterceptor } from '../../src/interceptors/transform-response.interceptor';
import { CreateBrandDto } from '../../src/modules/brands/dto/create-brand.dto';
import { hasCategoryCycle } from '../../src/modules/categories/categories.repository';
import { CreateCategoryDto } from '../../src/modules/categories/dto/create-category.dto';

describe('CP-05 categories & brands (unit)', () => {
  it('detects self-parent and multi-hop category cycles accurately', () => {
    const tree = new Map<string, string | null>([
      ['1', null],
      ['2', '1'],
      ['3', '2'],
    ]);
    expect(hasCategoryCycle(tree, '1', '1')).toBe(true);
    expect(hasCategoryCycle(tree, '1', '2')).toBe(true);
    expect(hasCategoryCycle(tree, '1', '3')).toBe(true);
    expect(hasCategoryCycle(tree, '3', '1')).toBe(false);
    expect(hasCategoryCycle(tree, '2', '3')).toBe(true);
  });

  it('validates kebab-case slugs and positive integer string parentId', async () => {
    const validCat = plainToInstance(CreateCategoryDto, { slug: 'gaming-cpu', name: 'Gaming CPU', parentId: '12' });
    expect(await validate(validCat)).toHaveLength(0);

    const invalidCat = plainToInstance(CreateCategoryDto, { slug: 'Bad Slug!', name: 'Bad', parentId: '0' });
    expect((await validate(invalidCat)).length).toBeGreaterThanOrEqual(2);

    const validBrand = plainToInstance(CreateBrandDto, { slug: 'cooler-master', name: 'Cooler Master' });
    expect(await validate(validBrand)).toHaveLength(0);

    const invalidBrand = plainToInstance(CreateBrandDto, { slug: 'UPPERCASE', name: 'Bad' });
    expect((await validate(invalidBrand)).length).toBeGreaterThan(0);
  });

  it('TransformResponseInterceptor leaves 204 No Content response body empty', async () => {
    const interceptor = new TransformResponseInterceptor();
    const ctx = {
      switchToHttp: () => ({ getResponse: () => ({ statusCode: HttpStatus.NO_CONTENT }) }),
    } as unknown as ExecutionContext;
    const next: CallHandler = { handle: () => of(undefined) };

    const result = await firstValueFrom(interceptor.intercept(ctx, next));
    expect(result).toBeUndefined();
  });
});
