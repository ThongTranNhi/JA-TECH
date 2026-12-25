import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { ListProductsQueryDto } from './dto/list-products-query.dto';
import { ProductResponseDto } from './dto/product-response.dto';
import { ProductsService } from './products.service';

/** Public catalog endpoints for browsing and filtering visible products. */
@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  /** Returns paginated visible products matching search, price, stock, and typed spec filters. */
  @Get()
  @ApiOperation({ summary: 'List visible products with search, price, stock, and spec[code] filters' })
  @ApiOkResponse({ description: 'Paginated visible products' })
  list(@Query() query: ListProductsQueryDto): Promise<PaginatedResult<ProductResponseDto[]>> {
    return this.productsService.listPublic(query, query.spec ?? {});
  }

  /** Returns a single visible product by slug. */
  @Get(':slug')
  @ApiOperation({ summary: 'Get visible product detail by slug' })
  @ApiOkResponse({ type: ProductResponseDto, description: 'Product detail' })
  getBySlug(@Param('slug') slug: string): Promise<ProductResponseDto> {
    return this.productsService.getPublicBySlug(slug);
  }
}
