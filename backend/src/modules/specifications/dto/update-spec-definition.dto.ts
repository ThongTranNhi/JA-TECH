import { ApiPropertyOptional } from '@nestjs/swagger';
import { SpecDataType } from '@prisma/client';
import { IsArray, IsBoolean, IsEnum, IsInt, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';

/** Request payload for partially updating a specification definition (merged state is validated). */
export class UpdateSpecDefinitionDto {
  @ApiPropertyOptional({ example: '1' })
  @IsOptional()
  @IsString()
  @Matches(/^[1-9]\d*$/, { message: 'categoryId must be a positive integer string' })
  categoryId?: string;

  @ApiPropertyOptional({ example: 'vram_gb' })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z][a-z0-9_]*$/, { message: 'code must be lower snake_case starting with a letter' })
  @MaxLength(100)
  code?: string;

  @ApiPropertyOptional({ example: 'VRAM Capacity' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  label?: string;

  @ApiPropertyOptional({ enum: SpecDataType })
  @IsOptional()
  @IsEnum(SpecDataType)
  dataType?: SpecDataType;

  @ApiPropertyOptional({ nullable: true, maxLength: 50, description: 'Only allowed for NUMBER' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  unit?: string | null;

  @ApiPropertyOptional({ type: [String], nullable: true, description: 'Required non-empty unique strings for ENUM only' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  enumOptions?: string[] | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFilterable?: boolean;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
