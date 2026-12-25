import { BadRequestException } from '@nestjs/common';

const POSITIVE_INT_PATTERN = /^\d+$/;

/** Maximum value supported by MySQL BIGINT UNSIGNED (2^64 - 1). */
export const MAX_UNSIGNED_BIGINT = 18446744073709551615n;

/** Maximum value representable as a signed 64-bit integer (2^63 - 1). */
export const MAX_SIGNED_BIGINT = 9223372036854775807n;

/**
 * Parses a decimal string identifier into a positive BigInt within MySQL BIGINT UNSIGNED bounds.
 * Rejects non-numeric, negative, zero, fractional, whitespace-padded, or out-of-range inputs with 400 INVALID_ID.
 */
export function parseBigIntId(raw: string, fieldName = 'id'): bigint {
  if (typeof raw !== 'string' || !POSITIVE_INT_PATTERN.test(raw)) {
    throw new BadRequestException({
      code: 'INVALID_ID',
      message: `Invalid ${fieldName} format`,
    });
  }
  const parsed = BigInt(raw);
  if (parsed <= 0n || parsed > MAX_UNSIGNED_BIGINT) {
    throw new BadRequestException({
      code: 'INVALID_ID',
      message: `Invalid ${fieldName} format`,
    });
  }
  return parsed;
}
