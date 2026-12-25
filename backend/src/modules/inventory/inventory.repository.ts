import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InventoryChangeReason, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { MAX_UNSIGNED_INT } from './dto/adjust-inventory.dto';

interface RawInventoryRow {
  product_id: string;
  sku: string;
  name: string;
  stock_quantity: number | bigint | string;
  reserved_quantity: number | bigint | string;
  low_stock_threshold: number | bigint | string;
  updated_at: Date;
}

interface RawLockedProductRow {
  id: string;
  sku: string;
  name: string;
  deleted_at: Date | null;
}

interface RawLockedInventoryRow {
  id: string;
  product_id: string;
  stock_quantity: number | bigint | string;
  reserved_quantity: number | bigint | string;
  low_stock_threshold: number | bigint | string;
}

interface RawInventoryLogRow {
  id: string;
  inventory_id: string;
  product_id: string;
  actor_id: string | null;
  change_amount: number | bigint | string;
  reason: InventoryChangeReason;
  reference_code: string | null;
  note: string | null;
  created_at: Date;
}

interface RawCountRow {
  total: bigint | number | string;
}

/** Mapped inventory summary record. */
export interface InventoryItemRecord {
  productId: string;
  sku: string;
  name: string;
  stockQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  lowStockThreshold: number;
  updatedAt: Date;
}

/** Mapped inventory log record. */
export interface InventoryLogRecord {
  id: string;
  inventoryId: string;
  productId: string;
  actorId: string | null;
  changeAmount: number;
  reason: InventoryChangeReason;
  referenceCode: string | null;
  note: string | null;
  createdAt: Date;
}

/** Parameters for mutating stock inside an active transaction. */
export interface StockMutationParams {
  productId: bigint;
  changeAmount: number;
  reason: InventoryChangeReason;
  actorId: bigint | null;
  referenceCode: string | null;
  note: string | null;
  /** Internal escape hatch used only by ORDER_CANCEL_RESTORE for soft-deleted products. */
  allowSoftDeletedProduct?: boolean;
}

function computeAvailableQuantity(stockQuantity: number, reservedQuantity: number): number {
  return stockQuantity > reservedQuantity ? stockQuantity - reservedQuantity : 0;
}

function mapInventoryRow(row: RawInventoryRow): InventoryItemRecord {
  const stockQuantity = Number(row.stock_quantity);
  const reservedQuantity = Number(row.reserved_quantity);
  return {
    productId: row.product_id,
    sku: row.sku,
    name: row.name,
    stockQuantity,
    reservedQuantity,
    availableQuantity: computeAvailableQuantity(stockQuantity, reservedQuantity),
    lowStockThreshold: Number(row.low_stock_threshold),
    updatedAt: row.updated_at,
  };
}

function mapInventoryLogRow(row: RawInventoryLogRow): InventoryLogRecord {
  return {
    id: row.id,
    inventoryId: row.inventory_id,
    productId: row.product_id,
    actorId: row.actor_id,
    changeAmount: Number(row.change_amount),
    reason: row.reason,
    referenceCode: row.reference_code,
    note: row.note,
    createdAt: row.created_at,
  };
}

/**
 * Data access layer for inventory and inventory_logs.
 * Uses CAST(id AS CHAR) and CAST(CAST(? AS CHAR) AS UNSIGNED) for full BIGINT UNSIGNED precision.
 */
