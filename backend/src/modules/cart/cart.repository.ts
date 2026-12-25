import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CartItemResponseDto, CartItemStatus, CartResponseDto } from './dto/cart-response.dto';

/** CTE returning all visible category IDs (matches CP-08 public catalog visibility rules). */
const VISIBLE_CATEGORIES_CTE = Prisma.sql`
  WITH RECURSIVE visible_categories AS (
    SELECT id FROM categories WHERE parent_id IS NULL AND is_active = 1 AND deleted_at IS NULL
    UNION ALL
    SELECT c.id FROM categories c
    INNER JOIN visible_categories vc ON c.parent_id = vc.id
    WHERE c.is_active = 1 AND c.deleted_at IS NULL
  )
`;

interface RawCartLineRow {
  product_id: string;
  quantity: number | bigint | string;
  price: string;
  is_public: number | bigint | boolean;
  stock_quantity: number | bigint | string;
  reserved_quantity: number | bigint | string;
}

interface RawLockedInventoryRow {
  stock_quantity: number | bigint | string;
  reserved_quantity: number | bigint | string;
}

interface RawExistingItemRow {
  id: string;
  quantity: number | bigint | string;
}

function computeAvailable(stockQuantity: number, reservedQuantity: number): number {
  return stockQuantity > reservedQuantity ? stockQuantity - reservedQuantity : 0;
}

function mapCartLine(row: RawCartLineRow): CartItemResponseDto {
  const quantity = Number(row.quantity);
  const isPublic = Number(row.is_public) === 1 || row.is_public === true;

  if (!isPublic) {
    return {
      productId: row.product_id,
      quantity,
      availableQuantity: 0,
      status: 'UNAVAILABLE',
      unitPrice: null,
      lineTotal: null,
    };
  }

  const availableQuantity = computeAvailable(Number(row.stock_quantity), Number(row.reserved_quantity));
  const unitPrice = row.price;
  const lineTotal = (BigInt(unitPrice) * BigInt(quantity)).toString();
  const status: CartItemStatus = quantity <= availableQuantity ? 'AVAILABLE' : 'INSUFFICIENT_STOCK';

  return {
    productId: row.product_id,
    quantity,
    availableQuantity,
    status,
    unitPrice,
    lineTotal,
  };
}

function buildCartResponse(rows: RawCartLineRow[]): CartResponseDto {
  const items = rows.map(mapCartLine);
  let subtotal = 0n;
  for (const item of items) {
    if (item.lineTotal !== null) {
      subtotal += BigInt(item.lineTotal);
    }
  }
  return {
    items,
    subtotal: subtotal.toString(),
  };
}

/**
 * Data access layer for carts and cart_items.
 * Uses CAST(... AS CHAR) / CAST(CAST(? AS CHAR) AS UNSIGNED) for full BIGINT UNSIGNED fidelity,
 * exact BigInt VND math, and strict lock ordering: users -> products -> inventory -> carts -> cart_items.
 */
