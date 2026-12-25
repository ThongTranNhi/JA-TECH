import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Availability status computed live from DB product visibility and inventory. */
export const CART_ITEM_STATUSES = ['AVAILABLE', 'INSUFFICIENT_STOCK', 'UNAVAILABLE'] as const;
export type CartItemStatus = (typeof CART_ITEM_STATUSES)[number];

/** Single cart line item with live DB pricing and availability. */
export class CartItemResponseDto {
  @ApiProperty({ example: '1' })
  productId!: string;

  @ApiProperty({ example: 2 })
  quantity!: number;

  @ApiProperty({ example: 10 })
  availableQuantity!: number;

  @ApiProperty({ enum: CART_ITEM_STATUSES, example: 'AVAILABLE' })
  status!: CartItemStatus;

  @ApiPropertyOptional({ example: '12500000', nullable: true, description: 'Current DB unit price in VND as string, or null when UNAVAILABLE' })
  unitPrice!: string | null;

  @ApiPropertyOptional({ example: '25000000', nullable: true, description: 'Exact line total (unitPrice * quantity) in VND as string, or null when UNAVAILABLE' })
  lineTotal!: string | null;
}

/** Cart snapshot returned by GET/POST/PATCH /api/v1/cart endpoints. */
export class CartResponseDto {
  @ApiProperty({ type: [CartItemResponseDto] })
  items!: CartItemResponseDto[];

  @ApiProperty({ example: '25000000', description: 'Exact subtotal in VND as string (excludes UNAVAILABLE lines)' })
  subtotal!: string;
}
