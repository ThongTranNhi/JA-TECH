import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SpecDataType } from '@prisma/client';
import { IsArray, IsBoolean, IsEnum, IsInt, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';

/** Request payload for creating a typed specification definition under a category. */
export class CreateSpecDefinitionDto {
  @ApiProperty({ example: '1', description: 'Category ID (positive integer string)' })
  @IsString()
  @Matches(/^[1-9]\d*$/, { message: 'categoryId must be a positive integer string' })
  categoryId!: string;

  @ApiProperty({ example: 'vram_gb', description: 'Unique snake_case code within the category' })
  @IsString()
  @Matches(/^[a-z][a-z0-9_]*$/, { message: 'code must be lower snake_case starting with a letter' })
  @MaxLength(100)
  code!: string;

  @ApiProperty({ example: 'VRAM' })
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  label!: string;

  @ApiProperty({ enum: SpecDataType, example: SpecDataType.NUMBER })
  @IsEnum(SpecDataType)
  dataType!: SpecDataType;

  @ApiPropertyOptional({ nullable: true, maxLength: 50, example: 'GB', description: 'Only allowed for NUMBER' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  unit?: string | null;

  @ApiPropertyOptional({ type: [String], nullable: true, description: 'Required non-empty unique strings for ENUM only' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  enumOptions?: string[] | null;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isFilterable?: boolean;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
