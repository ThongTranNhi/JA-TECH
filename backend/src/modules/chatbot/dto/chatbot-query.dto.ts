import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export type ChatbotIntent = 'PRODUCT_SEARCH' | 'NEEDS_CLARIFICATION' | 'BUILD_PC_UNSUPPORTED';

/** Request body for POST /api/v1/chatbot/query. */
export class ChatbotQueryDto {
  @ApiProperty({
    description: 'Customer natural language query (Vietnamese or English)',
    example: 'VGA dưới 5 triệu',
    maxLength: 500,
  })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  message!: string;
}

/** Grounded product card returned by the chatbot from live MySQL catalog data. */
export class ChatbotProductCardDto {
  @ApiProperty({ example: 'MSI GeForce RTX 4060 Ventus 2X 8GB' })
  name!: string;

  @ApiProperty({ example: 'jtseed-vga-05' })
  slug!: string;

  @ApiProperty({ description: 'Price in VND as exact decimal string', example: '7990000' })
  price!: string;

  @ApiProperty({ example: 18 })
  stockQuantity!: number;

  @ApiProperty({ example: 16 })
  availableQuantity!: number;

  @ApiProperty({ example: true })
  inStock!: boolean;

  @ApiPropertyOptional({ nullable: true, example: 'http://localhost:4000/media/jtseed-vga-05/thumb.webp' })
  thumbnailUrl!: string | null;

  @ApiProperty({ example: '/products/jtseed-vga-05' })
  productUrl!: string;
}

/** Response payload for POST /api/v1/chatbot/query. */
export class ChatbotResponseDto {
  @ApiProperty({ enum: ['PRODUCT_SEARCH', 'NEEDS_CLARIFICATION', 'BUILD_PC_UNSUPPORTED'] })
  intent!: ChatbotIntent;

  @ApiProperty({ example: 'Tìm thấy 3 sản phẩm phù hợp với yêu cầu của bạn.' })
  message!: string;

  @ApiProperty({ example: false })
  noResult!: boolean;

  @ApiProperty({ type: [ChatbotProductCardDto] })
  products!: ChatbotProductCardDto[];
}
