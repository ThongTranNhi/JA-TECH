import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Safe public/admin contract for a Category record (IDs serialized as decimal strings). */
export class CategoryResponseDto {
  @ApiProperty({ example: '1' })
  id!: string;

  @ApiPropertyOptional({ nullable: true, example: null })
  parentId!: string | null;

  @ApiProperty({ example: 'cpu' })
  slug!: string;

  @ApiProperty({ example: 'CPU' })
  name!: string;

  @ApiPropertyOptional({ nullable: true, example: 'Computer processors' })
  description!: string | null;

  @ApiPropertyOptional({ nullable: true, example: null })
  imageUrl!: string | null;

  @ApiProperty({ example: 1 })
  sortOrder!: number;

  @ApiProperty({ example: true })
  isActive!: boolean;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
