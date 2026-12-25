import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { AuthenticatedUser } from '../auth/auth.constants';
import { AdjustInventoryDto } from './dto/adjust-inventory.dto';
import { InventoryItemResponseDto, InventoryLogResponseDto } from './dto/inventory-response.dto';
import { ListInventoryQueryDto } from './dto/list-inventory-query.dto';
import { InventoryService } from './inventory.service';

/** Admin inventory management endpoints accessible to STAFF and ADMIN. */
@ApiTags('admin-inventory')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleCode.STAFF, RoleCode.ADMIN)
@Controller('admin/inventory')
export class AdminInventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  /** Lists paginated inventory records for non-deleted products. */
  @Get()
  @ApiOperation({ summary: 'List inventory for non-deleted products (STAFF, ADMIN)' })
  @ApiOkResponse({ description: 'Paginated inventory list' })
  list(@Query() query: ListInventoryQueryDto): Promise<PaginatedResult<InventoryItemResponseDto[]>> {
    return this.inventoryService.list(query);
  }

  /** Lists paginated inventory movement logs for a product. */
  @Get(':productId/logs')
  @ApiOperation({ summary: 'List inventory logs for a product (STAFF, ADMIN)' })
  @ApiParam({ name: 'productId', description: 'Product ID (BIGINT UNSIGNED decimal string)', example: '1' })
  @ApiOkResponse({ description: 'Paginated inventory log history' })
  listLogs(
    @Param('productId') productId: string,
    @Query() query: PaginationQueryDto,
  ): Promise<PaginatedResult<InventoryLogResponseDto[]>> {
    return this.inventoryService.listLogs(productId, query);
  }

  /** Manually adjusts stock quantity for a product and records an inventory log. */
  @Patch(':productId/adjust')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Adjust product stock quantity (STAFF, ADMIN)' })
  @ApiParam({ name: 'productId', description: 'Product ID (BIGINT UNSIGNED decimal string)', example: '1' })
  @ApiOkResponse({ type: InventoryItemResponseDto, description: 'Updated inventory summary' })
  adjust(
    @Param('productId') productId: string,
    @Body() dto: AdjustInventoryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<InventoryItemResponseDto> {
    return this.inventoryService.adjust(productId, dto, user.userId);
  }
}
