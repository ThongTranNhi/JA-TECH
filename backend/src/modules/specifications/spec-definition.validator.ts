import { BadRequestException } from '@nestjs/common';
import { SpecDataType } from '@prisma/client';

/** Normalized specification type configuration validated against domain rules. */
export interface NormalizedSpecShape {
  unit: string | null;
  enumOptions: string[] | null;
}

/**
 * Validates the combined (post-merge) specification definition rules:
 * - `unit` is only permitted when `dataType === NUMBER`
 * - `enumOptions` is required (non-empty unique non-blank strings) when `dataType === ENUM`
 *   and must be omitted/null for all other data types.
 */
export function validateSpecDefinitionShape(
  dataType: SpecDataType,
  rawUnit: string | null | undefined,
  rawEnumOptions: string[] | null | undefined,
): NormalizedSpecShape {
  const normalizedUnit =
    typeof rawUnit === 'string' && rawUnit.trim().length > 0 ? rawUnit.trim() : null;

  if (dataType !== SpecDataType.NUMBER && normalizedUnit !== null) {
    throw new BadRequestException({
      code: 'INVALID_SPEC_UNIT',
      message: 'unit is only allowed when dataType is NUMBER',
    });
  }

  if (dataType === SpecDataType.ENUM) {
    if (!Array.isArray(rawEnumOptions) || rawEnumOptions.length === 0) {
      throw new BadRequestException({
        code: 'INVALID_SPEC_ENUM_OPTIONS',
        message: 'enumOptions must be a non-empty array of strings when dataType is ENUM',
      });
    }
    const cleaned: string[] = [];
    const seen = new Set<string>();
    for (const entry of rawEnumOptions) {
      const value = typeof entry === 'string' ? entry.trim() : '';
      if (!value) {
        throw new BadRequestException({
          code: 'INVALID_SPEC_ENUM_OPTIONS',
          message: 'enumOptions entries must be non-empty strings',
        });
      }
      if (Array.from(value).length > 255) {
        throw new BadRequestException({
          code: 'INVALID_SPEC_ENUM_OPTIONS',
          message: 'Each enumOptions entry must not exceed 255 characters',
        });
      }
      if (seen.has(value)) {
        throw new BadRequestException({
          code: 'INVALID_SPEC_ENUM_OPTIONS',
          message: 'enumOptions must not contain duplicate values',
        });
      }
      seen.add(value);
      cleaned.push(value);
    }
    return { unit: null, enumOptions: cleaned };
  }

  if (rawEnumOptions !== null && rawEnumOptions !== undefined) {
    throw new BadRequestException({
      code: 'INVALID_SPEC_ENUM_OPTIONS',
      message: 'enumOptions is only allowed when dataType is ENUM',
    });
  }

  return { unit: normalizedUnit, enumOptions: null };
}
