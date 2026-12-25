import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/auth.constants';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderResponseDto } from './dto/order-response.dto';
import { OrdersService } from './orders.service';

/** Authenticated customer checkout and order endpoints (CP-11). */
@ApiTags('orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  /** Creates an order idempotently from the caller's cart. */
  @Post()
  @UseGuards(ThrottlerGuard, JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Checkout from cart and create order (idempotent)' })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description: 'Unique key per user checkout attempt (1-100 chars after trim)',
  })
  @ApiCreatedResponse({ type: OrderResponseDto, description: 'Created or existing idempotent order' })
  checkout(
    @CurrentUser() user: AuthenticatedUser,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() dto: CreateOrderDto,
  ): Promise<OrderResponseDto> {
    return this.ordersService.checkout(user.userId, idempotencyKey, dto);
  }

  /** Lists the caller's orders with pagination and stable sorting. */
  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List current user orders' })
  @ApiOkResponse({ type: [OrderResponseDto], description: 'Paginated list of user orders' })
  listMyOrders(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PaginationQueryDto,
  ): Promise<PaginatedResult<OrderResponseDto[]>> {
    return this.ordersService.listMyOrders(user.userId, query);
  }

  /** Returns full details of an order belonging to the caller. */
  @Get(':orderCode')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get order details by orderCode' })
  @ApiParam({ name: 'orderCode', example: 'JT-20261223-A1B2C3D4' })
  @ApiOkResponse({ type: OrderResponseDto, description: 'Order details with items and status history' })
  getMyOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Param('orderCode') orderCode: string,
  ): Promise<OrderResponseDto> {
    return this.ordersService.getMyOrder(user.userId, orderCode);
  }

  /** Cancels a PENDING order belonging to the caller and restores stock atomically. */
  @Post(':orderCode/cancel')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a PENDING order and restore stock' })
  @ApiParam({ name: 'orderCode', example: 'JT-20261223-A1B2C3D4' })
  @ApiOkResponse({ type: OrderResponseDto, description: 'Cancelled order details' })
  cancelMyOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Param('orderCode') orderCode: string,
    @Body() dto?: CancelOrderDto,
  ): Promise<OrderResponseDto> {
    return this.ordersService.cancelMyOrder(user.userId, orderCode, dto);
  }

  /** Simulates payment for a DEMO_ONLINE order (no external gateway). */
  @Post(':orderCode/demo-pay')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Simulate payment for DEMO_ONLINE order (demo only)' })
  @ApiParam({ name: 'orderCode', example: 'JT-20261223-A1B2C3D4' })
  @ApiOkResponse({ type: OrderResponseDto, description: 'Order updated to DEMO_PAID' })
  demoPayMyOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Param('orderCode') orderCode: string,
  ): Promise<OrderResponseDto> {
    return this.ordersService.demoPayMyOrder(user.userId, orderCode);
  }
}
