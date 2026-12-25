import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerStorage } from '@nestjs/throttler';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';
import {
  dropTriggerIfCreated,
  execRootSql,
  resolveVerifiedInventoryFixture,
} from './inventory-trigger-fixture';
import { resolveTestDatabaseUrl } from './verify-test-db';

const PASS = 'Cp11StrongPass!123';
const EMAIL_A = '__cp11_user_a@example.local';
const EMAIL_B = '__cp11_user_b@example.local';
const EMAIL_RACE_1 = '__cp11_race_1@example.local';
const EMAIL_RACE_2 = '__cp11_race_2@example.local';
const HIGH_PRODUCT_ID = '9223372036854775820'; // >= 2^63, does not exhaust AUTO_INCREMENT

interface OrderItemPayload {
  id: string;
  productId: string;
  productNameSnapshot: string;
  productSkuSnapshot: string;
  productImageSnapshot: string | null;
  unitPriceSnapshot: string;
  quantity: number;
  lineTotal: string;
}

interface OrderHistoryPayload {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  changedBy: string | null;
  note: string | null;
}

interface OrderPayload {
  id: string;
  orderCode: string;
  userId: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  isDemoPayment: boolean;
  subtotal: string;
  shippingFee: string;
  totalAmount: string;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  note: string | null;
  cancelledReason: string | null;
  items?: OrderItemPayload[];
  statusHistory?: OrderHistoryPayload[];
}

