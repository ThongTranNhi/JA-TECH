import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';

/** Request payload for creating a category. */
export class CreateCategoryDto {
  @ApiPropertyOptional({ nullable: true, example: null, description: 'Optional parent category ID (decimal string)' })
  @IsOptional()
  @IsString()
  @Matches(/^[1-9]\d*$/, { message: 'parentId must be a positive integer string' })
  parentId?: string | null;

  @ApiProperty({ example: 'gaming-cpu' })
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'slug must be kebab-case' })
  @MaxLength(150)
  slug!: string;

  @ApiProperty({ example: 'Gaming CPU' })
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  name!: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiPropertyOptional({ nullable: true, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  imageUrl?: string | null;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
