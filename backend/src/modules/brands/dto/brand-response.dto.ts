import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Safe public/admin contract for a Brand record (IDs serialized as decimal strings). */
export class BrandResponseDto {
  @ApiProperty({ example: '1' })
  id!: string;

  @ApiProperty({ example: 'amd' })
  slug!: string;

  @ApiProperty({ example: 'AMD' })
  name!: string;

  @ApiPropertyOptional({ nullable: true, example: null })
  logoUrl!: string | null;

  @ApiProperty({ example: true })
  isActive!: boolean;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
