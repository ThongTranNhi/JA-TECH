import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min, NotEquals, registerDecorator, ValidationArguments, ValidationOptions } from 'class-validator';

/** Signed 32-bit MySQL INT minimum value. */
export const MIN_SIGNED_INT = -2147483648;

/** Signed 32-bit MySQL INT maximum value. */
export const MAX_SIGNED_INT = 2147483647;

/** Unsigned 32-bit MySQL INT maximum value. */
export const MAX_UNSIGNED_INT = 4294967295;

/** Allowed manual adjustment reasons via HTTP. ORDER_* reasons are strictly internal. */
export const MANUAL_INVENTORY_REASONS = ['RESTOCK', 'ADJUSTMENT'] as const;
export type ManualInventoryReason = (typeof MANUAL_INVENTORY_REASONS)[number];

/** Maximum allowed Unicode code points for inventory log notes. */
export const MAX_INVENTORY_NOTE_CODE_POINTS = 255;

/** Maximum allowed Unicode code points for inventory log reference codes. */
export const MAX_REFERENCE_CODE_CODE_POINTS = 100;

/** Validates that a string contains at most `maxCodePoints` Unicode code points (matching MySQL VARCHAR length semantics). */
export function MaxUnicodeCodePoints(maxCodePoints: number, validationOptions?: ValidationOptions): PropertyDecorator {
  return (object: object, propertyName: string | symbol): void => {
    registerDecorator({
      name: 'maxUnicodeCodePoints',
      target: object.constructor,
      propertyName: String(propertyName),
      constraints: [maxCodePoints],
      options: validationOptions,
      validator: {
        validate(value: unknown, args: ValidationArguments): boolean {
          if (typeof value !== 'string') {
            return false;
          }
          const limit = args.constraints[0] as number;
          return Array.from(value).length <= limit;
        },
        defaultMessage(args: ValidationArguments): string {
          const limit = args.constraints[0] as number;
          return `${args.property} must not exceed ${limit} Unicode characters`;
        },
      },
    });
  };
}

/** Request payload for PATCH /api/v1/admin/inventory/:productId/adjust. */
export class AdjustInventoryDto {
  @ApiProperty({
    example: 10,
    minimum: MIN_SIGNED_INT,
    maximum: MAX_SIGNED_INT,
    description: 'Non-zero signed 32-bit integer delta. Positive adds stock, negative removes stock. RESTOCK requires a positive value.',
  })
  @IsInt()
  @Min(MIN_SIGNED_INT)
  @Max(MAX_SIGNED_INT)
  @NotEquals(0, { message: 'changeAmount must not be 0' })
  changeAmount!: number;

  @ApiProperty({
    enum: MANUAL_INVENTORY_REASONS,
    example: 'RESTOCK',
    description: 'Manual adjustment reason. ORDER_DEDUCT and ORDER_CANCEL_RESTORE are internal-only.',
  })
  @IsIn(MANUAL_INVENTORY_REASONS, {
    message: 'reason must be either RESTOCK or ADJUSTMENT',
  })
  reason!: ManualInventoryReason;

  @ApiPropertyOptional({
    example: 'Restock batch #2026-12',
    maxLength: MAX_INVENTORY_NOTE_CODE_POINTS,
    description: 'Optional note (max 255 Unicode code points).',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxUnicodeCodePoints(MAX_INVENTORY_NOTE_CODE_POINTS, {
    message: `note must not exceed ${MAX_INVENTORY_NOTE_CODE_POINTS} characters`,
  })
  note?: string;
}
