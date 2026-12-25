import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PaginationQueryDto, buildPaginationMeta } from '../../src/common/dto/pagination-query.dto';

describe('PaginationQueryDto', () => {
  it('uses defaults page=1 and pageSize=20 when omitted', async () => {
    const dto = plainToInstance(PaginationQueryDto, {});
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.page).toBe(1);
    expect(dto.pageSize).toBe(20);
  });

  it('accepts valid positive integers within bounds', async () => {
    const dto = plainToInstance(PaginationQueryDto, { page: '3', pageSize: '100' });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.page).toBe(3);
    expect(dto.pageSize).toBe(100);
  });

  it('rejects non-positive, fractional, or oversized pageSize values', async () => {
    const invalidCases = [
      { page: '0', pageSize: '20' },
      { page: '-1', pageSize: '20' },
      { page: '1.5', pageSize: '20' },
      { page: '1', pageSize: '0' },
      { page: '1', pageSize: '101' },
    ];

    for (const query of invalidCases) {
      const dto = plainToInstance(PaginationQueryDto, query);
      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    }
  });

  it('computes pagination meta accurately', () => {
    expect(buildPaginationMeta(1, 20, 0)).toEqual({ page: 1, pageSize: 20, total: 0, totalPages: 0 });
    expect(buildPaginationMeta(2, 20, 45)).toEqual({ page: 2, pageSize: 20, total: 45, totalPages: 3 });
  });
});
