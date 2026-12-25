import { ApiPropertyOptional } from '@nestjs/swagger';
import { ProductStatus } from '@prisma/client';
import { IsEnum, IsIn, IsObject, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

/** Query parameters for public catalog listing (dynamic spec[code] filters parsed separately from raw query). */
export class ListProductsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Search by product name or SKU' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  q?: string;

  @ApiPropertyOptional({ example: '1' })
  @IsOptional()
  @IsString()
  @Matches(/^[1-9]\d*$/, { message: 'categoryId must be a positive integer string' })
  categoryId?: string;

  @ApiPropertyOptional({ example: 'vga' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  categorySlug?: string;

  @ApiPropertyOptional({ example: '1' })
  @IsOptional()
  @IsString()
  @Matches(/^[1-9]\d*$/, { message: 'brandId must be a positive integer string' })
  brandId?: string;

  @ApiPropertyOptional({ example: 'nvidia' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  brandSlug?: string;

  @ApiPropertyOptional({ example: '1000000' })
  @IsOptional()
  @IsString()
  @Matches(/^\d+$/, { message: 'minPrice must be a non-negative integer string' })
  minPrice?: string;

  @ApiPropertyOptional({ example: '20000000' })
  @IsOptional()
  @IsString()
  @Matches(/^\d+$/, { message: 'maxPrice must be a non-negative integer string' })
  maxPrice?: string;

  @ApiPropertyOptional({ enum: ['true', 'false'] })
  @IsOptional()
  @IsIn(['true', 'false'])
  inStock?: 'true' | 'false';

  @ApiPropertyOptional({ enum: ['price', 'createdAt', 'name'], default: 'createdAt' })
  @IsOptional()
  @IsIn(['price', 'createdAt', 'name'])
  sortBy?: 'price' | 'createdAt' | 'name';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';

  @ApiPropertyOptional({
    description: 'Dynamic typed spec filters using spec[code]=value (supports _gte/_lte for NUMBER)',
    type: 'object',
    additionalProperties: { type: 'string' },
  })
  @IsOptional()
  @IsObject()
  spec?: Record<string, string>;
}

/** Query parameters for admin product listing. */
export class ListAdminProductsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(150)
  q?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(/^[1-9]\d*$/, { message: 'categoryId must be a positive integer string' })
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(/^[1-9]\d*$/, { message: 'brandId must be a positive integer string' })
  brandId?: string;

  @ApiPropertyOptional({ enum: ProductStatus })
  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;
}
