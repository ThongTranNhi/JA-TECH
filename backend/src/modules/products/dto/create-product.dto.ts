import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProductStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { ProductImageInputDto } from './product-image-input.dto';
import { ProductSpecInputDto } from './product-spec-input.dto';

/** Request payload for creating a product with optional images, specs, and initial stock. */
export class CreateProductDto {
  @ApiProperty({ example: 'JA-RTX4060-8G' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  sku!: string;

  @ApiProperty({ example: 'ja-vortex-g8' })
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'slug must be kebab-case' })
  @MaxLength(200)
  slug!: string;

  @ApiProperty({ example: '1' })
  @IsString()
  @Matches(/^[1-9]\d*$/, { message: 'categoryId must be a positive integer string' })
  categoryId!: string;

  @ApiProperty({ example: '1' })
  @IsString()
  @Matches(/^[1-9]\d*$/, { message: 'brandId must be a positive integer string' })
  brandId!: string;

  @ApiProperty({ example: 'Card đồ họa JA Vortex G8' })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  name!: string;

  @ApiPropertyOptional({ nullable: true, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  shortSpecs?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiProperty({ example: '6990000', description: 'Non-negative integer VND string' })
  @IsString()
  @Matches(/^\d+$/, { message: 'price must be a non-negative integer string' })
  price!: string;

  @ApiPropertyOptional({ nullable: true, example: '7990000' })
  @IsOptional()
  @IsString()
  @Matches(/^\d+$/, { message: 'originalPrice must be a non-negative integer string' })
  originalPrice?: string | null;

  @ApiPropertyOptional({ enum: ProductStatus, default: ProductStatus.DRAFT })
  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({ default: 0, minimum: 0, description: 'Initial inventory quantity' })
  @IsOptional()
  @IsInt()
  @Min(0)
  initialStock?: number;

  @ApiPropertyOptional({ type: [ProductImageInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductImageInputDto)
  images?: ProductImageInputDto[];

  @ApiPropertyOptional({ type: [ProductSpecInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductSpecInputDto)
  specs?: ProductSpecInputDto[];
}
