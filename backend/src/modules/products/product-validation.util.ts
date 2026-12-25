import { BadGatewayException, BadRequestException } from '@nestjs/common';
import { SpecDataType } from '@prisma/client';
import {
  MediaStorageDriver,
  MediaStorageUpstreamError,
  buildMediaObjectKey,
  isValidStorageKey,
} from '../storage/media-storage.interface';

/** Minimal definition projection required to validate a product spec value. */
export interface SpecDefMeta {
  id: string;
  code: string;
  dataType: SpecDataType;
  enumOptions: string[] | null;
}

/** Normalized database column values for a validated product_specs row. */
export interface NormalizedSpecValue {
  specDefinitionId: bigint;
  valueText: string | null;
  valueNumber: string | null;
  valueBoolean: boolean | null;
}

/** Verifies that processed thumb, medium, and large WebP objects exist in the active storage driver. */
export async function assertStorageKeyExists(
  storage: MediaStorageDriver,
  storageKey: string,
): Promise<void> {
  if (!isValidStorageKey(storageKey)) {
    throw new BadRequestException({
      code: 'INVALID_IMAGE_STORAGE_KEY',
      message: `Invalid storageKey "${storageKey}"`,
    });
  }
  for (const variant of ['thumb', 'medium', 'large'] as const) {
    const objectKey = buildMediaObjectKey(storageKey, variant);
    let found: boolean;
    try {
      found = await storage.exists(objectKey);
    } catch (error) {
      if (error instanceof MediaStorageUpstreamError) {
        throw new BadGatewayException({
          code: 'MEDIA_STORAGE_UNAVAILABLE',
          message: 'Unable to verify uploaded image in media storage',
        });
      }
      throw error;
    }
    if (!found) {
      throw new BadRequestException({
        code: 'IMAGE_STORAGE_KEY_NOT_FOUND',
        message: `Uploaded image "${storageKey}" does not exist or is incomplete`,
      });
    }
  }
}

/** Validates a single typed spec input value against its SpecDefinition metadata. */
export function validateTypedSpecValue(def: SpecDefMeta, rawValue: unknown): NormalizedSpecValue {
  const specDefinitionId = BigInt(def.id);

  if (def.dataType === SpecDataType.TEXT) {
    if (typeof rawValue !== 'string' || rawValue.trim().length === 0 || Array.from(rawValue.trim()).length > 255) {
      throw new BadRequestException({
        code: 'INVALID_PRODUCT_SPEC',
        message: `Spec "${def.code}" requires a non-empty string up to 255 characters`,
      });
    }
    return { specDefinitionId, valueText: rawValue.trim(), valueNumber: null, valueBoolean: null };
  }

  if (def.dataType === SpecDataType.ENUM) {
    if (typeof rawValue !== 'string' || !def.enumOptions?.includes(rawValue.trim())) {
      throw new BadRequestException({
        code: 'INVALID_PRODUCT_SPEC',
        message: `Spec "${def.code}" must be one of: ${(def.enumOptions ?? []).join(', ')}`,
      });
    }
    return { specDefinitionId, valueText: rawValue.trim(), valueNumber: null, valueBoolean: null };
  }

  if (def.dataType === SpecDataType.NUMBER) {
    const str = typeof rawValue === 'number' && Number.isFinite(rawValue) ? String(rawValue) : typeof rawValue === 'string' ? rawValue.trim() : '';
    if (!/^-?\d+(?:\.\d{1,4})?$/.test(str)) {
      throw new BadRequestException({
        code: 'INVALID_PRODUCT_SPEC',
        message: `Spec "${def.code}" requires a finite numeric value (max 4 decimal places)`,
      });
    }
    return { specDefinitionId, valueText: null, valueNumber: str, valueBoolean: null };
  }

  if (def.dataType === SpecDataType.BOOLEAN) {
    if (typeof rawValue !== 'boolean') {
      throw new BadRequestException({
        code: 'INVALID_PRODUCT_SPEC',
        message: `Spec "${def.code}" requires a boolean value`,
      });
    }
    return { specDefinitionId, valueText: null, valueNumber: null, valueBoolean: rawValue };
  }

  throw new BadRequestException({
    code: 'INVALID_PRODUCT_SPEC',
    message: `Unsupported spec dataType for "${def.code}"`,
  });
}

/** Parses a query-string value for a spec filter (supports NUMBER/BOOLEAN/TEXT/ENUM). */
export function parseSpecFilterValue(
  def: SpecDefMeta,
  operator: 'eq' | 'gte' | 'lte',
  rawValue: string,
): { column: 'value_text' | 'value_number' | 'value_boolean'; value: string | number } {
  const trimmed = rawValue.trim();

  if (def.dataType === SpecDataType.NUMBER) {
    if (!/^-?\d+(?:\.\d{1,4})?$/.test(trimmed)) {
      throw new BadRequestException({
        code: 'INVALID_SPEC_FILTER',
        message: `Filter for NUMBER spec "${def.code}" must be a numeric value`,
      });
    }
    return { column: 'value_number', value: trimmed };
  }

  if (operator !== 'eq') {
    throw new BadRequestException({
      code: 'INVALID_SPEC_FILTER',
      message: `Range operator is only supported for NUMBER specs ("${def.code}")`,
    });
  }

  if (def.dataType === SpecDataType.BOOLEAN) {
    if (trimmed === 'true' || trimmed === '1') {
      return { column: 'value_boolean', value: 1 };
    }
    if (trimmed === 'false' || trimmed === '0') {
      return { column: 'value_boolean', value: 0 };
    }
    throw new BadRequestException({
      code: 'INVALID_SPEC_FILTER',
      message: `Filter for BOOLEAN spec "${def.code}" must be true, false, 1, or 0`,
    });
  }

  if (def.dataType === SpecDataType.ENUM) {
    if (!def.enumOptions?.includes(trimmed)) {
      throw new BadRequestException({
        code: 'INVALID_SPEC_FILTER',
        message: `Filter for ENUM spec "${def.code}" must match a defined option`,
      });
    }
    return { column: 'value_text', value: trimmed };
  }

  if (!trimmed) {
    throw new BadRequestException({
      code: 'INVALID_SPEC_FILTER',
      message: `Filter for TEXT spec "${def.code}" cannot be empty`,
    });
  }
  return { column: 'value_text', value: trimmed };
}
