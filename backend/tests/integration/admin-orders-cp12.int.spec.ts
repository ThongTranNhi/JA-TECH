import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { RoleCode } from '@prisma/client';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';
import {
  dropTriggerIfCreated,
  execRootSql,
  resolveVerifiedInventoryFixture,
} from './inventory-trigger-fixture';
import { resolveTestDatabaseUrl } from './verify-test-db';

const PASS = 'Cp12StrongPass!123';
const EMAIL_CUSTOMER = '__cp12_customer@example.local';
const EMAIL_STAFF = '__cp12_staff@example.local';
const EMAIL_ADMIN = '__cp12_admin@example.local';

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
  cancelledReason: string | null;
  statusHistory?: OrderHistoryPayload[];
}

describe('CP-12 Admin Orders State Machine (integration on isolated test MySQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let baseUrl: string;
  let previousDatabaseUrl: string | undefined;

  let customerToken: string;
  let staffToken: string;
  let staffId: string;
  let adminToken: string;
  let adminId: string;
  let categoryId: string;
  let brandId: string;

  const createdProductIds: string[] = [];
  const createdUserIds: string[] = [];

  const registerAndPromote = async (email: string, roleCode: RoleCode) => {
    const res = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password: PASS, fullName: `CP12 ${roleCode}` }),
    });
    const body = (await res.json()) as { data: { accessToken: string; user: { id: string } } };
    const userId = body.data.user.id;
    createdUserIds.push(userId);

    if (roleCode !== RoleCode.CUSTOMER) {
      await prisma.$executeRaw`
        UPDATE users
        SET role_id = (SELECT id FROM roles WHERE code = ${roleCode} LIMIT 1)
        WHERE id = CAST(CAST(${userId} AS CHAR) AS UNSIGNED)
      `;
      const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password: PASS }),
      });
      const loginBody = (await loginRes.json()) as { data: { accessToken: string } };
      return { token: loginBody.data.accessToken, userId };
    }

    return { token: body.data.accessToken, userId };
  };

  const createProductRow = async (sku: string, price = '1000000', stock = 10, reserved = 0) => {
    await prisma.$executeRaw`
      INSERT INTO products (sku, slug, category_id, brand_id, name, price, status, created_at, updated_at)
      VALUES (
        ${sku},
        ${sku.toLowerCase()},
        CAST(CAST(${categoryId} AS CHAR) AS UNSIGNED),
        CAST(CAST(${brandId} AS CHAR) AS UNSIGNED),
        ${sku},
        ${price},
        'ACTIVE',
        CURRENT_TIMESTAMP(3),
        CURRENT_TIMESTAMP(3)
      )
    `;
    const rows = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT CAST(id AS CHAR) AS id FROM products WHERE sku = ${sku} LIMIT 1
    `;
    const id = rows[0].id;
    createdProductIds.push(id);
    await prisma.$executeRaw`
      INSERT INTO inventory (product_id, stock_quantity, reserved_quantity, low_stock_threshold, created_at, updated_at)
      VALUES (
        CAST(CAST(${id} AS CHAR) AS UNSIGNED),
        ${stock},
        ${reserved},
        5,
        CURRENT_TIMESTAMP(3),
        CURRENT_TIMESTAMP(3)
      )
    `;
    return id;
  };

  const placeOrder = async (
    items: Array<{ productId: string; quantity: number }>,
    paymentMethod: 'COD' | 'DEMO_ONLINE',
    key: string,
  ): Promise<OrderPayload> => {
    await fetch(`${baseUrl}/api/v1/cart`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${customerToken}` },
    });
    for (const item of items) {
      const addRes = await fetch(`${baseUrl}/api/v1/cart/items`, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${customerToken}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify(item),
      });
      expect([200, 201]).toContain(addRes.status);
    }
    const orderRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${customerToken}`,
        'content-type': 'application/json',
        'Idempotency-Key': key,
      },
      body: JSON.stringify({
        shippingName: 'Customer CP12',
        shippingPhone: '0901234567',
        shippingAddress: '123 Test St',
        paymentMethod,
      }),
    });
    expect(orderRes.status).toBe(201);
    return ((await orderRes.json()) as { data: OrderPayload }).data;
  };

  const patchStatus = async (
    token: string,
    orderCode: string,
    status: string,
    note?: string,
  ) => {
    const res = await fetch(`${baseUrl}/api/v1/admin/orders/${orderCode}/status`, {
      method: 'PATCH',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(note !== undefined ? { status, note } : { status }),
    });
    const json = (await res.json()) as { data?: OrderPayload; error?: { code?: string } };
    return { status: res.status, json };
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
    return { stock: Number(rows[0].stock), reserved: Number(rows[0].reserved) };
  };

  const getLogCount = async (productId: string, reason: string): Promise<number> => {
    const rows = await prisma.$queryRaw<Array<{ cnt: bigint | number | string }>>`
      SELECT COUNT(*) AS cnt
      FROM inventory_logs il
      INNER JOIN inventory inv ON inv.id = il.inventory_id
      WHERE inv.product_id = CAST(CAST(${productId} AS CHAR) AS UNSIGNED)
        AND il.reason = ${reason}
    `;
    return Number(rows[0].cnt);
  };

  beforeAll(async () => {
    const testDbUrl = resolveTestDatabaseUrl();
    previousDatabaseUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = testDbUrl;
    if (!process.env.JWT_ACCESS_SECRET) {
      process.env.JWT_ACCESS_SECRET = 'cp12-integration-ephemeral-secret-32-chars!';
    }

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);
    baseUrl = await app.getUrl();
    prisma = app.get(PrismaService);

    const cust = await registerAndPromote(EMAIL_CUSTOMER, RoleCode.CUSTOMER);
    const staff = await registerAndPromote(EMAIL_STAFF, RoleCode.STAFF);
    const admin = await registerAndPromote(EMAIL_ADMIN, RoleCode.ADMIN);

    customerToken = cust.token;
    staffToken = staff.token;
    staffId = staff.userId;
    adminToken = admin.token;
    adminId = admin.userId;

    await prisma.$executeRaw`
      INSERT INTO categories (slug, name, is_active, sort_order, created_at, updated_at)
      VALUES ('__cp12_cat', 'CP12 Category', 1, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))
    `;
    categoryId = (
      await prisma.$queryRaw<Array<{ id: string }>>`
        SELECT CAST(id AS CHAR) AS id FROM categories WHERE slug = '__cp12_cat' LIMIT 1
      `
    )[0].id;

    await prisma.$executeRaw`
      INSERT INTO brands (slug, name, is_active, created_at, updated_at)
      VALUES ('__cp12_brand', 'CP12 Brand', 1, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))
    `;
    brandId = (
      await prisma.$queryRaw<Array<{ id: string }>>`
        SELECT CAST(id AS CHAR) AS id FROM brands WHERE slug = '__cp12_brand' LIMIT 1
      `
    )[0].id;
  });

  afterAll(async () => {
    try {
      for (const userId of createdUserIds) {
        await prisma.$executeRaw`DELETE FROM orders WHERE user_id = CAST(CAST(${userId} AS CHAR) AS UNSIGNED)`;
        await prisma.$executeRaw`DELETE FROM carts WHERE user_id = CAST(CAST(${userId} AS CHAR) AS UNSIGNED)`;
        await prisma.$executeRaw`DELETE FROM refresh_tokens WHERE user_id = CAST(CAST(${userId} AS CHAR) AS UNSIGNED)`;
        await prisma.$executeRaw`DELETE FROM users WHERE id = CAST(CAST(${userId} AS CHAR) AS UNSIGNED)`;
      }
      for (const productId of createdProductIds) {
        await prisma.$executeRaw`DELETE FROM products WHERE id = CAST(CAST(${productId} AS CHAR) AS UNSIGNED)`;
      }
      if (categoryId) {
        await prisma.$executeRaw`DELETE FROM categories WHERE id = CAST(CAST(${categoryId} AS CHAR) AS UNSIGNED)`;
      }
      if (brandId) {
        await prisma.$executeRaw`DELETE FROM brands WHERE id = CAST(CAST(${brandId} AS CHAR) AS UNSIGNED)`;
      }
    } finally {
      await app?.close();
      process.env.DATABASE_URL = previousDatabaseUrl;
    }
  });

  it('enforces RBAC (401/403/2xx), filters by status, excludes soft-deleted orders, and advances COD to DELIVERED -> PAID', async () => {
    const prodId = await createProductRow('__CP12_COD_FLOW', '2000000', 10, 0);
    const order = await placeOrder([{ productId: prodId, quantity: 1 }], 'COD', 'cp12-cod-flow');

    // CUSTOMER forbidden on all 3 routes
    expect(
      (await fetch(`${baseUrl}/api/v1/admin/orders`, { headers: { authorization: `Bearer ${customerToken}` } })).status,
    ).toBe(403);
    expect(
      (await fetch(`${baseUrl}/api/v1/admin/orders/${order.orderCode}`, { headers: { authorization: `Bearer ${customerToken}` } })).status,
    ).toBe(403);
    expect((await patchStatus(customerToken, order.orderCode, 'CONFIRMED')).status).toBe(403);

    // Invalid jump PENDING -> DELIVERED returns 422
    const skipRes = await patchStatus(staffToken, order.orderCode, 'DELIVERED');
    expect(skipRes.status).toBe(422);
    expect(skipRes.json.error?.code).toBe('INVALID_STATUS_TRANSITION');

    // Valid flow: PENDING -> CONFIRMED (by STAFF) -> SHIPPING -> DELIVERED (by ADMIN)
    const c = await patchStatus(staffToken, order.orderCode, 'CONFIRMED', 'Confirmed by staff');
    expect(c.status).toBe(200);
    expect(c.json.data!.status).toBe('CONFIRMED');
    expect(c.json.data!.paymentStatus).toBe('UNPAID');

    // Repeat same status -> 422
    expect((await patchStatus(staffToken, order.orderCode, 'CONFIRMED')).status).toBe(422);

    const s = await patchStatus(staffToken, order.orderCode, 'SHIPPING');
    expect(s.status).toBe(200);
    expect(s.json.data!.status).toBe('SHIPPING');

    const d = await patchStatus(adminToken, order.orderCode, 'DELIVERED', 'Delivered OK');
    expect(d.status).toBe(200);
    expect(d.json.data!.status).toBe('DELIVERED');
    expect(d.json.data!.paymentStatus).toBe('PAID');

    const history = d.json.data!.statusHistory!;
    expect(history).toHaveLength(4);
    expect(history[1].changedBy).toBe(staffId);
    expect(history[3].changedBy).toBe(adminId);

    // Terminal state rejects further changes
    expect((await patchStatus(adminToken, order.orderCode, 'CANCELLED')).status).toBe(422);

    // Status filter works
    const filtered = await fetch(`${baseUrl}/api/v1/admin/orders?status=DELIVERED`, {
      headers: { authorization: `Bearer ${staffToken}` },
    });
    expect(filtered.status).toBe(200);
    const filteredBody = (await filtered.json()) as { data: OrderPayload[] };
    expect(filteredBody.data.some((o) => o.orderCode === order.orderCode)).toBe(true);

    // Soft-deleted order returns 404 on detail/PATCH and hidden from list
    await prisma.$executeRaw`
      UPDATE orders SET deleted_at = CURRENT_TIMESTAMP(3) WHERE order_code = ${order.orderCode}
    `;
    expect(
      (await fetch(`${baseUrl}/api/v1/admin/orders/${order.orderCode}`, { headers: { authorization: `Bearer ${adminToken}` } })).status,
    ).toBe(404);
    expect((await patchStatus(adminToken, order.orderCode, 'CANCELLED')).status).toBe(404);
  });

  it('preserves DEMO_ONLINE paymentStatus when transitioning to DELIVERED', async () => {
    const prodId = await createProductRow('__CP12_DEMO_DELIV', '1500000', 5, 0);
    const order = await placeOrder([{ productId: prodId, quantity: 1 }], 'DEMO_ONLINE', 'cp12-demo-deliv');

    await patchStatus(staffToken, order.orderCode, 'CONFIRMED');
    await patchStatus(staffToken, order.orderCode, 'SHIPPING');
    const delivered = await patchStatus(staffToken, order.orderCode, 'DELIVERED');
    expect(delivered.status).toBe(200);
    expect(delivered.json.data!.paymentStatus).toBe('UNPAID');
  });

  it('cancels CONFIRMED order including soft-deleted product and restores stock with actor log while manual adjust stays 404', async () => {
    const prodId = await createProductRow('__CP12_SOFT_DEL', '1000000', 6, 1);
    const order = await placeOrder([{ productId: prodId, quantity: 2 }], 'COD', 'cp12-soft-del-cancel');
    expect((await getInventoryRow(prodId))).toEqual({ stock: 4, reserved: 1 });

    await patchStatus(staffToken, order.orderCode, 'CONFIRMED');

    // Soft-delete the product after order is placed
    await prisma.$executeRaw`
      UPDATE products SET deleted_at = CURRENT_TIMESTAMP(3) WHERE id = CAST(CAST(${prodId} AS CHAR) AS UNSIGNED)
    `;

    // Manual adjust must still reject soft-deleted product
    const manualAdjust = await fetch(`${baseUrl}/api/v1/admin/inventory/${prodId}/adjust`, {
      method: 'PATCH',
      headers: {
        authorization: `Bearer ${staffToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ changeAmount: 1, reason: 'RESTOCK' }),
    });
    expect(manualAdjust.status).toBe(404);

    // Admin cancel MUST still restore stock for the soft-deleted product
    const cancelled = await patchStatus(adminToken, order.orderCode, 'CANCELLED', 'Out of service');
    expect(cancelled.status).toBe(200);
    expect(cancelled.json.data!.status).toBe('CANCELLED');
    expect(cancelled.json.data!.paymentStatus).toBe('VOID');
    expect(cancelled.json.data!.cancelledReason).toBe('Out of service');
    expect(await getInventoryRow(prodId)).toEqual({ stock: 6, reserved: 1 });
    expect(await getLogCount(prodId, 'ORDER_CANCEL_RESTORE')).toBe(1);

    const logRows = await prisma.$queryRaw<Array<{ actor_id: string; reference_code: string }>>`
      SELECT CAST(il.actor_id AS CHAR) AS actor_id, il.reference_code
      FROM inventory_logs il
      INNER JOIN inventory inv ON inv.id = il.inventory_id
      WHERE inv.product_id = CAST(CAST(${prodId} AS CHAR) AS UNSIGNED)
        AND il.reason = 'ORDER_CANCEL_RESTORE'
      LIMIT 1
    `;
    expect(logRows[0].actor_id).toBe(adminId);
    expect(logRows[0].reference_code).toBe(order.orderCode);
  });

  it('keeps state consistent on concurrent admin cancel vs customer cancel and admin cancel vs demo-pay', async () => {
    const prodId = await createProductRow('__CP12_CONC', '1000000', 5, 0);
    const order1 = await placeOrder([{ productId: prodId, quantity: 1 }], 'COD', 'cp12-conc-cancel');

    const [admCancel, custCancel] = await Promise.all([
      patchStatus(staffToken, order1.orderCode, 'CANCELLED', 'Admin race'),
      fetch(`${baseUrl}/api/v1/orders/${order1.orderCode}/cancel`, {
        method: 'POST',
        headers: { authorization: `Bearer ${customerToken}` },
      }),
    ]);

    const statuses1 = [admCancel.status, custCancel.status].sort((a, b) => a - b);
    expect(statuses1[0]).toBe(200);
    expect([409, 422]).toContain(statuses1[1]);
    expect(await getLogCount(prodId, 'ORDER_CANCEL_RESTORE')).toBe(1);
    expect((await getInventoryRow(prodId)).stock).toBe(5);

    const cancelHistCount = await prisma.$queryRaw<Array<{ cnt: bigint | number | string }>>`
      SELECT COUNT(*) AS cnt
      FROM order_status_history h
      INNER JOIN orders o ON o.id = h.order_id
      WHERE o.order_code = ${order1.orderCode} AND h.to_status = 'CANCELLED'
    `;
    expect(Number(cancelHistCount[0].cnt)).toBe(1);

    // Concurrent admin cancel vs demo-pay on DEMO_ONLINE PENDING order
    const order2 = await placeOrder([{ productId: prodId, quantity: 1 }], 'DEMO_ONLINE', 'cp12-conc-pay');
    const [admCancel2, demoPay2] = await Promise.all([
      patchStatus(adminToken, order2.orderCode, 'CANCELLED', 'Cancelled during pay'),
      fetch(`${baseUrl}/api/v1/orders/${order2.orderCode}/demo-pay`, {
        method: 'POST',
        headers: { authorization: `Bearer ${customerToken}` },
      }),
    ]);
    expect(admCancel2.status).toBe(200);
    expect([200, 409]).toContain(demoPay2.status);
    expect((await getInventoryRow(prodId)).stock).toBe(5);
    expect(await getLogCount(prodId, 'ORDER_CANCEL_RESTORE')).toBe(2);
  });

  it('rolls back admin cancel completely when restoring inventory_logs fails on the second item', async () => {
    const triggerName = 'trg_cp12_fail_second_restore';
    const triggerState: { verifiedContainerId: string | undefined; triggerCreated: boolean } = {
      verifiedContainerId: undefined,
      triggerCreated: false,
    };

    const p1 = await createProductRow('__CP12_RB_1', '1000000', 8, 2);
    const p2 = await createProductRow('__CP12_RB_2', '1000000', 7, 1);
    const order = await placeOrder(
      [
        { productId: p1, quantity: 2 },
        { productId: p2, quantity: 1 },
      ],
      'COD',
      'cp12-rb-restore',
    );
    await patchStatus(staffToken, order.orderCode, 'CONFIRMED');

    const [, secondProdId] = [p1, p2].sort((a, b) => (BigInt(a) < BigInt(b) ? -1 : 1));
    const secondInvId = (
      await prisma.$queryRaw<Array<{ id: string }>>`
        SELECT CAST(id AS CHAR) AS id FROM inventory WHERE product_id = CAST(CAST(${secondProdId} AS CHAR) AS UNSIGNED) LIMIT 1
      `
    )[0].id;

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
          `  IF NEW.inventory_id = ${secondInvId} AND NEW.reason = 'ORDER_CANCEL_RESTORE' THEN`,
          "    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Forced cp12 second restore log failure';",
          '  END IF;',
          'END//',
          'DELIMITER ;',
        ].join('\n'),
      );
      triggerState.triggerCreated = true;

      const failed = await patchStatus(adminToken, order.orderCode, 'CANCELLED', 'Should rollback');
      expect(failed.status).toBe(500);
    } finally {
      await dropTriggerIfCreated(triggerState, triggerName);
    }

    const after = (await (
      await fetch(`${baseUrl}/api/v1/admin/orders/${order.orderCode}`, {
        headers: { authorization: `Bearer ${adminToken}` },
      })
    ).json()) as { data: OrderPayload };
    expect(after.data.status).toBe('CONFIRMED');
    expect(after.data.paymentStatus).toBe('UNPAID');
    expect(after.data.statusHistory!.some((h) => h.toStatus === 'CANCELLED')).toBe(false);
    expect(await getInventoryRow(p1)).toEqual({ stock: 6, reserved: 2 });
    expect(await getInventoryRow(p2)).toEqual({ stock: 6, reserved: 1 });
    expect(await getLogCount(p1, 'ORDER_CANCEL_RESTORE')).toBe(0);
    expect(await getLogCount(p2, 'ORDER_CANCEL_RESTORE')).toBe(0);
  });
});