@Injectable()
export class InventoryRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  /** Lists paginated inventory rows for non-deleted products using identical WHERE clauses for list and count. */
  async list(input: { lowStock?: boolean; skip: number; take: number }): Promise<{
    items: InventoryItemRecord[];
    total: number;
  }> {
    const conditions: Prisma.Sql[] = [Prisma.sql`p.deleted_at IS NULL`];
    const availableExpr = Prisma.sql`CASE WHEN i.stock_quantity > i.reserved_quantity THEN i.stock_quantity - i.reserved_quantity ELSE 0 END`;

    if (input.lowStock === true) {
      conditions.push(Prisma.sql`${availableExpr} <= i.low_stock_threshold`);
    } else if (input.lowStock === false) {
      conditions.push(Prisma.sql`${availableExpr} > i.low_stock_threshold`);
    }

    const whereClause = Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`;

    const [rows, countRows] = await Promise.all([
      this.prisma.$queryRaw<RawInventoryRow[]>`
        SELECT
          CAST(p.id AS CHAR) AS product_id,
          p.sku,
          p.name,
          i.stock_quantity,
          i.reserved_quantity,
          i.low_stock_threshold,
          i.updated_at
        FROM products p
        INNER JOIN inventory i ON i.product_id = p.id
        ${whereClause}
        ORDER BY p.id ASC
        LIMIT ${input.take} OFFSET ${input.skip}
      `,
      this.prisma.$queryRaw<RawCountRow[]>`
        SELECT COUNT(*) AS total
        FROM products p
        INNER JOIN inventory i ON i.product_id = p.id
        ${whereClause}
      `,
    ]);

    return {
      items: rows.map(mapInventoryRow),
      total: Number(countRows[0]?.total ?? 0),
    };
  }

  /**
   * Lists paginated inventory logs for a non-deleted product with an inventory record.
   * Throws 404 when the product does not exist, is soft-deleted, or lacks an inventory row.
   */
  async listLogs(productId: bigint, skip: number, take: number): Promise<{
    items: InventoryLogRecord[];
    total: number;
  }> {
    const productIdStr = productId.toString();

    const inventoryRows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT CAST(i.id AS CHAR) AS id
      FROM products p
      INNER JOIN inventory i ON i.product_id = p.id
      WHERE p.id = CAST(CAST(${productIdStr} AS CHAR) AS UNSIGNED)
        AND p.deleted_at IS NULL
      LIMIT 1
    `;
    const inventoryId = inventoryRows[0]?.id;
    if (!inventoryId) {
      throw new NotFoundException({
        code: 'INVENTORY_NOT_FOUND',
        message: 'Inventory record not found for this product',
      });
    }

    const [rows, countRows] = await Promise.all([
      this.prisma.$queryRaw<RawInventoryLogRow[]>`
        SELECT
          CAST(l.id AS CHAR) AS id,
          CAST(l.inventory_id AS CHAR) AS inventory_id,
          CAST(${productIdStr} AS CHAR) AS product_id,
          CAST(l.actor_id AS CHAR) AS actor_id,
          l.change_amount,
          l.reason,
          l.reference_code,
          l.note,
          l.created_at
        FROM inventory_logs l
        WHERE l.inventory_id = CAST(CAST(${inventoryId} AS CHAR) AS UNSIGNED)
        ORDER BY l.created_at DESC, l.id DESC
        LIMIT ${take} OFFSET ${skip}
      `,
      this.prisma.$queryRaw<RawCountRow[]>`
        SELECT COUNT(*) AS total
        FROM inventory_logs l
        WHERE l.inventory_id = CAST(CAST(${inventoryId} AS CHAR) AS UNSIGNED)
      `,
    ]);

    return {
      items: rows.map(mapInventoryLogRow),
      total: Number(countRows[0]?.total ?? 0),
    };
  }

  /** Executes a manual inventory adjustment and writes an audit log in the same transaction. */
  async adjustInTransaction(params: StockMutationParams): Promise<InventoryItemRecord> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await this.applyStockChange(tx, params);
      const beforeStock = updated.stockQuantity - params.changeAmount;
      const beforeAvailable = computeAvailableQuantity(beforeStock, updated.reservedQuantity);

      await this.auditLogsService.log(tx, {
        actorId: params.actorId,
        action: 'INVENTORY_ADJUSTED',
        entityType: 'INVENTORY',
        entityId: updated.productId,
        beforeData: {
          productId: updated.productId,
          sku: updated.sku,
          stockQuantity: beforeStock,
          reservedQuantity: updated.reservedQuantity,
          availableQuantity: beforeAvailable,
        },
        afterData: {
          productId: updated.productId,
          sku: updated.sku,
          stockQuantity: updated.stockQuantity,
          reservedQuantity: updated.reservedQuantity,
          availableQuantity: updated.availableQuantity,
          changeAmount: params.changeAmount,
          reason: params.reason,
        },
      });

      return updated;
    });
  }

  /**
   * Shared atomic stock mutation routine executed inside a caller-owned transaction.
   * Lock order: products row FIRST, then inventory row.
   * Preserves reserved_quantity, validates bounds [reserved_quantity, 4294967295],
   * updates inventory, and writes exactly one inventory_logs record.
   */
  async applyStockChange(tx: Prisma.TransactionClient, params: StockMutationParams): Promise<InventoryItemRecord> {
    const productIdStr = params.productId.toString();

    // 1. Lock product row first and verify it exists and is not soft-deleted.
    const productRows = await tx.$queryRaw<RawLockedProductRow[]>`
      SELECT
        CAST(id AS CHAR) AS id,
        sku,
        name,
        deleted_at
      FROM products
      WHERE id = CAST(CAST(${productIdStr} AS CHAR) AS UNSIGNED)
      FOR UPDATE
    `;
    const product = productRows[0];
    if (!product || (!params.allowSoftDeletedProduct && product.deleted_at !== null)) {
      throw new NotFoundException({
        code: 'INVENTORY_NOT_FOUND',
        message: 'Inventory record not found for this product',
      });
    }

    // 2. Lock inventory row second.
    const inventoryRows = await tx.$queryRaw<RawLockedInventoryRow[]>`
      SELECT
        CAST(id AS CHAR) AS id,
        CAST(product_id AS CHAR) AS product_id,
        stock_quantity,
        reserved_quantity,
        low_stock_threshold
      FROM inventory
      WHERE product_id = CAST(CAST(${productIdStr} AS CHAR) AS UNSIGNED)
      FOR UPDATE
    `;
    const inventory = inventoryRows[0];
    if (!inventory) {
      throw new NotFoundException({
        code: 'INVENTORY_NOT_FOUND',
        message: 'Inventory record not found for this product',
      });
    }

    // 3. Validate resulting stock from locked values while preserving reserved_quantity.
    const currentStock = BigInt(inventory.stock_quantity);
    const reservedQuantity = BigInt(inventory.reserved_quantity);
    const newStock = currentStock + BigInt(params.changeAmount);

    if (newStock < reservedQuantity) {
      throw new ConflictException({
        code: 'INSUFFICIENT_AVAILABLE_STOCK',
        message: 'Resulting stock quantity cannot be less than reserved quantity',
      });
    }
    if (newStock > BigInt(MAX_UNSIGNED_INT)) {
      throw new ConflictException({
        code: 'STOCK_OVERFLOW',
        message: `Resulting stock quantity exceeds maximum allowed value (${MAX_UNSIGNED_INT})`,
      });
    }

    const newStockNumber = Number(newStock);
    const reservedNumber = Number(reservedQuantity);

    // 4. Update stock_quantity without modifying reserved_quantity.
    await tx.$executeRaw`
      UPDATE inventory
      SET stock_quantity = ${newStockNumber}, updated_at = CURRENT_TIMESTAMP(3)
      WHERE id = CAST(CAST(${inventory.id} AS CHAR) AS UNSIGNED)
    `;

    // 5. Insert exactly one inventory_logs entry in the same transaction.
    const actorExpr =
      params.actorId !== null
        ? Prisma.sql`CAST(CAST(${params.actorId.toString()} AS CHAR) AS UNSIGNED)`
        : Prisma.sql`NULL`;

    await tx.$executeRaw`
      INSERT INTO inventory_logs (
        inventory_id,
        actor_id,
        change_amount,
        reason,
        reference_code,
        note,
        created_at,
        updated_at
      )
      VALUES (
        CAST(CAST(${inventory.id} AS CHAR) AS UNSIGNED),
        ${actorExpr},
        ${params.changeAmount},
        ${params.reason},
        ${params.referenceCode},
        ${params.note},
        CURRENT_TIMESTAMP(3),
        CURRENT_TIMESTAMP(3)
      )
    `;

    const updatedRows = await tx.$queryRaw<Array<{ updated_at: Date }>>`
      SELECT updated_at
      FROM inventory
      WHERE id = CAST(CAST(${inventory.id} AS CHAR) AS UNSIGNED)
      LIMIT 1
    `;

    return {
      productId: product.id,
      sku: product.sku,
      name: product.name,
      stockQuantity: newStockNumber,
      reservedQuantity: reservedNumber,
      availableQuantity: computeAvailableQuantity(newStockNumber, reservedNumber),
      lowStockThreshold: Number(inventory.low_stock_threshold),
      updatedAt: updatedRows[0]?.updated_at ?? new Date(),
    };
  }
}