@Injectable()
export class CartRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Reads the owner's cart with live DB pricing and availability.
   * Never creates a cart row. Reusable by CP-11 checkout inside an active transaction.
   */
  async findCartByOwner(userId: bigint, tx?: Prisma.TransactionClient): Promise<CartResponseDto> {
    const db = tx ?? this.prisma;
    const userIdStr = userId.toString();

    const rows = await db.$queryRaw<RawCartLineRow[]>`
      ${VISIBLE_CATEGORIES_CTE}
      SELECT
        CAST(ci.product_id AS CHAR) AS product_id,
        ci.quantity,
        CAST(p.price AS CHAR) AS price,
        CASE
          WHEN p.status = 'ACTIVE'
            AND p.deleted_at IS NULL
            AND b.is_active = 1
            AND b.deleted_at IS NULL
            AND p.category_id IN (SELECT id FROM visible_categories)
          THEN 1
          ELSE 0
        END AS is_public,
        COALESCE(inv.stock_quantity, 0) AS stock_quantity,
        COALESCE(inv.reserved_quantity, 0) AS reserved_quantity
      FROM carts c
      INNER JOIN cart_items ci ON ci.cart_id = c.id
      INNER JOIN products p ON p.id = ci.product_id
      INNER JOIN brands b ON b.id = p.brand_id
      LEFT JOIN inventory inv ON inv.product_id = p.id
      WHERE c.user_id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
      ORDER BY ci.id ASC
    `;

    return buildCartResponse(rows);
  }

  /**
   * Adds or merges a product quantity into the caller's cart inside a single transaction.
   * Serializes concurrent writes for the same user (including first-time cart creation)
   * without creating an empty cart on 404/409.
   */
  async addItem(
    userId: bigint,
    productId: bigint,
    quantity: number,
  ): Promise<{ cart: CartResponseDto; created: boolean }> {
    const userIdStr = userId.toString();
    const productIdStr = productId.toString();

    return this.prisma.$transaction(async (tx) => {
      // 1. Serialize all cart mutations for this owner (prevents concurrent first-POST race).
      await tx.$queryRaw<Array<{ id: string }>>`
        SELECT CAST(id AS CHAR) AS id
        FROM users
        WHERE id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
        FOR UPDATE
      `;

      // 2. Lock product row first and verify CP-08 public visibility.
      const productVisible = await this.lockAndAssertPublicProduct(tx, productIdStr);
      if (!productVisible) {
        throw new NotFoundException({
          code: 'PRODUCT_NOT_FOUND',
          message: 'Product not found',
        });
      }

      // 3. Lock inventory row second (same lock order as CP-09). Missing inventory counts as 0.
      const available = await this.lockAndReadAvailableStock(tx, productIdStr);

      // 4. Read existing cart (if any) and existing line (if any) without FOR UPDATE.
      //    The users row lock above already serializes all mutations for this owner;
      //    avoiding FOR UPDATE here prevents InnoDB gap-lock deadlocks across different users.
      const cartRows = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT CAST(id AS CHAR) AS id
        FROM carts
        WHERE user_id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
        LIMIT 1
      `;
      let cartId = cartRows[0]?.id;
      let existingItem: RawExistingItemRow | undefined;

      if (cartId) {
        const itemRows = await tx.$queryRaw<RawExistingItemRow[]>`
          SELECT CAST(id AS CHAR) AS id, quantity
          FROM cart_items
          WHERE cart_id = CAST(CAST(${cartId} AS CHAR) AS UNSIGNED)
            AND product_id = CAST(CAST(${productIdStr} AS CHAR) AS UNSIGNED)
          LIMIT 1
        `;
        existingItem = itemRows[0];
      }

      const currentQty = existingItem ? BigInt(existingItem.quantity) : 0n;
      const mergedQty = currentQty + BigInt(quantity);

      if (mergedQty > BigInt(available)) {
        throw new ConflictException({
          code: 'INSUFFICIENT_STOCK',
          message: 'Requested quantity exceeds available stock',
        });
      }

      // Create cart lazily only after product visibility and stock checks pass.
      if (!cartId) {
        await tx.$executeRaw`
          INSERT INTO carts (user_id, created_at, updated_at)
          VALUES (
            CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED),
            CURRENT_TIMESTAMP(3),
            CURRENT_TIMESTAMP(3)
          )
        `;
        const insertedCartRows = await tx.$queryRaw<Array<{ id: string }>>`
          SELECT CAST(id AS CHAR) AS id
          FROM carts
          WHERE user_id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
          LIMIT 1
        `;
        cartId = insertedCartRows[0].id;
      }

      let created: boolean;
      if (existingItem) {
        await tx.$executeRaw`
          UPDATE cart_items
          SET quantity = ${Number(mergedQty)}, updated_at = CURRENT_TIMESTAMP(3)
          WHERE id = CAST(CAST(${existingItem.id} AS CHAR) AS UNSIGNED)
        `;
        created = false;
      } else {
        await tx.$executeRaw`
          INSERT INTO cart_items (cart_id, product_id, quantity, created_at, updated_at)
          VALUES (
            CAST(CAST(${cartId} AS CHAR) AS UNSIGNED),
            CAST(CAST(${productIdStr} AS CHAR) AS UNSIGNED),
            ${Number(mergedQty)},
            CURRENT_TIMESTAMP(3),
            CURRENT_TIMESTAMP(3)
          )
        `;
        created = true;
      }

      const cart = await this.findCartByOwner(userId, tx);
      return { cart, created };
    });
  }

  /**
   * Replaces a cart line's absolute quantity inside a single transaction.
   * Throws 404 if product is not public or the line does not exist in the caller's cart.
   * Throws 409 if the requested quantity exceeds available stock.
   */
  async updateItemQuantity(
    userId: bigint,
    productId: bigint,
    quantity: number,
  ): Promise<CartResponseDto> {
    const userIdStr = userId.toString();
    const productIdStr = productId.toString();

    return this.prisma.$transaction(async (tx) => {
      // 1. Lock user row to serialize mutations on this cart.
      await tx.$queryRaw<Array<{ id: string }>>`
        SELECT CAST(id AS CHAR) AS id
        FROM users
        WHERE id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
        FOR UPDATE
      `;

      // 2. Lock product row first and verify CP-08 public visibility.
      const productVisible = await this.lockAndAssertPublicProduct(tx, productIdStr);
      if (!productVisible) {
        throw new NotFoundException({
          code: 'PRODUCT_NOT_FOUND',
          message: 'Product not found',
        });
      }

      // 3. Lock inventory row second (same lock order as CP-09).
      const available = await this.lockAndReadAvailableStock(tx, productIdStr);

      // 4. Verify line exists in caller's cart (plain read serialized by users row lock above).
      const itemRows = await tx.$queryRaw<RawExistingItemRow[]>`
        SELECT CAST(ci.id AS CHAR) AS id, ci.quantity
        FROM carts c
        INNER JOIN cart_items ci ON ci.cart_id = c.id
        WHERE c.user_id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
          AND ci.product_id = CAST(CAST(${productIdStr} AS CHAR) AS UNSIGNED)
        LIMIT 1
      `;
      const existingItem = itemRows[0];
      if (!existingItem) {
        throw new NotFoundException({
          code: 'CART_ITEM_NOT_FOUND',
          message: 'Cart item not found',
        });
      }

      if (BigInt(quantity) > BigInt(available)) {
        throw new ConflictException({
          code: 'INSUFFICIENT_STOCK',
          message: 'Requested quantity exceeds available stock',
        });
      }

      await tx.$executeRaw`
        UPDATE cart_items
        SET quantity = ${quantity}, updated_at = CURRENT_TIMESTAMP(3)
        WHERE id = CAST(CAST(${existingItem.id} AS CHAR) AS UNSIGNED)
      `;

      return this.findCartByOwner(userId, tx);
    });
  }

  /** Removes a single product line from the caller's cart (idempotent no-op if absent). */
  async removeItem(userId: bigint, productId: bigint): Promise<void> {
    const userIdStr = userId.toString();
    const productIdStr = productId.toString();

    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw<Array<{ id: string }>>`
        SELECT CAST(id AS CHAR) AS id
        FROM users
        WHERE id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
        FOR UPDATE
      `;

      await tx.$executeRaw`
        DELETE ci
        FROM cart_items ci
        INNER JOIN carts c ON c.id = ci.cart_id
        WHERE c.user_id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
          AND ci.product_id = CAST(CAST(${productIdStr} AS CHAR) AS UNSIGNED)
      `;
    });
  }

  /** Removes all line items from the caller's cart without deleting the cart row itself. */
  async clearItems(userId: bigint): Promise<void> {
    const userIdStr = userId.toString();

    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw<Array<{ id: string }>>`
        SELECT CAST(id AS CHAR) AS id
        FROM users
        WHERE id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
        FOR UPDATE
      `;

      await tx.$executeRaw`
        DELETE ci
        FROM cart_items ci
        INNER JOIN carts c ON c.id = ci.cart_id
        WHERE c.user_id = CAST(CAST(${userIdStr} AS CHAR) AS UNSIGNED)
      `;
    });
  }

  private async lockAndAssertPublicProduct(
    tx: Prisma.TransactionClient,
    productIdStr: string,
  ): Promise<boolean> {
    // Lock product row first.
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT CAST(id AS CHAR) AS id
      FROM products
      WHERE id = CAST(CAST(${productIdStr} AS CHAR) AS UNSIGNED)
      FOR UPDATE
    `;
    if (!locked[0]) {
      return false;
    }

    // Verify full CP-08 public visibility (ACTIVE, non-deleted, active brand, visible category ancestry).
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
    return Boolean(visible[0]);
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
    return computeAvailable(Number(row.stock_quantity), Number(row.reserved_quantity));
  }
}
