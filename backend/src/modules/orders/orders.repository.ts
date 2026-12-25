import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { OrderStatus, PaymentMethod, PaymentStatus, Prisma } from '@prisma/client';
import { randomBytes } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { InventoryService } from '../inventory/inventory.service';
import { PaymentsService } from '../payments/payments.service';
import {
  OrderItemResponseDto,
  OrderResponseDto,
  OrderStatusHistoryResponseDto,
} from './dto/order-response.dto';

/** Allowed admin order state transitions (CP-12 MVP state machine). */
const ALLOWED_ADMIN_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
  [OrderStatus.CONFIRMED]: [OrderStatus.SHIPPING, OrderStatus.CANCELLED],
  [OrderStatus.SHIPPING]: [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
};

/** Maximum value supported by MySQL DECIMAL(15,0). */
export const MAX_DECIMAL_15_0 = 999_999_999_999_999n;

/** CTE returning all visible category IDs (matches CP-08 / CP-10 visibility rules). */
const VISIBLE_CATEGORIES_CTE = Prisma.sql`
  WITH RECURSIVE visible_categories AS (
    SELECT id FROM categories WHERE parent_id IS NULL AND is_active = 1 AND deleted_at IS NULL
    UNION ALL
    SELECT c.id FROM categories c
    INNER JOIN visible_categories vc ON c.parent_id = vc.id
    WHERE c.is_active = 1 AND c.deleted_at IS NULL
  )
`;

export interface CreateOrderParams {
  userId: bigint;
  idempotencyKey: string;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  paymentMethod: PaymentMethod;
  note: string | null;
}

interface RawOrderRow {
  id: string;
  order_code: string;
  user_id: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  subtotal: string;
  shipping_fee: string;
  total_amount: string;
  shipping_name: string;
  shipping_phone: string;
  shipping_address: string;
  note: string | null;
  cancelled_reason: string | null;
  created_at: Date;
  updated_at: Date;
}

interface RawOrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  product_name_snapshot: string;
  product_sku_snapshot: string;
  product_image_snapshot: string | null;
  unit_price_snapshot: string;
  quantity: number | bigint | string;
  line_total: string;
}

interface RawOrderStatusHistoryRow {
  id: string;
  order_id: string;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  changed_by: string | null;
  note: string | null;
  created_at: Date;
}

interface RawCartItemRow {
  product_id: string;
  quantity: number | bigint | string;
}

interface RawLockedProductRow {
  id: string;
  sku: string;
  name: string;
  price: string;
}

interface RawLockedInventoryRow {
  stock_quantity: number | bigint | string;
  reserved_quantity: number | bigint | string;
}

function generateOrderCode(): string {
  const now = new Date();
  const datePart = [
    now.getUTCFullYear().toString(),
    String(now.getUTCMonth() + 1).padStart(2, '0'),
    String(now.getUTCDate()).padStart(2, '0'),
  ].join('');
  const randPart = randomBytes(4).toString('hex').toUpperCase();
  return `JT-${datePart}-${randPart}`;
}

function isUniqueConstraintError(err: unknown): boolean {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    return err.code === 'P2002';
  }
  const anyErr = err as { code?: string; meta?: { code?: string | number }; message?: string };
  if (anyErr?.code === 'P2002' || anyErr?.meta?.code === '1062' || anyErr?.meta?.code === 1062) {
    return true;
  }
  return typeof anyErr?.message === 'string' && anyErr.message.includes('Duplicate entry');
}

function mapOrderItem(row: RawOrderItemRow): OrderItemResponseDto {
  return {
    id: row.id,
    productId: row.product_id,
    productNameSnapshot: row.product_name_snapshot,
    productSkuSnapshot: row.product_sku_snapshot,
    productImageSnapshot: row.product_image_snapshot,
    unitPriceSnapshot: row.unit_price_snapshot,
    quantity: Number(row.quantity),
    lineTotal: row.line_total,
  };
}

