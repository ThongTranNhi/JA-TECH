import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { BrandsService } from './brands.service';
import { BrandResponseDto } from './dto/brand-response.dto';

/** Public catalog endpoints for browsing visible brands. */
@ApiTags('brands')
@Controller('brands')
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  /** Returns paginated visible (active and non-deleted) brands. */
  @Get()
  @ApiOperation({ summary: 'List visible brands (paginated)' })
  @ApiOkResponse({ description: 'Paginated visible brand list' })
  list(@Query() query: PaginationQueryDto): Promise<PaginatedResult<BrandResponseDto[]>> {
    return this.brandsService.listPublic(query);
  }

  /** Returns a single visible brand by slug. */
  @Get(':slug')
  @ApiOperation({ summary: 'Get visible brand detail by slug' })
  @ApiOkResponse({ type: BrandResponseDto, description: 'Brand detail' })
  getBySlug(@Param('slug') slug: string): Promise<BrandResponseDto> {
    return this.brandsService.getPublicBySlug(slug);
  }
}
