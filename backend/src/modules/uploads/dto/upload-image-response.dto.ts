import { ApiProperty } from '@nestjs/swagger';

/** Public URLs for the four generated WebP image variants. */
export class ImageVariantUrlsDto {
  @ApiProperty({ example: 'http://localhost:4000/media/product-a1b2c3d4e5f6/thumb.webp' })
  thumb!: string;

  @ApiProperty({ example: 'http://localhost:4000/media/product-a1b2c3d4e5f6/medium.webp' })
  medium!: string;

  @ApiProperty({ example: 'http://localhost:4000/media/product-a1b2c3d4e5f6/large.webp' })
  large!: string;

  @ApiProperty({ example: 'http://localhost:4000/media/product-a1b2c3d4e5f6/banner.webp' })
  banner!: string;
}

/** Response payload returned after processing and storing an uploaded image. */
export class UploadImageResponseDto {
  @ApiProperty({ example: 'product-a1b2c3d4e5f6' })
  storageKey!: string;

  @ApiProperty({ type: ImageVariantUrlsDto })
  urls!: ImageVariantUrlsDto;
}
