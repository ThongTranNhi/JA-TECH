import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';

/** Request payload for partially updating a category. */
export class UpdateCategoryDto {
  @ApiPropertyOptional({ nullable: true, description: 'Parent category ID (null to move to root)' })
  @IsOptional()
  @IsString()
  @Matches(/^[1-9]\d*$/, { message: 'parentId must be a positive integer string' })
  parentId?: string | null;

  @ApiPropertyOptional({ example: 'gaming-cpu' })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'slug must be kebab-case' })
  @MaxLength(150)
  slug?: string;

  @ApiPropertyOptional({ example: 'Gaming CPU' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  name?: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiPropertyOptional({ nullable: true, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  imageUrl?: string | null;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
