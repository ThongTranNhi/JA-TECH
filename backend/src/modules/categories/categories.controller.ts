import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { CategoriesService } from './categories.service';
import { CategoryResponseDto } from './dto/category-response.dto';

/** Public catalog endpoints for browsing visible categories. */
@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  /** Returns paginated visible categories (active and non-deleted with visible ancestors). */
  @Get()
  @ApiOperation({ summary: 'List visible categories (paginated)' })
  @ApiOkResponse({ description: 'Paginated visible category list' })
  list(@Query() query: PaginationQueryDto): Promise<PaginatedResult<CategoryResponseDto[]>> {
    return this.categoriesService.listPublic(query);
  }

  /** Returns a single visible category by slug. */
  @Get(':slug')
  @ApiOperation({ summary: 'Get visible category detail by slug' })
  @ApiOkResponse({ type: CategoryResponseDto, description: 'Category detail' })
  getBySlug(@Param('slug') slug: string): Promise<CategoryResponseDto> {
    return this.categoriesService.getPublicBySlug(slug);
  }
}
