import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { InventoryChangeReason } from '@prisma/client';

/** Inventory summary item returned by list and adjust endpoints. */
export class InventoryItemResponseDto {
  @ApiProperty({ example: '1' })
  productId!: string;

  @ApiProperty({ example: 'CPU-AMD-7800X3D' })
  sku!: string;

  @ApiProperty({ example: 'AMD Ryzen 7 7800X3D' })
  name!: string;

  @ApiProperty({ example: 10 })
  stockQuantity!: number;

  @ApiProperty({ example: 2 })
  reservedQuantity!: number;

  @ApiProperty({ example: 8 })
  availableQuantity!: number;

  @ApiProperty({ example: 5 })
  lowStockThreshold!: number;

  @ApiProperty({ example: '2026-12-23T03:00:00.000Z' })
  updatedAt!: Date;
}

/** Inventory movement log entry returned by GET /api/v1/admin/inventory/:productId/logs. */
export class InventoryLogResponseDto {
  @ApiProperty({ example: '1' })
  id!: string;

  @ApiProperty({ example: '1' })
  inventoryId!: string;

  @ApiProperty({ example: '1' })
  productId!: string;

  @ApiPropertyOptional({ example: '2', nullable: true })
  actorId!: string | null;

  @ApiProperty({ example: 10 })
  changeAmount!: number;

  @ApiProperty({ enum: InventoryChangeReason, example: InventoryChangeReason.RESTOCK })
  reason!: InventoryChangeReason;

  @ApiPropertyOptional({ example: 'ORD-20261223-0001', nullable: true })
  referenceCode!: string | null;

  @ApiPropertyOptional({ example: 'Initial restock', nullable: true })
  note!: string | null;

  @ApiProperty({ example: '2026-12-23T03:00:00.000Z' })
  createdAt!: Date;
}
