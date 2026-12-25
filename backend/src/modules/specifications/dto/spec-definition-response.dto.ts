import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SpecDataType } from '@prisma/client';

/** Safe public/admin contract for a SpecDefinition record (IDs serialized as decimal strings). */
export class SpecDefinitionResponseDto {
  @ApiProperty({ example: '1' })
  id!: string;

  @ApiProperty({ example: '1' })
  categoryId!: string;

  @ApiProperty({ example: 'vram_gb' })
  code!: string;

  @ApiProperty({ example: 'VRAM' })
  label!: string;

  @ApiProperty({ enum: SpecDataType, example: SpecDataType.NUMBER })
  dataType!: SpecDataType;

  @ApiPropertyOptional({ nullable: true, example: 'GB' })
  unit!: string | null;

  @ApiPropertyOptional({ type: [String], nullable: true, example: null })
  enumOptions!: string[] | null;

  @ApiProperty({ example: true })
  isFilterable!: boolean;

  @ApiProperty({ example: 1 })
  sortOrder!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