function mapHistory(row: RawOrderStatusHistoryRow): OrderStatusHistoryResponseDto {
  return {
    id: row.id,
    fromStatus: row.from_status,
    toStatus: row.to_status,
    changedBy: row.changed_by,
    note: row.note,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

function mapOrder(
  row: RawOrderRow,
  items?: OrderItemResponseDto[],
  statusHistory?: OrderStatusHistoryResponseDto[],
): OrderResponseDto {
  return {
    id: row.id,
    orderCode: row.order_code,
    userId: row.user_id,
    status: row.status,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    isDemoPayment: row.payment_method === PaymentMethod.DEMO_ONLINE,
    subtotal: row.subtotal,
    shippingFee: row.shipping_fee,
    totalAmount: row.total_amount,
    shippingName: row.shipping_name,
    shippingPhone: row.shipping_phone,
    shippingAddress: row.shipping_address,
    note: row.note,
    cancelledReason: row.cancelled_reason,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    ...(items !== undefined ? { items } : {}),
    ...(statusHistory !== undefined ? { statusHistory } : {}),
  };
}

/**
 * Data access layer for customer orders.
 * Uses CAST(... AS CHAR) / CAST(CAST(? AS CHAR) AS UNSIGNED) for BIGINT UNSIGNED safety,
 * exact BigInt VND math, and strict lock order: users -> products (ASC) -> inventory (ASC).
 */
@Injectable()
export class OrdersRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryService: InventoryService,
    private readonly paymentsService: PaymentsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  /** Creates an order idempotently from the caller's cart inside a single transaction. */
  async createOrderIdempotent(params: CreateOrderParams): Promise<OrderResponseDto> {
    const userIdStr = params.userId.toString();

    try {
      return await this.prisma.$transaction(async (tx) => {
        // 1. Lock user row to serialize checkout & cart mutations for this owner.
        await tx.$queryRaw<Array<{ id: string }>>`
          SELECT CAST(id AS CHAR) AS id
          FROM users
          WHERE id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
          FOR UPDATE
        `;

        // 2. Check idempotency key BEFORE reading the cart (even if cart is now empty).
        const existingOrder = await this.findOrderByUserAndKey(tx, userIdStr, params.idempotencyKey);
        if (existingOrder) {
          return this.loadOrderDetail(tx, existingOrder);
        }

        // 3. Read current cart items (plain SELECT, serialized by users row lock above).
        const cartRows = await tx.$queryRaw<RawCartItemRow[]>`
          SELECT CAST(ci.product_id AS CHAR) AS product_id, ci.quantity
          FROM carts c
          INNER JOIN cart_items ci ON ci.cart_id = c.id
          WHERE c.user_id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
        `;

        if (cartRows.length === 0) {
          throw new BadRequestException({
            code: 'CART_EMPTY',
            message: 'Cannot checkout with an empty cart',
          });
        }

        // 4. Sort items by BigInt product_id ascending to prevent deadlocks across concurrent checkouts.
        const sortedCart = [...cartRows].sort((a, b) => {
          const idA = BigInt(a.product_id);
          const idB = BigInt(b.product_id);
          return idA < idB ? -1 : idA > idB ? 1 : 0;
        });

        const snapshots: Array<{
          productId: string;
          name: string;
          sku: string;
          imageUrl: string | null;
          unitPrice: bigint;
          quantity: number;
          lineTotal: bigint;
        }> = [];

        let subtotal = 0n;

        // 5. Lock products -> inventory in deterministic ID order and validate visibility, stock, and totals.
        for (const line of sortedCart) {
          const qty = Number(line.quantity);
          if (!Number.isInteger(qty) || qty <= 0) {
            throw new BadRequestException({
              code: 'INVALID_QUANTITY',
              message: 'Cart item quantity must be a positive integer',
            });
          }

          const lockedProduct = await this.lockAndReadPublicProduct(tx, line.product_id);
          if (!lockedProduct) {
            throw new ConflictException({
              code: 'PRODUCT_UNAVAILABLE',
              message: `Product ${line.product_id} is no longer available for purchase`,
            });
          }

          const available = await this.lockAndReadAvailableStock(tx, line.product_id);
          if (qty > available) {
            throw new ConflictException({
              code: 'INSUFFICIENT_STOCK',
              message: `Insufficient stock for product ${lockedProduct.sku}`,
            });
          }

          const unitPrice = BigInt(lockedProduct.price);
          const lineTotal = unitPrice * BigInt(qty);
          if (lineTotal > MAX_DECIMAL_15_0) {
            throw new UnprocessableEntityException({
              code: 'AMOUNT_OVERFLOW',
              message: 'Order line total exceeds maximum supported VND amount',
            });
          }

          subtotal += lineTotal;
          if (subtotal > MAX_DECIMAL_15_0) {
            throw new UnprocessableEntityException({
              code: 'AMOUNT_OVERFLOW',
              message: 'Order subtotal exceeds maximum supported VND amount',
            });
          }

          const imageRows = await tx.$queryRaw<Array<{ url_thumb: string }>>`
            SELECT url_thumb
            FROM product_images
            WHERE product_id = CAST(CAST(${line.product_id} AS CHAR) AS UNSIGNED)
            ORDER BY is_primary DESC, sort_order ASC, id ASC
            LIMIT 1
          `;

          snapshots.push({
            productId: lockedProduct.id,
            name: lockedProduct.name,
            sku: lockedProduct.sku,
            imageUrl: imageRows[0]?.url_thumb ?? null,
            unitPrice,
            quantity: qty,
            lineTotal,
          });
        }

        const shippingFee = 0n;
        const totalAmount = subtotal + shippingFee;
        if (totalAmount > MAX_DECIMAL_15_0) {
          throw new UnprocessableEntityException({
            code: 'AMOUNT_OVERFLOW',
            message: 'Order total amount exceeds maximum supported VND amount',
          });
        }

        const orderCode = generateOrderCode();
        const paymentStatus = this.paymentsService.getInitialPaymentStatus(params.paymentMethod);

        // 6. Insert order header.
        await tx.$executeRaw`
          INSERT INTO orders (
            order_code,
            user_id,
            idempotency_key,
            status,
            payment_method,
            payment_status,
            subtotal,
            shipping_fee,
            total_amount,
            shipping_name,
            shipping_phone,
            shipping_address,
            note,
            created_at,
            updated_at
          ) VALUES (
            ${orderCode},
            CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED),
            ${params.idempotencyKey},
            'PENDING',
            ${params.paymentMethod},
            ${paymentStatus},
            ${subtotal.toString()},
            ${shippingFee.toString()},
            ${totalAmount.toString()},
            ${params.shippingName},
            ${params.shippingPhone},
            ${params.shippingAddress},
            ${params.note},
            CURRENT_TIMESTAMP(3),
            CURRENT_TIMESTAMP(3)
          )
        `;

        const insertedOrder = await this.findOrderByUserAndKey(tx, userIdStr, params.idempotencyKey);
        if (!insertedOrder) {
          throw new Error('Failed to load newly created order');
        }

        // 7. Insert order item snapshots.
        for (const snap of snapshots) {
          await tx.$executeRaw`
            INSERT INTO order_items (
              order_id,
              product_id,
              product_name_snapshot,
              product_sku_snapshot,
              product_image_snapshot,
              unit_price_snapshot,
              quantity,
              line_total,
              created_at,
              updated_at
            ) VALUES (
              CAST(CAST(${insertedOrder.id} AS CHAR) AS UNSIGNED),
              CAST(CAST(${snap.productId} AS CHAR) AS UNSIGNED),
              ${snap.name},
              ${snap.sku},
              ${snap.imageUrl},
              ${snap.unitPrice.toString()},
              ${snap.quantity},
              ${snap.lineTotal.toString()},
              CURRENT_TIMESTAMP(3),
              CURRENT_TIMESTAMP(3)
            )
          `;
        }

        // 8. Insert initial PENDING status history.
        await tx.$executeRaw`
          INSERT INTO order_status_history (
            order_id,
            from_status,
            to_status,
            changed_by,
            note,
            created_at,
            updated_at
          ) VALUES (
            CAST(CAST(${insertedOrder.id} AS CHAR) AS UNSIGNED),
            NULL,
            'PENDING',
            CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED),
            'Order placed',
            CURRENT_TIMESTAMP(3),
            CURRENT_TIMESTAMP(3)
          )
        `;

        // 9. Deduct stock atomically for each line (records ORDER_DEDUCT inventory logs).
        for (const snap of snapshots) {
          await this.inventoryService.deductStockAtomic(tx, {
            productId: snap.productId,
            quantity: snap.quantity,
            actorId: userIdStr,
            referenceCode: orderCode,
            note: 'Order checkout deduction',
          });
        }

        // 10. Clear caller's cart lines (keeps the carts row).
        await tx.$executeRaw`
          DELETE ci
          FROM cart_items ci
          INNER JOIN carts c ON c.id = ci.cart_id
          WHERE c.user_id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
        `;

        return this.loadOrderDetail(tx, insertedOrder);
      });
    } catch (err) {
      // Fallback: if a unique constraint race occurred on (user_id, idempotency_key), return the winning order.
      if (isUniqueConstraintError(err)) {
        const winningOrder = await this.findOrderByUserAndKey(
          this.prisma,
          userIdStr,
          params.idempotencyKey,
        );
        if (winningOrder) {
          return this.loadOrderDetail(this.prisma, winningOrder);
        }
      }
      throw err;
    }
  }

  /** Lists orders owned by the caller with stable ordering (created_at DESC, id DESC). */
  async listByOwner(
    userId: bigint,
    skip: number,
    take: number,
  ): Promise<{ items: OrderResponseDto[]; total: number }> {
    const userIdStr = userId.toString();

    const [rows, countRows] = await Promise.all([
      this.prisma.$queryRaw<RawOrderRow[]>`
        SELECT
          CAST(id AS CHAR) AS id,
          order_code,
          CAST(user_id AS CHAR) AS user_id,
          status,
          payment_method,
          payment_status,
          CAST(subtotal AS CHAR) AS subtotal,
          CAST(shipping_fee AS CHAR) AS shipping_fee,
          CAST(total_amount AS CHAR) AS total_amount,
          shipping_name,
          shipping_phone,
          shipping_address,
          note,
          cancelled_reason,
          created_at,
          updated_at
        FROM orders
        WHERE user_id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
          AND deleted_at IS NULL
        ORDER BY created_at DESC, id DESC
        LIMIT ${take} OFFSET ${skip}
      `,
      this.prisma.$queryRaw<Array<{ total: bigint | number | string }>>`
        SELECT COUNT(*) AS total
        FROM orders
        WHERE user_id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
          AND deleted_at IS NULL
      `,
    ]);

    return {
      items: rows.map((row) => mapOrder(row)),
      total: Number(countRows[0]?.total ?? 0),
    };
  }

  /** Returns full detail of an order owned by the caller, or throws 404. */
  async findByCodeAndOwner(userId: bigint, orderCode: string): Promise<OrderResponseDto> {
    const userIdStr = userId.toString();
    const order = await this.findOrderByCodeAndOwner(this.prisma, userIdStr, orderCode, false);
    if (!order) {
      throw new NotFoundException({
        code: 'ORDER_NOT_FOUND',
        message: 'Order not found',
      });
    }
    return this.loadOrderDetail(this.prisma, order);
  }

  /**
   * Cancels a PENDING order owned by the caller inside a single transaction.
   * Restores stock atomically for every line item exactly once, voids payment status, and records history.
   */
  async cancelByCodeAndOwner(
    userId: bigint,
    orderCode: string,
    reason: string | null,
  ): Promise<OrderResponseDto> {
    const userIdStr = userId.toString();

    return this.prisma.$transaction(async (tx) => {
      const order = await this.findOrderByCodeAndOwner(tx, userIdStr, orderCode, true);
      if (!order) {
        throw new NotFoundException({
          code: 'ORDER_NOT_FOUND',
          message: 'Order not found',
        });
      }

      if (order.status !== OrderStatus.PENDING) {
        throw new ConflictException({
          code: 'ORDER_CANNOT_BE_CANCELLED',
          message: 'Only PENDING orders can be cancelled',
        });
      }

      const nextPaymentStatus = this.paymentsService.getCancelPaymentStatus(order.payment_status);

      await tx.$executeRaw`
        UPDATE orders
        SET status = 'CANCELLED',
            payment_status = ${nextPaymentStatus},
            cancelled_reason = ${reason},
            updated_at = CURRENT_TIMESTAMP(3)
        WHERE id = CAST(CAST(${order.id} AS CHAR) AS UNSIGNED)
      `;

      await tx.$executeRaw`
        INSERT INTO order_status_history (
          order_id,
          from_status,
          to_status,
          changed_by,
          note,
          created_at,
          updated_at
        ) VALUES (
          CAST(CAST(${order.id} AS CHAR) AS UNSIGNED),
          'PENDING',
          'CANCELLED',
          CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED),
          ${reason ?? 'Cancelled by customer'},
          CURRENT_TIMESTAMP(3),
          CURRENT_TIMESTAMP(3)
        )
      `;

      await this.restoreOrderStockItems(tx, order, userIdStr);

      const updated = await this.findOrderByCodeAndOwner(tx, userIdStr, orderCode, false);
      return this.loadOrderDetail(tx, updated!);
    });
  }

  /**
   * Simulates payment for an UNPAID DEMO_ONLINE order owned by the caller.
   * Locks the order row to stay consistent with concurrent cancel or duplicate demo-pay requests.
   */
  async demoPayByCodeAndOwner(userId: bigint, orderCode: string): Promise<OrderResponseDto> {
    const userIdStr = userId.toString();

    return this.prisma.$transaction(async (tx) => {
      const order = await this.findOrderByCodeAndOwner(tx, userIdStr, orderCode, true);
      if (!order) {
        throw new NotFoundException({
          code: 'ORDER_NOT_FOUND',
          message: 'Order not found',
        });
      }

      this.paymentsService.assertCanDemoPay({
        paymentMethod: order.payment_method,
        paymentStatus: order.payment_status,
        status: order.status,
      });

      await tx.$executeRaw`
        UPDATE orders
        SET payment_status = 'DEMO_PAID',
            updated_at = CURRENT_TIMESTAMP(3)
        WHERE id = CAST(CAST(${order.id} AS CHAR) AS UNSIGNED)
      `;

      const updated = await this.findOrderByCodeAndOwner(tx, userIdStr, orderCode, false);
      return this.loadOrderDetail(tx, updated!);
    });
  }

  /** Lists non-deleted orders for admin view with optional status filter and stable ordering. */
  async listAdmin(
    skip: number,
    take: number,
    status?: OrderStatus,
  ): Promise<{ items: OrderResponseDto[]; total: number }> {
    const statusFilter = status ? Prisma.sql`AND status = ${status}` : Prisma.empty;

    const [rows, countRows] = await Promise.all([
      this.prisma.$queryRaw<RawOrderRow[]>`
        SELECT
          CAST(id AS CHAR) AS id,
          order_code,
          CAST(user_id AS CHAR) AS user_id,
          status,
          payment_method,
          payment_status,
          CAST(subtotal AS CHAR) AS subtotal,
          CAST(shipping_fee AS CHAR) AS shipping_fee,
          CAST(total_amount AS CHAR) AS total_amount,
          shipping_name,
          shipping_phone,
          shipping_address,
          note,
          cancelled_reason,
          created_at,
          updated_at
        FROM orders
        WHERE deleted_at IS NULL
          ${statusFilter}
        ORDER BY created_at DESC, id DESC
        LIMIT ${take} OFFSET ${skip}
      `,
      this.prisma.$queryRaw<Array<{ total: bigint | number | string }>>`
        SELECT COUNT(*) AS total
        FROM orders
        WHERE deleted_at IS NULL
          ${statusFilter}
      `,
    ]);

    return {
      items: rows.map((row) => mapOrder(row)),
      total: Number(countRows[0]?.total ?? 0),
    };
  }

  /** Returns full detail of any non-deleted order for admin view, or throws 404. */
  async findByCodeAdmin(orderCode: string): Promise<OrderResponseDto> {
    const order = await this.findOrderByCode(this.prisma, orderCode, false);
    if (!order) {
      throw new NotFoundException({
        code: 'ORDER_NOT_FOUND',
        message: 'Order not found',
      });
    }
    return this.loadOrderDetail(this.prisma, order);
  }

  /**
   * Transitions an order through the MVP state machine inside a single transaction.
   * Uses the same FOR UPDATE row lock on orders as customer cancel and demo-pay.
   */
  async transitionOrderStatusByCode(
    actorId: bigint,
    orderCode: string,
    nextStatus: OrderStatus,
    note: string | null,
  ): Promise<OrderResponseDto> {
    const actorIdStr = actorId.toString();

    return this.prisma.$transaction(async (tx) => {
      const order = await this.findOrderByCode(tx, orderCode, true);
      if (!order) {
        throw new NotFoundException({
          code: 'ORDER_NOT_FOUND',
          message: 'Order not found',
        });
      }

      const allowed = ALLOWED_ADMIN_TRANSITIONS[order.status];
      if (!allowed.includes(nextStatus)) {
        throw new UnprocessableEntityException({
          code: 'INVALID_STATUS_TRANSITION',
          message: `Cannot transition order from ${order.status} to ${nextStatus}`,
        });
      }

      const nextPaymentStatus = this.paymentsService.getPaymentStatusForOrderTransition(
        order.payment_method,
        order.payment_status,
        nextStatus,
      );

      if (nextStatus === OrderStatus.CANCELLED) {
        await tx.$executeRaw`
          UPDATE orders
          SET status = ${nextStatus},
              payment_status = ${nextPaymentStatus},
              cancelled_reason = ${note},
              updated_at = CURRENT_TIMESTAMP(3)
          WHERE id = CAST(CAST(${order.id} AS CHAR) AS UNSIGNED)
        `;
      } else {
        await tx.$executeRaw`
          UPDATE orders
          SET status = ${nextStatus},
              payment_status = ${nextPaymentStatus},
              updated_at = CURRENT_TIMESTAMP(3)
          WHERE id = CAST(CAST(${order.id} AS CHAR) AS UNSIGNED)
        `;
      }

      await tx.$executeRaw`
        INSERT INTO order_status_history (
          order_id,
          from_status,
          to_status,
          changed_by,
          note,
          created_at,
          updated_at
        ) VALUES (
          CAST(CAST(${order.id} AS CHAR) AS UNSIGNED),
          ${order.status},
          ${nextStatus},
          CAST(CAST(${actorIdStr} AS CHAR) AS UNSIGNED),
          ${note},
          UTC_TIMESTAMP(3),
          UTC_TIMESTAMP(3)
        )
      `;

      if (nextStatus === OrderStatus.CANCELLED) {
        await this.restoreOrderStockItems(tx, order, actorIdStr);
      }

      await this.auditLogsService.log(tx, {
        actorId,
        action: 'ORDER_STATUS_CHANGED',
        entityType: 'ORDER',
        entityId: order.order_code,
        beforeData: {
          status: order.status,
          paymentStatus: order.payment_status,
          cancelledReason: order.cancelled_reason,
        },
        afterData: {
          status: nextStatus,
          paymentStatus: nextPaymentStatus,
          cancelledReason: nextStatus === OrderStatus.CANCELLED ? note : order.cancelled_reason,
        },
      });

      const updated = await this.findOrderByCode(tx, orderCode, false);
      return this.loadOrderDetail(tx, updated!);
    });
  }

  private async restoreOrderStockItems(
    tx: Prisma.TransactionClient,
    order: RawOrderRow,
    actorIdStr: string,
  ): Promise<void> {
    const items = await tx.$queryRaw<RawOrderItemRow[]>`
      SELECT
        CAST(id AS CHAR) AS id,
        CAST(order_id AS CHAR) AS order_id,
        CAST(product_id AS CHAR) AS product_id,
        product_name_snapshot,
        product_sku_snapshot,
        product_image_snapshot,
        CAST(unit_price_snapshot AS CHAR) AS unit_price_snapshot,
        quantity,
        CAST(line_total AS CHAR) AS line_total
      FROM order_items
      WHERE order_id = CAST(CAST(${order.id} AS CHAR) AS UNSIGNED)
      ORDER BY product_id ASC
    `;

    for (const item of items) {
      await this.inventoryService.restoreStockAtomic(tx, {
        productId: item.product_id,
        quantity: Number(item.quantity),
        actorId: actorIdStr,
        referenceCode: order.order_code,
        note: 'Order cancellation restore',
      });
    }
  }

  private async findOrderByCode(
    db: Prisma.TransactionClient | PrismaService,
    orderCode: string,
    forUpdate: boolean,
  ): Promise<RawOrderRow | null> {
    const lockClause = forUpdate ? Prisma.sql`FOR UPDATE` : Prisma.empty;
    const rows = await db.$queryRaw<RawOrderRow[]>`
      SELECT
        CAST(id AS CHAR) AS id,
        order_code,
        CAST(user_id AS CHAR) AS user_id,
        status,
        payment_method,
        payment_status,
        CAST(subtotal AS CHAR) AS subtotal,
        CAST(shipping_fee AS CHAR) AS shipping_fee,
        CAST(total_amount AS CHAR) AS total_amount,
        shipping_name,
        shipping_phone,
        shipping_address,
        note,
        cancelled_reason,
        created_at,
        updated_at
      FROM orders
      WHERE order_code = ${orderCode}
        AND deleted_at IS NULL
      LIMIT 1
      ${lockClause}
    `;
    return rows[0] ?? null;
  }

  private async findOrderByUserAndKey(
    db: Prisma.TransactionClient | PrismaService,
    userIdStr: string,
    idempotencyKey: string,
  ): Promise<RawOrderRow | null> {
    const rows = await db.$queryRaw<RawOrderRow[]>`
      SELECT
        CAST(id AS CHAR) AS id,
        order_code,
        CAST(user_id AS CHAR) AS user_id,
        status,
        payment_method,
        payment_status,
        CAST(subtotal AS CHAR) AS subtotal,
        CAST(shipping_fee AS CHAR) AS shipping_fee,
        CAST(total_amount AS CHAR) AS total_amount,
        shipping_name,
        shipping_phone,
        shipping_address,
        note,
        cancelled_reason,
        created_at,
        updated_at
      FROM orders
      WHERE user_id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
        AND idempotency_key = ${idempotencyKey}
        AND deleted_at IS NULL
      LIMIT 1
    `;
    return rows[0] ?? null;
  }

  private async findOrderByCodeAndOwner(
    db: Prisma.TransactionClient | PrismaService,
    userIdStr: string,
    orderCode: string,
    forUpdate: boolean,
  ): Promise<RawOrderRow | null> {
    const lockClause = forUpdate ? Prisma.sql`FOR UPDATE` : Prisma.empty;
    const rows = await db.$queryRaw<RawOrderRow[]>`
      SELECT
        CAST(id AS CHAR) AS id,
        order_code,
        CAST(user_id AS CHAR) AS user_id,
        status,
        payment_method,
        payment_status,
        CAST(subtotal AS CHAR) AS subtotal,
        CAST(shipping_fee AS CHAR) AS shipping_fee,
        CAST(total_amount AS CHAR) AS total_amount,
        shipping_name,
        shipping_phone,
        shipping_address,
        note,
        cancelled_reason,
        created_at,
        updated_at
      FROM orders
      WHERE order_code = ${orderCode}
        AND user_id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
        AND deleted_at IS NULL
      LIMIT 1
      ${lockClause}
    `;
    return rows[0] ?? null;
  }

  private async loadOrderDetail(
    db: Prisma.TransactionClient | PrismaService,
    order: RawOrderRow,
  ): Promise<OrderResponseDto> {
    const [itemRows, historyRows] = await Promise.all([
      db.$queryRaw<RawOrderItemRow[]>`
        SELECT
          CAST(id AS CHAR) AS id,
          CAST(order_id AS CHAR) AS order_id,
          CAST(product_id AS CHAR) AS product_id,
          product_name_snapshot,
          product_sku_snapshot,
          product_image_snapshot,
          CAST(unit_price_snapshot AS CHAR) AS unit_price_snapshot,
          quantity,
          CAST(line_total AS CHAR) AS line_total
        FROM order_items
        WHERE order_id = CAST(CAST(${order.id} AS CHAR) AS UNSIGNED)
        ORDER BY id ASC
      `,
      db.$queryRaw<RawOrderStatusHistoryRow[]>`
        SELECT
          CAST(id AS CHAR) AS id,
          CAST(order_id AS CHAR) AS order_id,
          from_status,
          to_status,
          CAST(changed_by AS CHAR) AS changed_by,
          note,
          created_at
        FROM order_status_history
        WHERE order_id = CAST(CAST(${order.id} AS CHAR) AS UNSIGNED)
        ORDER BY id ASC
      `,
    ]);

    return mapOrder(order, itemRows.map(mapOrderItem), historyRows.map(mapHistory));
  }

  private async lockAndReadPublicProduct(
    tx: Prisma.TransactionClient,
    productIdStr: string,
  ): Promise<RawLockedProductRow | null> {
    const locked = await tx.$queryRaw<RawLockedProductRow[]>`
      SELECT CAST(id AS CHAR) AS id, sku, name, CAST(price AS CHAR) AS price
      FROM products
      WHERE id = CAST(CAST(${productIdStr} AS CHAR) AS UNSIGNED)
      FOR UPDATE
    `;
    if (!locked[0]) {
      return null;
    }

    const visible = await tx.$queryRaw<Array<{ id: string }>>`
      ${VISIBLE_CATEGORIES_CTE}
      SELECT CAST(p.id AS CHAR) AS id
      FROM products p
      INNER JOIN brands b ON b.id = p.brand_id
      WHERE p.id = CAST(CAST(${productIdStr} AS CHAR) AS UNSIGNED)
        AND p.status = 'ACTIVE'
        AND p.deleted_at IS NULL
        AND b.is_active = 1
        AND b.deleted_at IS NULL
        AND p.category_id IN (SELECT id FROM visible_categories)
      LIMIT 1
    `;
    if (!visible[0]) {
      return null;
    }

    return locked[0];
  }

  private async lockAndReadAvailableStock(
    tx: Prisma.TransactionClient,
    productIdStr: string,
  ): Promise<number> {
    const rows = await tx.$queryRaw<RawLockedInventoryRow[]>`
      SELECT stock_quantity, reserved_quantity
      FROM inventory
      WHERE product_id = CAST(CAST(${productIdStr} AS CHAR) AS UNSIGNED)
      FOR UPDATE
    `;
    const row = rows[0];
    if (!row) {
      return 0;
    }
    const stock = Number(row.stock_quantity);
    const reserved = Number(row.reserved_quantity);
    return stock > reserved ? stock - reserved : 0;
  }
}
