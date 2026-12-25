import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { AuthenticatedUser } from '../auth/auth.constants';
import { CreateProductDto } from './dto/create-product.dto';
import { ListAdminProductsQueryDto } from './dto/list-products-query.dto';
import { ProductResponseDto } from './dto/product-response.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';

/** Admin product management endpoints accessible to STAFF and ADMIN. */
@ApiTags('admin-products')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleCode.STAFF, RoleCode.ADMIN)
@Controller('admin/products')
export class AdminProductsController {
  constructor(private readonly productsService: ProductsService) {}

  /** Lists paginated non-deleted products regardless of visibility status. */
  @Get()
  @ApiOperation({ summary: 'List non-deleted products (STAFF, ADMIN)' })
  @ApiOkResponse({ description: 'Paginated admin product list' })
  list(@Query() query: ListAdminProductsQueryDto): Promise<PaginatedResult<ProductResponseDto[]>> {
    return this.productsService.listAdmin(query);
  }

  /** Gets a single non-deleted product by ID. */
  @Get(':id')
  @ApiOperation({ summary: 'Get product detail by ID (STAFF, ADMIN)' })
  @ApiOkResponse({ type: ProductResponseDto, description: 'Product detail' })
  getById(@Param('id') id: string): Promise<ProductResponseDto> {
    return this.productsService.getAdminById(id);
  }

  /** Creates a product with verified images, typed specs, and initial stock in one transaction. */
  @Post()
  @ApiOperation({ summary: 'Create product (STAFF, ADMIN)' })
  @ApiCreatedResponse({ type: ProductResponseDto, description: 'Created product' })
  create(
    @Body() dto: CreateProductDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ProductResponseDto> {
    return this.productsService.create(dto, user.userId);
  }

  /** Updates a product (replaces images/specs atomically when supplied). */
  @Patch(':id')
  @ApiOperation({ summary: 'Update product (STAFF, ADMIN)' })
  @ApiOkResponse({ type: ProductResponseDto, description: 'Updated product' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ProductResponseDto> {
    return this.productsService.update(id, dto, user.userId);
  }

  /** Soft-deletes a product (returns 204 with empty body). */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete product (STAFF, ADMIN)' })
  @ApiNoContentResponse({ description: 'Product soft-deleted' })
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    await this.productsService.remove(id, user.userId);
  }
}
