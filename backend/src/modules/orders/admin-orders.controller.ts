import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { AuthenticatedUser } from '../auth/auth.constants';
import { ListAdminOrdersQueryDto } from './dto/list-admin-orders-query.dto';
import { OrderResponseDto } from './dto/order-response.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrdersService } from './orders.service';

/** Admin order management endpoints accessible to STAFF and ADMIN (CP-12). */
@ApiTags('admin-orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleCode.STAFF, RoleCode.ADMIN)
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  /** Lists non-deleted orders with pagination and optional status filter. */
  @Get()
  @ApiOperation({ summary: 'List all orders with optional status filter (STAFF, ADMIN)' })
  @ApiOkResponse({ type: [OrderResponseDto], description: 'Paginated list of orders' })
  listOrders(
    @Query() query: ListAdminOrdersQueryDto,
  ): Promise<PaginatedResult<OrderResponseDto[]>> {
    return this.ordersService.listAdminOrders(query);
  }

  /** Returns full details of a non-deleted order by orderCode. */
  @Get(':orderCode')
  @ApiOperation({ summary: 'Get order details by orderCode (STAFF, ADMIN)' })
  @ApiParam({ name: 'orderCode', example: 'JT-20261223-A1B2C3D4' })
  @ApiOkResponse({ type: OrderResponseDto, description: 'Order details with items and status history' })
  getOrder(@Param('orderCode') orderCode: string): Promise<OrderResponseDto> {
    return this.ordersService.getAdminOrder(orderCode);
  }

  /** Transitions an order status according to the MVP state machine. */
  @Patch(':orderCode/status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Transition order status (STAFF, ADMIN)' })
  @ApiParam({ name: 'orderCode', example: 'JT-20261223-A1B2C3D4' })
  @ApiOkResponse({ type: OrderResponseDto, description: 'Updated order details' })
  updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('orderCode') orderCode: string,
    @Body() dto: UpdateOrderStatusDto,
  ): Promise<OrderResponseDto> {
    return this.ordersService.transitionAdminOrderStatus(user.userId, orderCode, dto);
  }
}
