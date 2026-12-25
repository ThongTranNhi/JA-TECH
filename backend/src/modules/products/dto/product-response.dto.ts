import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProductStatus, SpecDataType } from '@prisma/client';

/** Image projection returned inside ProductResponseDto. */
export class ProductImageResponseDto {
  @ApiProperty({ example: '1' })
  id!: string;

  @ApiProperty({ example: 'gpu-front-a1b2c3d4e5f60708' })
  storageKey!: string;

  @ApiProperty()
  urlThumb!: string;

  @ApiProperty()
  urlMedium!: string;

  @ApiProperty()
  urlLarge!: string;

  @ApiPropertyOptional({ nullable: true })
  altText!: string | null;

  @ApiProperty()
  isPrimary!: boolean;

  @ApiProperty()
  sortOrder!: number;
}

/** Typed spec value projection returned inside ProductResponseDto. */
export class ProductSpecResponseDto {
  @ApiProperty({ example: '1' })
  specDefinitionId!: string;

  @ApiProperty({ example: 'vram_gb' })
  code!: string;

  @ApiProperty({ example: 'VRAM' })
  label!: string;

  @ApiProperty({ enum: SpecDataType })
  dataType!: SpecDataType;

  @ApiPropertyOptional({ nullable: true })
  unit!: string | null;

  @ApiProperty({ description: 'Typed specification value' })
  value!: string | number | boolean | null;
}

/** Safe public/admin Product response contract (BigInt IDs and VND prices as strings). */
export class ProductResponseDto {
  @ApiProperty({ example: '1' })
  id!: string;

  @ApiProperty({ example: 'JA-RTX4060-8G' })
  sku!: string;

  @ApiProperty({ example: 'ja-vortex-g8' })
  slug!: string;

  @ApiProperty({ example: '1' })
  categoryId!: string;

  @ApiProperty({ example: '1' })
  brandId!: string;

  @ApiProperty({ example: 'Card đồ họa JA Vortex G8' })
  name!: string;

  @ApiPropertyOptional({ nullable: true })
  shortSpecs!: string | null;

  @ApiPropertyOptional({ nullable: true })
  description!: string | null;

  @ApiProperty({ example: '6990000' })
  price!: string;

  @ApiPropertyOptional({ nullable: true, example: '7990000' })
  originalPrice!: string | null;

  @ApiProperty({ enum: ProductStatus })
  status!: ProductStatus;

  @ApiProperty()
  isFeatured!: boolean;

  @ApiProperty({ example: 10 })
  stockQuantity!: number;

  @ApiProperty({ example: 2 })
  reservedQuantity!: number;

  @ApiProperty({ example: 8 })
  availableQuantity!: number;

  @ApiProperty({ example: true })
  inStock!: boolean;

  @ApiProperty({ type: [ProductImageResponseDto] })
  images!: ProductImageResponseDto[];

  @ApiProperty({ type: [ProductSpecResponseDto] })
  specs!: ProductSpecResponseDto[];

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
