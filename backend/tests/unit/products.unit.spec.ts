import { BadRequestException } from '@nestjs/common';
import { SpecDataType } from '@prisma/client';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { LocalMediaStorageService } from '../../src/modules/storage/local-media-storage.service';
import {
  SpecDefMeta,
  assertStorageKeyExists,
  parseSpecFilterValue,
  validateTypedSpecValue,
} from '../../src/modules/products/product-validation.util';

const textDef: SpecDefMeta = { id: '1', code: 'socket', dataType: SpecDataType.TEXT, enumOptions: null };
const numDef: SpecDefMeta = { id: '2', code: 'vram_gb', dataType: SpecDataType.NUMBER, enumOptions: null };
const boolDef: SpecDefMeta = { id: '3', code: 'rgb', dataType: SpecDataType.BOOLEAN, enumOptions: null };
const enumDef: SpecDefMeta = { id: '4', code: 'memory', dataType: SpecDataType.ENUM, enumOptions: ['DDR4', 'DDR5'] };

describe('CP-08 product validation (unit)', () => {
  it('validates typed spec values across all four SpecDataType values', () => {
    expect(validateTypedSpecValue(textDef, '  AM5  ').valueText).toBe('AM5');
    expect(validateTypedSpecValue(numDef, 12.5).valueNumber).toBe('12.5');
    expect(validateTypedSpecValue(boolDef, true).valueBoolean).toBe(true);
    expect(validateTypedSpecValue(enumDef, 'DDR5').valueText).toBe('DDR5');

    expect(() => validateTypedSpecValue(textDef, '')).toThrow(BadRequestException);
    expect(() => validateTypedSpecValue(numDef, 'abc')).toThrow(BadRequestException);
    expect(() => validateTypedSpecValue(boolDef, 'true')).toThrow(BadRequestException);
    expect(() => validateTypedSpecValue(enumDef, 'DDR3')).toThrow(BadRequestException);
  });

  it('parses dynamic spec[code] filter values accurately', () => {
    expect(parseSpecFilterValue(numDef, 'gte', '8')).toEqual({ column: 'value_number', value: '8' });
    expect(parseSpecFilterValue(boolDef, 'eq', 'true')).toEqual({ column: 'value_boolean', value: 1 });
    expect(parseSpecFilterValue(enumDef, 'eq', 'DDR5')).toEqual({ column: 'value_text', value: 'DDR5' });
    expect(parseSpecFilterValue(textDef, 'eq', 'AM5')).toEqual({ column: 'value_text', value: 'AM5' });

    expect(() => parseSpecFilterValue(textDef, 'gte', 'AM5')).toThrow(BadRequestException);
    expect(() => parseSpecFilterValue(enumDef, 'eq', 'INVALID')).toThrow(BadRequestException);
    expect(() => parseSpecFilterValue(boolDef, 'eq', 'maybe')).toThrow(BadRequestException);
    expect(() => parseSpecFilterValue(numDef, 'eq', 'not-num')).toThrow(BadRequestException);
  });

  it('verifies uploaded storageKey files on disk and rejects missing/unsafe keys', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'jatech-cp08-unit-'));
    try {
      const key = 'sample-a1b2c3d4e5f60708';
      const target = path.join(dir, key);
      await mkdir(target, { recursive: true });
      await writeFile(path.join(target, 'thumb.webp'), 'x');
      await writeFile(path.join(target, 'medium.webp'), 'x');
      await writeFile(path.join(target, 'large.webp'), 'x');

      const storage = new LocalMediaStorageService(dir);
      await expect(assertStorageKeyExists(storage, key)).resolves.toBeUndefined();
      await expect(assertStorageKeyExists(storage, 'missing-key')).rejects.toThrow(BadRequestException);
      await expect(assertStorageKeyExists(storage, '../escape')).rejects.toThrow(BadRequestException);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
