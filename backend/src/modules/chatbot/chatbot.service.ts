import { BadRequestException, Injectable } from '@nestjs/common';
import { ProductResponseDto } from '../products/dto/product-response.dto';
import { ProductsService } from '../products/products.service';
import { parseChatbotMessage } from './chatbot-parser.util';
import { ChatbotProductCardDto, ChatbotQueryDto, ChatbotResponseDto } from './dto/chatbot-query.dto';

function toProductCard(product: ProductResponseDto): ChatbotProductCardDto {
  const primaryImg = product.images.find((img) => img.isPrimary) ?? product.images[0];
  return {
    name: product.name,
    slug: product.slug,
    price: product.price,
    stockQuantity: product.stockQuantity,
    availableQuantity: product.availableQuantity,
    inStock: product.inStock,
    thumbnailUrl: primaryImg?.urlThumb ?? null,
    productUrl: `/products/${product.slug}`,
  };
}

/** Grounded catalog chatbot backed exclusively by live ProductsService queries (CP-15). */
@Injectable()
export class ChatbotService {
  constructor(private readonly productsService: ProductsService) {}

  /** Parses user message and returns grounded product cards from MySQL without hallucinating. */
  async query(dto: ChatbotQueryDto): Promise<ChatbotResponseDto> {
    const parsed = parseChatbotMessage(dto.message);

    if (parsed.intent === 'BUILD_PC_UNSUPPORTED') {
      return {
        intent: 'BUILD_PC_UNSUPPORTED',
        message:
          'Hiện tại phiên bản MVP chưa hỗ trợ chức năng Build PC hoặc kiểm tra tương thích tự động. Bạn có thể chọn từng loại linh kiện riêng lẻ như CPU, VGA, Mainboard, RAM, SSD/HDD, PSU, Case hoặc Tản nhiệt để mình tìm giúp nhé!',
        noResult: false,
        products: [],
      };
    }

    if (parsed.intent === 'NEEDS_CLARIFICATION') {
      return {
        intent: 'NEEDS_CLARIFICATION',
        message:
          parsed.clarificationMessage ??
          'Bạn có thể nói rõ hơn loại linh kiện, mã sản phẩm hoặc mức giá muốn tìm không?',
        noResult: false,
        products: [],
      };
    }

    let result;
    try {
      result = await this.productsService.listPublic(
        {
          page: 1,
          pageSize: 5,
          categorySlug: parsed.categorySlug,
          q: parsed.q,
          minPrice: parsed.minPrice,
          maxPrice: parsed.maxPrice,
          inStock: parsed.inStock ? 'true' : undefined,
          sortBy: 'price',
          sortOrder: 'asc',
        },
        parsed.specFilters,
      );
    } catch (error) {
      if (error instanceof BadRequestException) {
        // Never silently drop an unsupported spec filter and return broader results.
        return {
          intent: 'NEEDS_CLARIFICATION',
          message:
            'Danh mục hiện tại chưa hỗ trợ lọc theo thông số kỹ thuật bạn vừa nêu. Bạn vui lòng thử lại với tiêu chí khác hoặc chỉ tìm theo tên/giá nhé.',
          noResult: false,
          products: [],
        };
      }
      throw error;
    }

    const cards = result.data.map(toProductCard);
    const summaryText =
      parsed.criteriaSummary.length > 0 ? parsed.criteriaSummary.join(', ') : dto.message.trim();

    if (cards.length === 0) {
      return {
        intent: 'PRODUCT_SEARCH',
        message: `Hiện chưa tìm thấy sản phẩm phù hợp với tiêu chí: ${summaryText}.`,
        noResult: true,
        products: [],
      };
    }

    return {
      intent: 'PRODUCT_SEARCH',
      message: `Tìm thấy ${cards.length} sản phẩm phù hợp (${summaryText}).`,
      noResult: false,
      products: cards,
    };
  }
}