describe('CP-11 Checkout COD/Demo & Customer Orders (integration on isolated test MySQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let baseUrl: string;
  let previousDatabaseUrl: string | undefined;

  let userAToken: string;
  let userAId: string;
  let userBToken: string;
  let race1Token: string;
  let race1Id: string;
  let race2Token: string;
  let race2Id: string;
  let categoryId: string;
  let brandId: string;

  const createdProductIds: string[] = [];
  const createdUserIds: string[] = [];

  const registerUser = async (email: string) => {
    const res = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password: PASS, fullName: 'CP11 User' }),
    });
    const body = (await res.json()) as { data: { accessToken: string; user: { id: string } } };
    createdUserIds.push(body.data.user.id);
    return body.data;
  };

  const createProductRow = async (opts: {
    sku: string;
    slug: string;
    name?: string;
    price?: string;
    status?: 'DRAFT' | 'ACTIVE' | 'INACTIVE';
    stock?: number;
    reserved?: number;
    imageUrl?: string;
    explicitId?: string;
  }): Promise<string> => {
    if (opts.explicitId) {
      await prisma.$executeRaw`
        INSERT INTO products (id, sku, slug, category_id, brand_id, name, price, status, created_at, updated_at)
        VALUES (
          CAST(CAST(${opts.explicitId} AS CHAR) AS UNSIGNED),
          ${opts.sku},
          ${opts.slug},
          CAST(CAST(${categoryId} AS CHAR) AS UNSIGNED),
          CAST(CAST(${brandId} AS CHAR) AS UNSIGNED),
          ${opts.name ?? opts.sku},
          ${opts.price ?? '1000000'},
          ${opts.status ?? 'ACTIVE'},
          CURRENT_TIMESTAMP(3),
          CURRENT_TIMESTAMP(3)
        )
      `;
    } else {
      await prisma.$executeRaw`
        INSERT INTO products (sku, slug, category_id, brand_id, name, price, status, created_at, updated_at)
        VALUES (
          ${opts.sku},
          ${opts.slug},
          CAST(CAST(${categoryId} AS CHAR) AS UNSIGNED),
          CAST(CAST(${brandId} AS CHAR) AS UNSIGNED),
          ${opts.name ?? opts.sku},
          ${opts.price ?? '1000000'},
          ${opts.status ?? 'ACTIVE'},
          CURRENT_TIMESTAMP(3),
          CURRENT_TIMESTAMP(3)
        )
      `;
    }

    const rows = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT CAST(id AS CHAR) AS id FROM products WHERE sku = ${opts.sku} LIMIT 1
    `;
    const id = rows[0].id;
    createdProductIds.push(id);

    await prisma.$executeRaw`
      INSERT INTO inventory (product_id, stock_quantity, reserved_quantity, low_stock_threshold, created_at, updated_at)
      VALUES (
        CAST(CAST(${id} AS CHAR) AS UNSIGNED),
        ${opts.stock ?? 10},
        ${opts.reserved ?? 0},
        5,
        CURRENT_TIMESTAMP(3),
        CURRENT_TIMESTAMP(3)
      )
    `;

    if (opts.imageUrl) {
      await prisma.$executeRaw`
        INSERT INTO product_images (product_id, storage_key, url_thumb, url_medium, url_large, is_primary, sort_order, created_at, updated_at)
        VALUES (
          CAST(CAST(${id} AS CHAR) AS UNSIGNED),
          ${`key-${opts.sku}`},
          ${opts.imageUrl},
          ${opts.imageUrl},
          ${opts.imageUrl},
          1,
          0,
          CURRENT_TIMESTAMP(3),
          CURRENT_TIMESTAMP(3)
        )
      `;
    }

    return id;
  };

  const addToCart = async (token: string, productId: string, quantity: number) => {
    const res = await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ productId, quantity }),
    });
    expect([200, 201]).toContain(res.status);
  };

  const getCartCount = async (userId: string): Promise<number> => {
    const rows = await prisma.$queryRaw<Array<{ cnt: bigint | number | string }>>`
      SELECT COUNT(*) AS cnt
      FROM cart_items ci
      INNER JOIN carts c ON c.id = ci.cart_id
      WHERE c.user_id = CAST(CAST(${userId} AS CHAR) AS UNSIGNED)
    `;
    return Number(rows[0].cnt);
  };

  const getInventoryRow = async (productId: string) => {
    const rows = await prisma.$queryRaw<
      Array<{ stock: number | bigint | string; reserved: number | bigint | string }>
    >`
      SELECT stock_quantity AS stock, reserved_quantity AS reserved
      FROM inventory
      WHERE product_id = CAST(CAST(${productId} AS CHAR) AS UNSIGNED)
      LIMIT 1
    `;
    return {
      stock: Number(rows[0].stock),
      reserved: Number(rows[0].reserved),
    };
  };

  const getLogCount = async (productId: string, reason?: string): Promise<number> => {
    if (reason) {
      const rows = await prisma.$queryRaw<Array<{ cnt: bigint | number | string }>>`
        SELECT COUNT(*) AS cnt
        FROM inventory_logs il
        INNER JOIN inventory inv ON inv.id = il.inventory_id
        WHERE inv.product_id = CAST(CAST(${productId} AS CHAR) AS UNSIGNED)
          AND il.reason = ${reason}
      `;
      return Number(rows[0].cnt);
    }
    const rows = await prisma.$queryRaw<Array<{ cnt: bigint | number | string }>>`
      SELECT COUNT(*) AS cnt
      FROM inventory_logs il
      INNER JOIN inventory inv ON inv.id = il.inventory_id
      WHERE inv.product_id = CAST(CAST(${productId} AS CHAR) AS UNSIGNED)
    `;
    return Number(rows[0].cnt);
  };

  const checkout = async (
    token: string,
    idempotencyKey: string | undefined,
    body: Record<string, unknown>,
  ) => {
    const headers: Record<string, string> = {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
    };
    if (idempotencyKey !== undefined) {
      headers['Idempotency-Key'] = idempotencyKey;
    }
    const res = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as { data?: OrderPayload; error?: { code?: string } };
    return { status: res.status, json };
  };

  beforeAll(async () => {
    const testDbUrl = resolveTestDatabaseUrl();
    previousDatabaseUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = testDbUrl;
    if (!process.env.JWT_ACCESS_SECRET) {
      process.env.JWT_ACCESS_SECRET = 'cp11-integration-ephemeral-secret-32-chars!';
    }

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ThrottlerStorage)
      .useValue({
        increment: async () => ({
          totalHits: 1,
          timeToExpire: 60_000,
          isBlocked: false,
          timeToBlockExpire: 0,
        }),
      })
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);
    baseUrl = await app.getUrl();
    prisma = app.get(PrismaService);

    const a = await registerUser(EMAIL_A);
    const b = await registerUser(EMAIL_B);
    const r1 = await registerUser(EMAIL_RACE_1);
    const r2 = await registerUser(EMAIL_RACE_2);

    userAToken = a.accessToken;
    userAId = a.user.id;
    userBToken = b.accessToken;
    race1Token = r1.accessToken;
    race1Id = r1.user.id;
    race2Token = r2.accessToken;
    race2Id = r2.user.id;

    await prisma.$executeRaw`
      INSERT INTO categories (slug, name, is_active, sort_order, created_at, updated_at)
      VALUES ('__cp11_cat', 'CP11 Category', 1, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))
    `;
    const catRows = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT CAST(id AS CHAR) AS id FROM categories WHERE slug = '__cp11_cat' LIMIT 1
    `;
    categoryId = catRows[0].id;

    await prisma.$executeRaw`
      INSERT INTO brands (slug, name, is_active, created_at, updated_at)
      VALUES ('__cp11_brand', 'CP11 Brand', 1, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))
    `;
    const brandRows = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT CAST(id AS CHAR) AS id FROM brands WHERE slug = '__cp11_brand' LIMIT 1
    `;
    brandId = brandRows[0].id;
  });

  afterAll(async () => {
    try {
      for (const userId of createdUserIds) {
        await prisma.$executeRaw`
          DELETE FROM orders WHERE user_id = CAST(CAST(${userId} AS CHAR) AS UNSIGNED)
        `;
        await prisma.$executeRaw`
          DELETE FROM carts WHERE user_id = CAST(CAST(${userId} AS CHAR) AS UNSIGNED)
        `;
        await prisma.$executeRaw`
          DELETE FROM refresh_tokens WHERE user_id = CAST(CAST(${userId} AS CHAR) AS UNSIGNED)
        `;
        await prisma.$executeRaw`
          DELETE FROM users WHERE id = CAST(CAST(${userId} AS CHAR) AS UNSIGNED)
        `;
      }
      for (const productId of createdProductIds) {
        await prisma.$executeRaw`
          DELETE FROM products WHERE id = CAST(CAST(${productId} AS CHAR) AS UNSIGNED)
        `;
      }
      if (categoryId) {
        await prisma.$executeRaw`
          DELETE FROM categories WHERE id = CAST(CAST(${categoryId} AS CHAR) AS UNSIGNED)
        `;
      }
      if (brandId) {
        await prisma.$executeRaw`
          DELETE FROM brands WHERE id = CAST(CAST(${brandId} AS CHAR) AS UNSIGNED)
        `;
      }
    } finally {
      await app?.close();
      process.env.DATABASE_URL = previousDatabaseUrl;
    }
  });

  it('creates COD order, snapshots items, deducts stock, logs history, clears cart, and keeps snapshot after price change', async () => {
    const productId = await createProductRow({
      sku: '__CP11_COD_1',
      slug: '__cp11-cod-1',
      name: 'RTX 4060 CP11',
      price: '8500000',
      stock: 10,
      reserved: 2,
      imageUrl: '/media/cp11/rtx4060-thumb.webp',
    });

    await addToCart(userAToken, productId, 2);

    const { status, json } = await checkout(userAToken, 'cp11-key-cod-1', {
      shippingName: 'Nguyen Van A',
      shippingPhone: '0901234567',
      shippingAddress: '123 Le Loi, Q1',
      paymentMethod: 'COD',
      note: 'Leave at reception',
    });

    expect(status).toBe(201);
    const order = json.data!;
    expect(order.status).toBe('PENDING');
    expect(order.paymentMethod).toBe('COD');
    expect(order.paymentStatus).toBe('UNPAID');
    expect(order.isDemoPayment).toBe(false);
    expect(order.subtotal).toBe('17000000');
    expect(order.shippingFee).toBe('0');
    expect(order.totalAmount).toBe('17000000');
    expect(order.items).toHaveLength(1);
    expect(order.items![0].productNameSnapshot).toBe('RTX 4060 CP11');
    expect(order.items![0].productSkuSnapshot).toBe('__CP11_COD_1');
    expect(order.items![0].productImageSnapshot).toBe('/media/cp11/rtx4060-thumb.webp');
    expect(order.items![0].unitPriceSnapshot).toBe('8500000');
    expect(order.items![0].quantity).toBe(2);
    expect(order.items![0].lineTotal).toBe('17000000');
    expect(order.statusHistory).toHaveLength(1);
    expect(order.statusHistory![0].fromStatus).toBeNull();
    expect(order.statusHistory![0].toStatus).toBe('PENDING');

    // Inventory deducted and logged once
    const inv = await getInventoryRow(productId);
    expect(inv.stock).toBe(8);
    expect(inv.reserved).toBe(2);
    expect(await getLogCount(productId, 'ORDER_DEDUCT')).toBe(1);

    // Cart emptied
    expect(await getCartCount(userAId)).toBe(0);

    // Price change does NOT alter order snapshot
    await prisma.$executeRaw`
      UPDATE products SET price = '9999000' WHERE id = CAST(CAST(${productId} AS CHAR) AS UNSIGNED)
    `;

    const retry = await checkout(userAToken, 'cp11-key-cod-1', {
      shippingName: 'DIFFERENT NAME',
      shippingPhone: '0999999999',
      shippingAddress: 'DIFFERENT ADDR',
      paymentMethod: 'DEMO_ONLINE',
    });
    expect(retry.status).toBe(201);
    expect(retry.json.data!.id).toBe(order.id);
    expect(retry.json.data!.orderCode).toBe(order.orderCode);
    expect(retry.json.data!.shippingName).toBe('Nguyen Van A');
    expect(retry.json.data!.items![0].unitPriceSnapshot).toBe('8500000');
    expect((await getInventoryRow(productId)).stock).toBe(8);
  });

  it('allows same Idempotency-Key across different users and handles concurrent same-user/key checkout', async () => {
    const productId = await createProductRow({
      sku: '__CP11_IDEM_1',
      slug: '__cp11-idem-1',
      price: '1000000',
      stock: 10,
      reserved: 0,
    });

    // User A and User B use the SAME key -> 2 distinct orders
    await addToCart(userAToken, productId, 1);
    await addToCart(userBToken, productId, 1);
    const sharedKey = 'cp11-shared-key';
    const resA = await checkout(userAToken, sharedKey, {
      shippingName: 'User A',
      shippingPhone: '0900000001',
      shippingAddress: 'Addr A',
      paymentMethod: 'COD',
    });
    const resB = await checkout(userBToken, sharedKey, {
      shippingName: 'User B',
      shippingPhone: '0900000002',
      shippingAddress: 'Addr B',
      paymentMethod: 'COD',
    });
    expect(resA.status).toBe(201);
    expect(resB.status).toBe(201);
    expect(resA.json.data!.id).not.toBe(resB.json.data!.id);

    // Concurrent same user + same key -> exactly 1 order, 1 deduction
    await addToCart(userAToken, productId, 2);
    const [c1, c2] = await Promise.all([
      checkout(userAToken, 'cp11-concurrent-key', {
        shippingName: 'User A',
        shippingPhone: '0900000001',
        shippingAddress: 'Addr A',
        paymentMethod: 'COD',
      }),
      checkout(userAToken, 'cp11-concurrent-key', {
        shippingName: 'User A',
        shippingPhone: '0900000001',
        shippingAddress: 'Addr A',
        paymentMethod: 'COD',
      }),
    ]);

    expect(c1.status).toBe(201);
    expect(c2.status).toBe(201);
    expect(c1.json.data!.id).toBe(c2.json.data!.id);
    expect((await getInventoryRow(productId)).stock).toBe(6); // 10 - 1 - 1 - 2
    expect(await getLogCount(productId, 'ORDER_DEDUCT')).toBe(3); // A, B, and 1 concurrent
  });

  it('prevents oversell when two users race for the last unit', async () => {
    const productId = await createProductRow({
      sku: '__CP11_RACE_LAST',
      slug: '__cp11-race-last',
      price: '2000000',
      stock: 1,
      reserved: 0,
    });

    await addToCart(race1Token, productId, 1);
    await addToCart(race2Token, productId, 1);

    const [r1, r2] = await Promise.all([
      checkout(race1Token, 'cp11-race-1', {
        shippingName: 'Race 1',
        shippingPhone: '0911111111',
        shippingAddress: 'Addr 1',
        paymentMethod: 'COD',
      }),
      checkout(race2Token, 'cp11-race-2', {
        shippingName: 'Race 2',
        shippingPhone: '0922222222',
        shippingAddress: 'Addr 2',
        paymentMethod: 'COD',
      }),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const loserCartCount = r1.status === 409 ? await getCartCount(race1Id) : await getCartCount(race2Id);
    expect(loserCartCount).toBe(1);
    expect((await getInventoryRow(productId)).stock).toBe(0);
    expect(await getLogCount(productId, 'ORDER_DEDUCT')).toBe(1);
  });

  it('rolls back entire order on unavailable product, insufficient stock, or DECIMAL(15,0) overflow', async () => {
    const goodId = await createProductRow({
      sku: '__CP11_RB_GOOD',
      slug: '__cp11-rb-good',
      price: '1000000',
      stock: 5,
    });
    const badId = await createProductRow({
      sku: '__CP11_RB_BAD',
      slug: '__cp11-rb-bad',
      price: '1000000',
      stock: 5,
    });

    await addToCart(userAToken, goodId, 1);
    await addToCart(userAToken, badId, 1);

    // Make badId non-public after adding to cart
    await prisma.$executeRaw`
      UPDATE products SET status = 'INACTIVE' WHERE id = CAST(CAST(${badId} AS CHAR) AS UNSIGNED)
    `;

    const failRes = await checkout(userAToken, 'cp11-rb-unavailable', {
      shippingName: 'User A',
      shippingPhone: '0900000001',
      shippingAddress: 'Addr A',
      paymentMethod: 'COD',
    });
    expect(failRes.status).toBe(409);
    expect((await getInventoryRow(goodId)).stock).toBe(5);
    expect(await getLogCount(goodId, 'ORDER_DEDUCT')).toBe(0);
    expect(await getCartCount(userAId)).toBe(2);

    // Clear cart and test DECIMAL(15,0) overflow
    await fetch(`${baseUrl}/api/v1/cart`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${userAToken}` },
    });
    const hugePriceId = await createProductRow({
      sku: '__CP11_HUGE',
      slug: '__cp11-huge',
      price: '999999999999999', // max DECIMAL(15,0)
      stock: 5,
    });
    await addToCart(userAToken, hugePriceId, 2); // 2 * max overflows DECIMAL(15,0)

    const overflowRes = await checkout(userAToken, 'cp11-rb-overflow', {
      shippingName: 'User A',
      shippingPhone: '0900000001',
      shippingAddress: 'Addr A',
      paymentMethod: 'COD',
    });
    expect(overflowRes.status).toBe(422);
    expect((await getInventoryRow(hugePriceId)).stock).toBe(5);
    expect(await getLogCount(hugePriceId, 'ORDER_DEDUCT')).toBe(0);
  });

  it('handles DEMO_ONLINE demo-pay, cancel restore, duplicate prevention, and concurrent cancel vs demo-pay', async () => {
    const productId = await createProductRow({
      sku: '__CP11_DEMO_1',
      slug: '__cp11-demo-1',
      price: '3000000',
      stock: 5,
    });

    // Clear cart first
    await fetch(`${baseUrl}/api/v1/cart`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${userAToken}` },
    });

    await addToCart(userAToken, productId, 1);
    const created = await checkout(userAToken, 'cp11-demo-pay-1', {
      shippingName: 'User A',
      shippingPhone: '0900000001',
      shippingAddress: 'Addr A',
      paymentMethod: 'DEMO_ONLINE',
    });
    expect(created.status).toBe(201);
    const orderCode = created.json.data!.orderCode;
    expect(created.json.data!.isDemoPayment).toBe(true);
    expect(created.json.data!.paymentStatus).toBe('UNPAID');

    // Ownership isolation: User B gets 404 on get/cancel/demo-pay
    const getB = await fetch(`${baseUrl}/api/v1/orders/${orderCode}`, {
      headers: { authorization: `Bearer ${userBToken}` },
    });
    expect(getB.status).toBe(404);
    const cancelB = await fetch(`${baseUrl}/api/v1/orders/${orderCode}/cancel`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userBToken}` },
    });
    expect(cancelB.status).toBe(404);
    const payB = await fetch(`${baseUrl}/api/v1/orders/${orderCode}/demo-pay`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userBToken}` },
    });
    expect(payB.status).toBe(404);

    // Concurrent cancel vs demo-pay stays consistent
    const [payRes, cancelRes] = await Promise.all([
      fetch(`${baseUrl}/api/v1/orders/${orderCode}/demo-pay`, {
        method: 'POST',
        headers: { authorization: `Bearer ${userAToken}` },
      }),
      fetch(`${baseUrl}/api/v1/orders/${orderCode}/cancel`, {
        method: 'POST',
        headers: { authorization: `Bearer ${userAToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ reason: 'Changed mind' }),
      }),
    ]);

    expect(cancelRes.status).toBe(200);
    // demo-pay either won first (200) before cancel voided it, or lost after cancel (409)
    expect([200, 409]).toContain(payRes.status);

    const afterRes = await fetch(`${baseUrl}/api/v1/orders/${orderCode}`, {
      headers: { authorization: `Bearer ${userAToken}` },
    });
    const afterOrder = ((await afterRes.json()) as { data: OrderPayload }).data;
    expect(afterOrder.status).toBe('CANCELLED');
    expect(afterOrder.paymentStatus).toBe('VOID');
    expect((await getInventoryRow(productId)).stock).toBe(5); // restored once
    expect(await getLogCount(productId, 'ORDER_CANCEL_RESTORE')).toBe(1);

    // Repeat cancel -> 409, no double restore
    const repeatCancel = await fetch(`${baseUrl}/api/v1/orders/${orderCode}/cancel`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userAToken}` },
    });
    expect(repeatCancel.status).toBe(409);
    expect((await getInventoryRow(productId)).stock).toBe(5);
    expect(await getLogCount(productId, 'ORDER_CANCEL_RESTORE')).toBe(1);

    // Repeat demo-pay on cancelled -> 409
    const repeatPay = await fetch(`${baseUrl}/api/v1/orders/${orderCode}/demo-pay`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userAToken}` },
    });
    expect(repeatPay.status).toBe(409);
  });

  it('rejects demo-pay on COD orders and supports BIGINT UNSIGNED product IDs >= 2^63', async () => {
    const highProdId = await createProductRow({
      sku: '__CP11_HIGH_ID',
      slug: '__cp11-high-id',
      price: '500000',
      stock: 3,
      explicitId: HIGH_PRODUCT_ID,
    });

    await fetch(`${baseUrl}/api/v1/cart`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${userAToken}` },
    });
    await addToCart(userAToken, highProdId, 1);

    const created = await checkout(userAToken, 'cp11-high-id-order', {
      shippingName: 'High ID User',
      shippingPhone: '0900000001',
      shippingAddress: 'High ID Addr',
      paymentMethod: 'COD',
    });
    expect(created.status).toBe(201);
    expect(created.json.data!.items![0].productId).toBe(HIGH_PRODUCT_ID);

    // COD cannot use demo-pay
    const codPay = await fetch(`${baseUrl}/api/v1/orders/${created.json.data!.orderCode}/demo-pay`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userAToken}` },
    });
    expect(codPay.status).toBe(400);

    // Cancel restores high-ID product stock cleanly
    const cancelRes = await fetch(`${baseUrl}/api/v1/orders/${created.json.data!.orderCode}/cancel`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userAToken}` },
    });
    expect(cancelRes.status).toBe(200);
    expect((await getInventoryRow(highProdId)).stock).toBe(3);
  });

  it('rolls back order, items, history, first deduction, and preserves cart when second item inventory_logs insert fails', async () => {
    const triggerName = 'trg_cp11_fail_second_log';
    const triggerState: { verifiedContainerId: string | undefined; triggerCreated: boolean } = {
      verifiedContainerId: undefined,
      triggerCreated: false,
    };

    const prod1 = await createProductRow({
      sku: '__CP11_TRIG_1',
      slug: '__cp11-trig-1',
      price: '1200000',
      stock: 8,
      reserved: 2,
    });
    const prod2 = await createProductRow({
      sku: '__CP11_TRIG_2',
      slug: '__cp11-trig-2',
      price: '1500000',
      stock: 7,
      reserved: 1,
    });

    // Determine which product is processed second (checkout locks/deducts ascending by productId).
    const [, secondProdId] = [prod1, prod2].sort((a, b) => (BigInt(a) < BigInt(b) ? -1 : 1));
    const invRows = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT CAST(id AS CHAR) AS id
      FROM inventory
      WHERE product_id = CAST(CAST(${secondProdId} AS CHAR) AS UNSIGNED)
      LIMIT 1
    `;
    const secondInventoryId = invRows[0].id;

    await fetch(`${baseUrl}/api/v1/cart`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${userAToken}` },
    });
    await addToCart(userAToken, prod1, 2);
    await addToCart(userAToken, prod2, 1);

    const beforeOrders = await prisma.$queryRaw<Array<{ cnt: bigint | number | string }>>`
      SELECT COUNT(*) AS cnt FROM orders WHERE user_id = CAST(CAST(${userAId} AS CHAR) AS UNSIGNED)
    `;
    const beforeItems = await prisma.$queryRaw<Array<{ cnt: bigint | number | string }>>`
      SELECT COUNT(*) AS cnt
      FROM order_items oi
      INNER JOIN orders o ON o.id = oi.order_id
      WHERE o.user_id = CAST(CAST(${userAId} AS CHAR) AS UNSIGNED)
    `;
    const beforeHistory = await prisma.$queryRaw<Array<{ cnt: bigint | number | string }>>`
      SELECT COUNT(*) AS cnt
      FROM order_status_history h
      INNER JOIN orders o ON o.id = h.order_id
      WHERE o.user_id = CAST(CAST(${userAId} AS CHAR) AS UNSIGNED)
    `;

    try {
      const verified = resolveVerifiedInventoryFixture();
      triggerState.verifiedContainerId = verified.containerId;

      await execRootSql(
        triggerState.verifiedContainerId,
        [
          `DROP TRIGGER IF EXISTS ${triggerName};`,
          'DELIMITER //',
          `CREATE TRIGGER ${triggerName}`,
          'BEFORE INSERT ON inventory_logs',
          'FOR EACH ROW',
          'BEGIN',
          `  IF NEW.inventory_id = ${secondInventoryId} AND NEW.reason = 'ORDER_DEDUCT' THEN`,
          "    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Forced cp11 second item log failure';",
          '  END IF;',
          'END//',
          'DELIMITER ;',
        ].join('\n'),
      );
      triggerState.triggerCreated = true;

      const failedCheckout = await checkout(userAToken, 'cp11-rb-trigger-2nd', {
        shippingName: 'Rollback User',
        shippingPhone: '0900000001',
        shippingAddress: 'Rollback Addr',
        paymentMethod: 'COD',
      });
      expect(failedCheckout.status).toBe(500);
    } finally {
      await dropTriggerIfCreated(triggerState, triggerName);
    }

    const afterOrders = await prisma.$queryRaw<Array<{ cnt: bigint | number | string }>>`
      SELECT COUNT(*) AS cnt FROM orders WHERE user_id = CAST(CAST(${userAId} AS CHAR) AS UNSIGNED)
    `;
    const afterItems = await prisma.$queryRaw<Array<{ cnt: bigint | number | string }>>`
      SELECT COUNT(*) AS cnt
      FROM order_items oi
      INNER JOIN orders o ON o.id = oi.order_id
      WHERE o.user_id = CAST(CAST(${userAId} AS CHAR) AS UNSIGNED)
    `;
    const afterHistory = await prisma.$queryRaw<Array<{ cnt: bigint | number | string }>>`
      SELECT COUNT(*) AS cnt
      FROM order_status_history h
      INNER JOIN orders o ON o.id = h.order_id
      WHERE o.user_id = CAST(CAST(${userAId} AS CHAR) AS UNSIGNED)
    `;

    expect(Number(afterOrders[0].cnt)).toBe(Number(beforeOrders[0].cnt));
    expect(Number(afterItems[0].cnt)).toBe(Number(beforeItems[0].cnt));
    expect(Number(afterHistory[0].cnt)).toBe(Number(beforeHistory[0].cnt));
    expect(await getLogCount(prod1)).toBe(0);
    expect(await getLogCount(prod2)).toBe(0);

    const inv1 = await getInventoryRow(prod1);
    const inv2 = await getInventoryRow(prod2);
    expect(inv1).toEqual({ stock: 8, reserved: 2 });
    expect(inv2).toEqual({ stock: 7, reserved: 1 });
    expect(await getCartCount(userAId)).toBe(2);
  });

  it('returns 409 and preserves cart, order count, and stock when available stock drops after adding to cart', async () => {
    const productId = await createProductRow({
      sku: '__CP11_STOCK_DROP',
      slug: '__cp11-stock-drop',
      price: '1500000',
      stock: 5,
      reserved: 0,
    });

    await fetch(`${baseUrl}/api/v1/cart`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${userAToken}` },
    });
    await addToCart(userAToken, productId, 3);

    // Reserve 3 units so available drops to 2 (< 3 in cart).
    await prisma.$executeRaw`
      UPDATE inventory
      SET reserved_quantity = 3
      WHERE product_id = CAST(CAST(${productId} AS CHAR) AS UNSIGNED)
    `;

    const res = await checkout(userAToken, 'cp11-stock-drop-key', {
      shippingName: 'User A',
      shippingPhone: '0900000001',
      shippingAddress: 'Addr A',
      paymentMethod: 'COD',
    });

    expect(res.status).toBe(409);
    expect(res.json.error?.code).toBe('INSUFFICIENT_STOCK');

    const orderRows = await prisma.$queryRaw<Array<{ cnt: bigint | number | string }>>`
      SELECT COUNT(*) AS cnt
      FROM orders
      WHERE user_id = CAST(CAST(${userAId} AS CHAR) AS UNSIGNED)
        AND idempotency_key = 'cp11-stock-drop-key'
    `;
    expect(Number(orderRows[0].cnt)).toBe(0);
    expect(await getInventoryRow(productId)).toEqual({ stock: 5, reserved: 3 });
    expect(await getLogCount(productId, 'ORDER_DEDUCT')).toBe(0);
    expect(await getCartCount(userAId)).toBe(1);
  });
});
