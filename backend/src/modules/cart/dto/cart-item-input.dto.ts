import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Matches, Max, Min } from 'class-validator';
import { MAX_UNSIGNED_INT } from '../../inventory/dto/adjust-inventory.dto';

/** Request body for POST /api/v1/cart/items. */
export class AddCartItemDto {
  @ApiProperty({ example: '1', description: 'Product ID (BIGINT UNSIGNED decimal string)' })
  @IsString()
  @Matches(/^[1-9]\d*$/, { message: 'productId must be a positive integer string' })
  productId!: string;

  @ApiProperty({
    example: 1,
    minimum: 1,
    maximum: MAX_UNSIGNED_INT,
    description: 'Quantity to add (positive INT UNSIGNED)',
  })
  @IsInt()
  @Min(1)
  @Max(MAX_UNSIGNED_INT)
  quantity!: number;
}

/** Request body for PATCH /api/v1/cart/items/:productId. */
export class UpdateCartItemDto {
  @ApiProperty({
    example: 2,
    minimum: 1,
    maximum: MAX_UNSIGNED_INT,
    description: 'Absolute quantity to set (positive INT UNSIGNED)',
  })
  @IsInt()
  @Min(1)
  @Max(MAX_UNSIGNED_INT)
  quantity!: number;
}
