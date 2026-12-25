import { BadRequestException } from '@nestjs/common';
import { SpecDataType } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateSpecDefinitionDto } from '../../src/modules/specifications/dto/create-spec-definition.dto';
import { validateSpecDefinitionShape } from '../../src/modules/specifications/spec-definition.validator';

describe('CP-06 specifications (unit)', () => {
  it('accepts valid shapes for all four SpecDataType values', () => {
    expect(validateSpecDefinitionShape(SpecDataType.TEXT, null, null)).toEqual({ unit: null, enumOptions: null });
    expect(validateSpecDefinitionShape(SpecDataType.NUMBER, 'GB', null)).toEqual({ unit: 'GB', enumOptions: null });
    expect(validateSpecDefinitionShape(SpecDataType.BOOLEAN, undefined, undefined)).toEqual({
      unit: null,
      enumOptions: null,
    });
    expect(validateSpecDefinitionShape(SpecDataType.ENUM, null, ['DDR4', 'DDR5'])).toEqual({
      unit: null,
      enumOptions: ['DDR4', 'DDR5'],
    });
  });

  it('rejects unit on non-NUMBER types', () => {
    expect(() => validateSpecDefinitionShape(SpecDataType.TEXT, 'GHz', null)).toThrow(BadRequestException);
    expect(() => validateSpecDefinitionShape(SpecDataType.BOOLEAN, 'W', null)).toThrow(BadRequestException);
    expect(() => validateSpecDefinitionShape(SpecDataType.ENUM, 'MB', ['A'])).toThrow(BadRequestException);
  });

  it('rejects invalid enumOptions for ENUM and rejects enumOptions on non-ENUM types', () => {
    expect(() => validateSpecDefinitionShape(SpecDataType.ENUM, null, [])).toThrow(BadRequestException);
    expect(() => validateSpecDefinitionShape(SpecDataType.ENUM, null, ['DDR5', 'DDR5'])).toThrow(BadRequestException);
    expect(() => validateSpecDefinitionShape(SpecDataType.ENUM, null, ['   '])).toThrow(BadRequestException);
    expect(() => validateSpecDefinitionShape(SpecDataType.TEXT, null, ['A'])).toThrow(BadRequestException);
    expect(() => validateSpecDefinitionShape(SpecDataType.NUMBER, 'W', ['550'])).toThrow(BadRequestException);

    // 255-char normalized option accepted; 256-char option rejected (ASCII and multi-byte emoji code points)
    const opt255 = 'x'.repeat(255);
    const opt256 = 'x'.repeat(256);
    const emoji255 = '🔒'.repeat(255);
    const emoji256 = '🔒'.repeat(256);
    expect(validateSpecDefinitionShape(SpecDataType.ENUM, null, [`  ${opt255}  `])).toEqual({
      unit: null,
      enumOptions: [opt255],
    });
    expect(validateSpecDefinitionShape(SpecDataType.ENUM, null, [`  ${emoji255}  `])).toEqual({
      unit: null,
      enumOptions: [emoji255],
    });
    expect(() => validateSpecDefinitionShape(SpecDataType.ENUM, null, [opt256])).toThrow(BadRequestException);
    expect(() => validateSpecDefinitionShape(SpecDataType.ENUM, null, [emoji256])).toThrow(BadRequestException);
  });

  it('validates CreateSpecDefinitionDto field formats', async () => {
    const valid = plainToInstance(CreateSpecDefinitionDto, {
      categoryId: '1',
      code: 'vram_gb',
      label: 'VRAM',
      dataType: SpecDataType.NUMBER,
      unit: 'GB',
      isFilterable: true,
    });
    expect(await validate(valid)).toHaveLength(0);

    const invalid = plainToInstance(CreateSpecDefinitionDto, {
      categoryId: '0',
      code: 'Bad-Code',
      label: '',
      dataType: 'UNKNOWN',
    });
    expect((await validate(invalid)).length).toBeGreaterThanOrEqual(4);
  });
});
