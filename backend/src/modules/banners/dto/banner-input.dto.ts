import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BannerPosition } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

/** Query parameters for public GET /api/v1/banners. */
export class ListPublicBannersQueryDto {
  @ApiPropertyOptional({ enum: BannerPosition, description: 'Filter by banner position' })
  @IsOptional()
  @IsEnum(BannerPosition)
  position?: BannerPosition;
}

/** Query parameters for admin GET /api/v1/admin/banners. */
export class ListAdminBannersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: BannerPosition, description: 'Filter by banner position' })
  @IsOptional()
  @IsEnum(BannerPosition)
  position?: BannerPosition;
}

/** Request body for POST /api/v1/admin/banners. */
export class CreateBannerDto {
  @ApiProperty({ example: 'Winter GPU Promo', maxLength: 200 })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ maxLength: 300, nullable: true })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @MaxLength(300)
  subtitle?: string | null;

  @ApiProperty({ description: 'Uploaded image storageKey (must contain banner.webp)' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  storageKey!: string;

  @ApiPropertyOptional({
    description: 'Internal path starting with / or absolute http/https URL',
    maxLength: 500,
    nullable: true,
  })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  linkUrl?: string | null;

  @ApiPropertyOptional({ enum: BannerPosition, default: BannerPosition.HOME_HERO })
  @IsOptional()
  @IsEnum(BannerPosition)
  position?: BannerPosition;

  @ApiPropertyOptional({ default: 0, maximum: 2147483647 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  sortOrder?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'ISO 8601 timestamp with explicit timezone (inclusive)', nullable: true })
  @IsOptional()
  @IsString()
  startsAt?: string | null;

  @ApiPropertyOptional({ description: 'ISO 8601 timestamp with explicit timezone (exclusive)', nullable: true })
  @IsOptional()
  @IsString()
  endsAt?: string | null;
}

/** Request body for PATCH /api/v1/admin/banners/:id. */
export class UpdateBannerDto {
  @ApiPropertyOptional({ maxLength: 200 })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({ maxLength: 300, nullable: true })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @MaxLength(300)
  subtitle?: string | null;

  @ApiPropertyOptional({ description: 'Replacement uploaded image storageKey (must contain banner.webp)' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  storageKey?: string;

  @ApiPropertyOptional({ maxLength: 500, nullable: true })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  linkUrl?: string | null;

  @ApiPropertyOptional({ enum: BannerPosition })
  @IsOptional()
  @IsEnum(BannerPosition)
  position?: BannerPosition;

  @ApiPropertyOptional({ maximum: 2147483647 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  sortOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'ISO 8601 timestamp with explicit timezone (inclusive)', nullable: true })
  @IsOptional()
  @IsString()
  startsAt?: string | null;

  @ApiPropertyOptional({ description: 'ISO 8601 timestamp with explicit timezone (exclusive)', nullable: true })
  @IsOptional()
  @IsString()
  endsAt?: string | null;
}
