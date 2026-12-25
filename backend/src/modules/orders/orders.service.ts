import { BadRequestException, Injectable } from '@nestjs/common';
import { buildPaginationMeta, PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { parseBigIntId } from '../../common/utils/parse-bigint-id.util';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { ListAdminOrdersQueryDto } from './dto/list-admin-orders-query.dto';
import { OrderResponseDto } from './dto/order-response.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrdersRepository } from './orders.repository';

const ORDER_CODE_PATTERN = /^[A-Za-z0-9-]+$/;
const MAX_ORDER_CODE_LENGTH = 50;
const MAX_IDEMPOTENCY_KEY_LENGTH = 100;

/** Business logic for customer checkout and order management (CP-11). */
@Injectable()
export class OrdersService {
  constructor(private readonly ordersRepository: OrdersRepository) {}

  /** Places an order idempotently from the caller's current cart. */
  async checkout(
    userIdRaw: string,
    idempotencyKeyRaw: string | undefined,
    dto: CreateOrderDto,
  ): Promise<OrderResponseDto> {
    const userId = parseBigIntId(userIdRaw, 'userId');
    const idempotencyKey = this.validateIdempotencyKey(idempotencyKeyRaw);
    const note = dto.note && dto.note.length > 0 ? dto.note : null;

    return this.ordersRepository.createOrderIdempotent({
      userId,
      idempotencyKey,
      shippingName: dto.shippingName,
      shippingPhone: dto.shippingPhone,
      shippingAddress: dto.shippingAddress,
      paymentMethod: dto.paymentMethod,
      note,
    });
  }

  /** Lists paginated orders belonging to the caller. */
  async listMyOrders(
    userIdRaw: string,
    query: PaginationQueryDto,
  ): Promise<PaginatedResult<OrderResponseDto[]>> {
    const userId = parseBigIntId(userIdRaw, 'userId');
    const skip = (query.page - 1) * query.pageSize;

    const { items, total } = await this.ordersRepository.listByOwner(userId, skip, query.pageSize);
    return {
      data: items,
      meta: buildPaginationMeta(query.page, query.pageSize, total),
    };
  }

  /** Returns details of a single order belonging to the caller. */
  async getMyOrder(userIdRaw: string, orderCodeRaw: string): Promise<OrderResponseDto> {
    const userId = parseBigIntId(userIdRaw, 'userId');
    const orderCode = this.validateOrderCode(orderCodeRaw);
    return this.ordersRepository.findByCodeAndOwner(userId, orderCode);
  }

  /** Cancels a PENDING order belonging to the caller and restores stock atomically. */
  async cancelMyOrder(
    userIdRaw: string,
    orderCodeRaw: string,
    dto?: CancelOrderDto,
  ): Promise<OrderResponseDto> {
    const userId = parseBigIntId(userIdRaw, 'userId');
    const orderCode = this.validateOrderCode(orderCodeRaw);
    const reason = dto?.reason && dto.reason.length > 0 ? dto.reason : null;
    return this.ordersRepository.cancelByCodeAndOwner(userId, orderCode, reason);
  }

  /** Simulates payment for a DEMO_ONLINE order belonging to the caller. */
  async demoPayMyOrder(userIdRaw: string, orderCodeRaw: string): Promise<OrderResponseDto> {
    const userId = parseBigIntId(userIdRaw, 'userId');
    const orderCode = this.validateOrderCode(orderCodeRaw);
    return this.ordersRepository.demoPayByCodeAndOwner(userId, orderCode);
  }

  /** Lists non-deleted orders for admin view with pagination and optional status filter. */
  async listAdminOrders(
    query: ListAdminOrdersQueryDto,
  ): Promise<PaginatedResult<OrderResponseDto[]>> {
    const skip = (query.page - 1) * query.pageSize;
    const { items, total } = await this.ordersRepository.listAdmin(skip, query.pageSize, query.status);
    return {
      data: items,
      meta: buildPaginationMeta(query.page, query.pageSize, total),
    };
  }

  /** Returns full details of a non-deleted order for admin view. */
  async getAdminOrder(orderCodeRaw: string): Promise<OrderResponseDto> {
    const orderCode = this.validateOrderCode(orderCodeRaw);
    return this.ordersRepository.findByCodeAdmin(orderCode);
  }

  /** Transitions an order status according to the MVP state machine (STAFF, ADMIN). */
  async transitionAdminOrderStatus(
    actorIdRaw: string,
    orderCodeRaw: string,
    dto: UpdateOrderStatusDto,
  ): Promise<OrderResponseDto> {
    const actorId = parseBigIntId(actorIdRaw, 'actorId');
    const orderCode = this.validateOrderCode(orderCodeRaw);
    const note = dto.note && dto.note.length > 0 ? dto.note : null;
    return this.ordersRepository.transitionOrderStatusByCode(actorId, orderCode, dto.status, note);
  }

  private validateIdempotencyKey(raw: string | undefined): string {
    if (typeof raw !== 'string') {
      throw new BadRequestException({
        code: 'INVALID_IDEMPOTENCY_KEY',
        message: 'Idempotency-Key header is required and must be 1 to 100 characters',
      });
    }
    const trimmed = raw.trim();
    if (trimmed.length < 1 || trimmed.length > MAX_IDEMPOTENCY_KEY_LENGTH) {
      throw new BadRequestException({
        code: 'INVALID_IDEMPOTENCY_KEY',
        message: 'Idempotency-Key header is required and must be 1 to 100 characters',
      });
    }
    return trimmed;
  }

  private validateOrderCode(raw: string): string {
    if (typeof raw !== 'string') {
      throw new BadRequestException({
        code: 'INVALID_ORDER_CODE',
        message: 'Invalid order code format',
      });
    }
    const trimmed = raw.trim();
    if (
      trimmed.length < 1 ||
      trimmed.length > MAX_ORDER_CODE_LENGTH ||
      !ORDER_CODE_PATTERN.test(trimmed)
    ) {
      throw new BadRequestException({
        code: 'INVALID_ORDER_CODE',
        message: 'Invalid order code format',
      });
    }
    return trimmed;
  }
}
