import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BannerPosition } from '@prisma/client';

/** Banner payload returned by public and admin banner endpoints. */
export class BannerResponseDto {
  @ApiProperty({ example: '1' })
  id!: string;

  @ApiProperty({ example: 'Summer Gaming Sale' })
  title!: string;

  @ApiPropertyOptional({ nullable: true, example: 'Up to 20% off RTX series' })
  subtitle!: string | null;

  @ApiProperty({ example: 'http://localhost:4000/media/abc/banner.webp' })
  imageUrl!: string;

  @ApiPropertyOptional({ nullable: true, example: '/products?categorySlug=vga' })
  linkUrl!: string | null;

  @ApiProperty({ enum: BannerPosition, example: BannerPosition.HOME_HERO })
  position!: BannerPosition;

  @ApiProperty({ example: 0 })
  sortOrder!: number;

  @ApiProperty({ example: true })
  isActive!: boolean;

  @ApiPropertyOptional({ nullable: true, example: '2026-12-24T00:00:00.000Z' })
  startsAt!: string | null;

  @ApiPropertyOptional({ nullable: true, example: '2027-01-01T00:00:00.000Z' })
  endsAt!: string | null;

  @ApiProperty({ example: '2026-12-24T01:50:00.000Z' })
  createdAt!: string;

  @ApiProperty({ example: '2026-12-24T01:50:00.000Z' })
  updatedAt!: string;
}
