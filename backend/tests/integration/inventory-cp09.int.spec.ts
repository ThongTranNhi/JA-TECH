import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { MAX_UNSIGNED_INT } from '../../src/modules/inventory/dto/adjust-inventory.dto';
import { InventoryService } from '../../src/modules/inventory/inventory.service';
import { PrismaService } from '../../src/prisma/prisma.service';
import {
  dropTriggerIfCreated,
  execRootSql,
  resolveVerifiedInventoryFixture,
} from './inventory-trigger-fixture';

const PASS = 'Cp09StrongPass!123';
const EMAIL_CUSTOMER = '__cp09_customer@example.local';
const EMAIL_STAFF = '__cp09_staff@example.local';
const EMAIL_ADMIN = '__cp09_admin@example.local';
const HIGH_PRODUCT_ID = '9223372036854775810'; // >= 2^63 (avoids colliding with CP-08's 2^63 fixture and leaves AUTO_INCREMENT headroom)
const FAIL_TRIGGER_NAME = 'trg_cp09_fail_log_insert';

describe('CP-09 Inventory Management (integration on isolated test MySQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let inventoryService: InventoryService;
  let baseUrl: string;
  let previousDatabaseUrl: string | undefined;
  const fixtureState: { verifiedContainerId: string | undefined; triggerCreated: boolean } = {
    verifiedContainerId: undefined,
    triggerCreated: false,
  };

  let customerToken: string;
  let staffToken: string;
  let staffId: string;
  let adminToken: string;
  let categoryId: string;
  let brandId: string;

  const createdProductIds: string[] = [];

  const registerUser = async (email: string) => {
    const res = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password: PASS, fullName: 'CP09 User' }),
    });
    const body = (await res.json()) as { data: { accessToken: string; user: { id: string } } };
    return body.data;
  };

  const createProductRow = async (opts: {
    sku: string;
    slug: string;
    status?: 'DRAFT' | 'ACTIVE' | 'INACTIVE';
    deleted?: boolean;
    withInventory?: boolean;
    stock?: number;
    reserved?: number;
    threshold?: number;
    explicitId?: string;
  }): Promise<string> => {
    if (opts.explicitId) {
      await prisma.$executeRaw`
        INSERT INTO products (id, sku, slug, category_id, brand_id, name, price, status, deleted_at, created_at, updated_at)
        VALUES (
          CAST(CAST(${opts.explicitId} AS CHAR) AS UNSIGNED),
          ${opts.sku},
          ${opts.slug},
          CAST(CAST(${categoryId} AS CHAR) AS UNSIGNED),
          CAST(CAST(${brandId} AS CHAR) AS UNSIGNED),
          ${opts.sku},
          1500000,
          ${opts.status ?? 'ACTIVE'},
          ${opts.deleted ? new Date() : null},
          CURRENT_TIMESTAMP(3),
          CURRENT_TIMESTAMP(3)
        )
      `;
      if (opts.withInventory !== false) {
        await prisma.$executeRaw`
          INSERT INTO inventory (product_id, stock_quantity, reserved_quantity, low_stock_threshold, created_at, updated_at)
          VALUES (
            CAST(CAST(${opts.explicitId} AS CHAR) AS UNSIGNED),
            ${opts.stock ?? 0},
            ${opts.reserved ?? 0},
            ${opts.threshold ?? 5},
            CURRENT_TIMESTAMP(3),
            CURRENT_TIMESTAMP(3)
          )
        `;
      }
      createdProductIds.push(opts.explicitId);
      return opts.explicitId;
    }

    await prisma.$executeRaw`
      INSERT INTO products (sku, slug, category_id, brand_id, name, price, status, deleted_at, created_at, updated_at)
      VALUES (
        ${opts.sku},
        ${opts.slug},
        CAST(CAST(${categoryId} AS CHAR) AS UNSIGNED),
        CAST(CAST(${brandId} AS CHAR) AS UNSIGNED),
        ${opts.sku},
        1500000,
        ${opts.status ?? 'ACTIVE'},
        ${opts.deleted ? new Date() : null},
        CURRENT_TIMESTAMP(3),
        CURRENT_TIMESTAMP(3)
      )
    `;
    const rows = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT CAST(id AS CHAR) AS id FROM products WHERE sku = ${opts.sku} LIMIT 1
    `;
    const id = rows[0].id;
    createdProductIds.push(id);

    if (opts.withInventory !== false) {
      await prisma.$executeRaw`
        INSERT INTO inventory (product_id, stock_quantity, reserved_quantity, low_stock_threshold, created_at, updated_at)
        VALUES (
          CAST(CAST(${id} AS CHAR) AS UNSIGNED),
          ${opts.stock ?? 0},
          ${opts.reserved ?? 0},
          ${opts.threshold ?? 5},
          CURRENT_TIMESTAMP(3),
          CURRENT_TIMESTAMP(3)
        )
      `;
    }
    return id;
  };

  beforeAll(async () => {
    const fixture = resolveVerifiedInventoryFixture();
    fixtureState.verifiedContainerId = fixture.containerId;
    previousDatabaseUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = fixture.databaseUrl;
    if (!process.env.JWT_ACCESS_SECRET) {
      process.env.JWT_ACCESS_SECRET = 'cp09-integration-ephemeral-secret-32-chars!';
    }

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);
    baseUrl = await app.getUrl();
    prisma = app.get(PrismaService);
    inventoryService = app.get(InventoryService);

    const customer = await registerUser(EMAIL_CUSTOMER);
    const staff = await registerUser(EMAIL_STAFF);
    const admin = await registerUser(EMAIL_ADMIN);

    customerToken = customer.accessToken;
    staffToken = staff.accessToken;
    staffId = staff.user.id;
    adminToken = admin.accessToken;

    await prisma.$executeRaw`UPDATE users SET role_id = (SELECT id FROM roles WHERE code = 'STAFF') WHERE id = CAST(CAST(${staff.user.id} AS CHAR) AS UNSIGNED)`;
    await prisma.$executeRaw`UPDATE users SET role_id = (SELECT id FROM roles WHERE code = 'ADMIN') WHERE id = CAST(CAST(${admin.user.id} AS CHAR) AS UNSIGNED)`;

    const catRes = await prisma.$queryRaw<Array<{ id: string }>>`SELECT CAST(id AS CHAR) AS id FROM categories WHERE slug = 'cpu' LIMIT 1`;
    const brandRes = await prisma.$queryRaw<Array<{ id: string }>>`SELECT CAST(id AS CHAR) AS id FROM brands WHERE slug = 'amd' LIMIT 1`;
    categoryId = catRes[0].id;
    brandId = brandRes[0].id;
  });

  afterAll(async () => {
    try {
      await dropTriggerIfCreated(fixtureState, FAIL_TRIGGER_NAME);
    } catch {
      // Ignore cleanup errors if container is already stopping
    }
    try {
      if (prisma) {
        for (const id of createdProductIds) {
          await prisma.$executeRaw`DELETE FROM products WHERE id = CAST(CAST(${id} AS CHAR) AS UNSIGNED)`;
        }
        await prisma.$executeRaw`
          DELETE FROM users WHERE email IN (${EMAIL_CUSTOMER}, ${EMAIL_STAFF}, ${EMAIL_ADMIN})
        `;
      }
    } finally {
      if (app) {
        await app.close();
      }
      if (previousDatabaseUrl === undefined) {
        delete process.env.DATABASE_URL;
      } else {
        process.env.DATABASE_URL = previousDatabaseUrl;
      }
    }
  });

  it('enforces 401/403/200 RBAC across all three inventory routes', async () => {
    const productId = await createProductRow({ sku: 'CP09-RBAC', slug: 'cp09-rbac', stock: 5 });

    for (const [method, path] of [
      ['GET', '/api/v1/admin/inventory'],
      ['GET', `/api/v1/admin/inventory/${productId}/logs`],
      ['PATCH', `/api/v1/admin/inventory/${productId}/adjust`],
    ] as const) {
      const noAuth = await fetch(`${baseUrl}${path}`, { method });
      await noAuth.text();
      expect(noAuth.status).toBe(401);

      const cust = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          authorization: `Bearer ${customerToken}`,
          'content-type': 'application/json',
        },
        body: method === 'PATCH' ? JSON.stringify({ changeAmount: 1, reason: 'RESTOCK' }) : undefined,
      });
      await cust.text();
      expect(cust.status).toBe(403);
    }

    const staffList = await fetch(`${baseUrl}/api/v1/admin/inventory`, {
      headers: { authorization: `Bearer ${staffToken}` },
    });
    expect(staffList.status).toBe(200);

    const adminList = await fetch(`${baseUrl}/api/v1/admin/inventory`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(adminList.status).toBe(200);
  });

  it('restocks +10 then adjusts -3, records 2 logs DESC, and reflects updated stock in public catalog', async () => {
    const productId = await createProductRow({
      sku: 'CP09-FLOW',
      slug: 'cp09-flow',
      status: 'ACTIVE',
      stock: 0,
      reserved: 0,
      threshold: 5,
    });

    const emptyLogs = await fetch(`${baseUrl}/api/v1/admin/inventory/${productId}/logs`, {
      headers: { authorization: `Bearer ${staffToken}` },
    });
    const emptyLogsBody = (await emptyLogs.json()) as { data: unknown[]; meta: { total: number } };
    expect(emptyLogs.status).toBe(200);
    expect(emptyLogsBody.data).toEqual([]);
    expect(emptyLogsBody.meta.total).toBe(0);

    const res1 = await fetch(`${baseUrl}/api/v1/admin/inventory/${productId}/adjust`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ changeAmount: 10, reason: 'RESTOCK', note: '📦'.repeat(255) }),
    });
    const body1 = (await res1.json()) as { data: { stockQuantity: number; availableQuantity: number; productId: string } };
    expect(res1.status).toBe(200);
    expect(body1.data.productId).toBe(productId);
    expect(body1.data.stockQuantity).toBe(10);
    expect(body1.data.availableQuantity).toBe(10);

    const res2 = await fetch(`${baseUrl}/api/v1/admin/inventory/${productId}/adjust`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ changeAmount: -3, reason: 'ADJUSTMENT', note: 'Damaged units' }),
    });
    const body2 = (await res2.json()) as { data: { stockQuantity: number; availableQuantity: number } };
    expect(res2.status).toBe(200);
    expect(body2.data.stockQuantity).toBe(7);
    expect(body2.data.availableQuantity).toBe(7);

    // Verify logs ordered createdAt DESC, id DESC
    const logsRes = await fetch(`${baseUrl}/api/v1/admin/inventory/${productId}/logs?page=1&pageSize=10`, {
      headers: { authorization: `Bearer ${staffToken}` },
    });
    const logsBody = (await logsRes.json()) as {
      data: Array<{ id: string; changeAmount: number; reason: string; actorId: string; note: string }>;
      meta: { total: number; totalPages: number };
    };
    expect(logsRes.status).toBe(200);
    expect(logsBody.meta.total).toBe(2);
    expect(logsBody.data[0].changeAmount).toBe(-3);
    expect(logsBody.data[0].reason).toBe('ADJUSTMENT');
    expect(logsBody.data[0].note).toBe('Damaged units');
    expect(logsBody.data[1].changeAmount).toBe(10);
    expect(logsBody.data[1].reason).toBe('RESTOCK');
    expect(logsBody.data[1].actorId).toBe(staffId);
    expect(Array.from(logsBody.data[1].note)).toHaveLength(255);

    // Verify public catalog reflects the updated stock
    const catalogRes = await fetch(`${baseUrl}/api/v1/products/cp09-flow`);
    const catalogBody = (await catalogRes.json()) as {
      data: { stockQuantity: number; availableQuantity: number; inStock: boolean };
    };
    expect(catalogRes.status).toBe(200);
    expect(catalogBody.data.stockQuantity).toBe(7);
    expect(catalogBody.data.availableQuantity).toBe(7);
    expect(catalogBody.data.inStock).toBe(true);
  });

  it('enforces reservedQuantity, lowStock threshold boundaries, DRAFT/INACTIVE visibility, and soft-delete/missing 404s', async () => {
    const exactThresholdId = await createProductRow({
      sku: 'CP09-LOW-EQ',
      slug: 'cp09-low-eq',
      status: 'DRAFT',
      stock: 8,
      reserved: 3, // available = 5 === threshold
      threshold: 5,
    });
    const aboveThresholdId = await createProductRow({
      sku: 'CP09-HIGH',
      slug: 'cp09-high',
      status: 'INACTIVE',
      stock: 9,
      reserved: 3, // available = 6 > threshold
      threshold: 5,
    });
    const deletedId = await createProductRow({
      sku: 'CP09-DEL',
      slug: 'cp09-del',
      deleted: true,
      stock: 1,
      threshold: 5,
    });
    const missingInvId = await createProductRow({
      sku: 'CP09-NOINV',
      slug: 'cp09-noinv',
      withInventory: false,
    });

    // Cannot reduce stock below reservedQuantity (3)
    const belowReserved = await fetch(`${baseUrl}/api/v1/admin/inventory/${exactThresholdId}/adjust`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ changeAmount: -6, reason: 'ADJUSTMENT' }),
    });
    expect(belowReserved.status).toBe(409);

    // Reducing to exact reservedQuantity (3) succeeds and keeps reservedQuantity intact
    const toReserved = await fetch(`${baseUrl}/api/v1/admin/inventory/${exactThresholdId}/adjust`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ changeAmount: -5, reason: 'ADJUSTMENT' }),
    });
    const toReservedBody = (await toReserved.json()) as {
      data: { stockQuantity: number; reservedQuantity: number; availableQuantity: number };
    };
    expect(toReserved.status).toBe(200);
    expect(toReservedBody.data.stockQuantity).toBe(3);
    expect(toReservedBody.data.reservedQuantity).toBe(3);
    expect(toReservedBody.data.availableQuantity).toBe(0);

    // Restore back to 8 for lowStock exact-threshold check
    await fetch(`${baseUrl}/api/v1/admin/inventory/${exactThresholdId}/adjust`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ changeAmount: 5, reason: 'RESTOCK' }),
    });

    // Check lowStock=true includes DRAFT exact-threshold item, excludes INACTIVE above-threshold and deleted
    const lowRes = await fetch(`${baseUrl}/api/v1/admin/inventory?lowStock=true&page=1&pageSize=100`, {
      headers: { authorization: `Bearer ${staffToken}` },
    });
    const lowBody = (await lowRes.json()) as {
      data: Array<{ productId: string; availableQuantity: number; lowStockThreshold: number }>;
      meta: { total: number };
    };
    expect(lowRes.status).toBe(200);
    expect(lowBody.data.length).toBe(lowBody.meta.total);
    const lowIds = lowBody.data.map((i) => i.productId);
    expect(lowIds).toContain(exactThresholdId);
    expect(lowIds).not.toContain(aboveThresholdId);
    expect(lowIds).not.toContain(deletedId);

    const highRes = await fetch(`${baseUrl}/api/v1/admin/inventory?lowStock=false&page=1&pageSize=100`, {
      headers: { authorization: `Bearer ${staffToken}` },
    });
    const highBody = (await highRes.json()) as {
      data: Array<{ productId: string }>;
      meta: { total: number };
    };
    expect(highRes.status).toBe(200);
    expect(highBody.data.length).toBe(highBody.meta.total);
    const highIds = highBody.data.map((i) => i.productId);
    expect(highIds).toContain(aboveThresholdId);
    expect(highIds).not.toContain(exactThresholdId);
    expect(highIds).not.toContain(deletedId);

    // 404 for deleted product, missing inventory row, and non-existent valid ID
    for (const badId of [deletedId, missingInvId, '999999999999']) {
      const l = await fetch(`${baseUrl}/api/v1/admin/inventory/${badId}/logs`, {
        headers: { authorization: `Bearer ${staffToken}` },
      });
      await l.text();
      expect(l.status).toBe(404);

      const a = await fetch(`${baseUrl}/api/v1/admin/inventory/${badId}/adjust`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ changeAmount: 1, reason: 'RESTOCK' }),
      });
      await a.text();
      expect(a.status).toBe(404);
    }
  });

  it('rejects invalid payloads (400) and INT UNSIGNED overflow (409)', async () => {
    const productId = await createProductRow({
      sku: 'CP09-BOUNDS',
      slug: 'cp09-bounds',
      stock: MAX_UNSIGNED_INT,
      threshold: 5,
    });

    const badPayloads = [
      { changeAmount: 0, reason: 'ADJUSTMENT' },
      { changeAmount: -5, reason: 'RESTOCK' },
      { changeAmount: 1, reason: 'ORDER_DEDUCT' },
      { changeAmount: 1, reason: 'ORDER_CANCEL_RESTORE' },
      { changeAmount: 1.25, reason: 'RESTOCK' },
      { changeAmount: 1, reason: 'RESTOCK', note: '📦'.repeat(256) },
    ];
    for (const payload of badPayloads) {
      const res = await fetch(`${baseUrl}/api/v1/admin/inventory/${productId}/adjust`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      await res.text();
      expect(res.status).toBe(400);
    }

    const overflow = await fetch(`${baseUrl}/api/v1/admin/inventory/${productId}/adjust`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ changeAmount: 1, reason: 'RESTOCK' }),
    });
    expect(overflow.status).toBe(409);
  });

  it('allows only one concurrent deduction when stock is only enough for one (200 vs 409, 1 log)', async () => {
    const productId = await createProductRow({
      sku: 'CP09-RACE',
      slug: 'cp09-race',
      stock: 5,
      reserved: 2, // available = 3
    });

    const [r1, r2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/admin/inventory/${productId}/adjust`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ changeAmount: -3, reason: 'ADJUSTMENT', note: 'Race 1' }),
      }),
      fetch(`${baseUrl}/api/v1/admin/inventory/${productId}/adjust`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ changeAmount: -3, reason: 'ADJUSTMENT', note: 'Race 2' }),
      }),
    ]);

    expect([r1.status, r2.status].sort((a, b) => a - b)).toEqual([200, 409]);

    const invRows = await prisma.$queryRaw<Array<{ stock_quantity: number; reserved_quantity: number }>>`
      SELECT stock_quantity, reserved_quantity FROM inventory WHERE product_id = CAST(CAST(${productId} AS CHAR) AS UNSIGNED)
    `;
    expect(Number(invRows[0].stock_quantity)).toBe(2);
    expect(Number(invRows[0].reserved_quantity)).toBe(2);

    const logCount = await prisma.$queryRaw<Array<{ total: bigint }>>`
      SELECT COUNT(*) AS total
      FROM inventory_logs l
      INNER JOIN inventory i ON i.id = l.inventory_id
      WHERE i.product_id = CAST(CAST(${productId} AS CHAR) AS UNSIGNED)
    `;
    expect(Number(logCount[0].total)).toBe(1);
  });

  it('rolls back stock update when inventory_logs insert fails and when caller transaction rolls back', async () => {
    const productId = await createProductRow({
      sku: 'CP09-ROLLBACK',
      slug: 'cp09-rollback',
      stock: 10,
      reserved: 0,
    });

    // 1. Trigger forces failure when inserting inventory_logs with a marker note
    await execRootSql(
      fixtureState.verifiedContainerId,
      `
      DELIMITER //
      CREATE TRIGGER ${FAIL_TRIGGER_NAME}
      BEFORE INSERT ON inventory_logs
      FOR EACH ROW
      BEGIN
        IF NEW.note = '__FAIL_LOG__' THEN
          SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Forced inventory_logs failure';
        END IF;
      END //
      DELIMITER ;
    `,
    );
    fixtureState.triggerCreated = true;

    try {
      const failRes = await fetch(`${baseUrl}/api/v1/admin/inventory/${productId}/adjust`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ changeAmount: -4, reason: 'ADJUSTMENT', note: '__FAIL_LOG__' }),
      });
      await failRes.text();
      expect(failRes.status).toBe(500);
    } finally {
      await dropTriggerIfCreated(fixtureState, FAIL_TRIGGER_NAME);
    }

    const afterTrigger = await prisma.$queryRaw<Array<{ stock_quantity: number }>>`
      SELECT stock_quantity FROM inventory WHERE product_id = CAST(CAST(${productId} AS CHAR) AS UNSIGNED)
    `;
    expect(Number(afterTrigger[0].stock_quantity)).toBe(10);

    // 2. Caller rollback after deductStockAtomic leaves stock and logs untouched
    await expect(
      prisma.$transaction(async (tx) => {
        await inventoryService.deductStockAtomic(tx, {
          productId,
          quantity: 4,
          actorId: staffId,
          referenceCode: 'ORD-ROLLBACK',
        });
        throw new Error('Caller aborted checkout');
      }),
    ).rejects.toThrow('Caller aborted checkout');

    const afterCallerRollback = await prisma.$queryRaw<Array<{ stock_quantity: number }>>`
      SELECT stock_quantity FROM inventory WHERE product_id = CAST(CAST(${productId} AS CHAR) AS UNSIGNED)
    `;
    expect(Number(afterCallerRollback[0].stock_quantity)).toBe(10);

    const logCount = await prisma.$queryRaw<Array<{ total: bigint }>>`
      SELECT COUNT(*) AS total
      FROM inventory_logs l
      INNER JOIN inventory i ON i.id = l.inventory_id
      WHERE i.product_id = CAST(CAST(${productId} AS CHAR) AS UNSIGNED)
    `;
    expect(Number(logCount[0].total)).toBe(0);

    // 3. Committed deductStockAtomic + restoreStockAtomic record ORDER_DEDUCT and ORDER_CANCEL_RESTORE
    await prisma.$transaction(async (tx) => {
      await inventoryService.deductStockAtomic(tx, {
        productId,
        quantity: 3,
        actorId: staffId,
        referenceCode: 'ORD-2026-001',
      });
      await inventoryService.restoreStockAtomic(tx, {
        productId,
        quantity: 3,
        actorId: staffId,
        referenceCode: 'ORD-2026-001',
        note: 'Order cancelled',
      });
    });

    const logsRes = await fetch(`${baseUrl}/api/v1/admin/inventory/${productId}/logs`, {
      headers: { authorization: `Bearer ${staffToken}` },
    });
    const logsBody = (await logsRes.json()) as {
      data: Array<{ reason: string; changeAmount: number; referenceCode: string | null }>;
    };
    expect(logsBody.data).toHaveLength(2);
    expect(logsBody.data[0].reason).toBe('ORDER_CANCEL_RESTORE');
    expect(logsBody.data[0].changeAmount).toBe(3);
    expect(logsBody.data[0].referenceCode).toBe('ORD-2026-001');
    expect(logsBody.data[1].reason).toBe('ORDER_DEDUCT');
    expect(logsBody.data[1].changeAmount).toBe(-3);
    expect(logsBody.data[1].referenceCode).toBe('ORD-2026-001');
  });

  it('supports real BIGINT UNSIGNED product ID >= 2^63 with exact string preservation', async () => {
    await createProductRow({
      sku: 'CP09-HIGH-ID',
      slug: 'cp09-high-id',
      stock: 4,
      reserved: 1,
      explicitId: HIGH_PRODUCT_ID,
    });

    const adjustRes = await fetch(`${baseUrl}/api/v1/admin/inventory/${HIGH_PRODUCT_ID}/adjust`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ changeAmount: 6, reason: 'RESTOCK', note: 'High ID restock' }),
    });
    const adjustBody = (await adjustRes.json()) as {
      data: { productId: string; stockQuantity: number; availableQuantity: number };
    };
    expect(adjustRes.status).toBe(200);
    expect(adjustBody.data.productId).toBe(HIGH_PRODUCT_ID);
    expect(adjustBody.data.stockQuantity).toBe(10);
    expect(adjustBody.data.availableQuantity).toBe(9);

    const listRes = await fetch(`${baseUrl}/api/v1/admin/inventory?page=1&pageSize=100`, {
      headers: { authorization: `Bearer ${staffToken}` },
    });
    const listBody = (await listRes.json()) as { data: Array<{ productId: string }> };
    expect(listBody.data.some((i) => i.productId === HIGH_PRODUCT_ID)).toBe(true);

    const logsRes = await fetch(`${baseUrl}/api/v1/admin/inventory/${HIGH_PRODUCT_ID}/logs`, {
      headers: { authorization: `Bearer ${staffToken}` },
    });
    const logsBody = (await logsRes.json()) as { data: Array<{ productId: string; changeAmount: number }> };
    expect(logsRes.status).toBe(200);
    expect(logsBody.data[0].productId).toBe(HIGH_PRODUCT_ID);
    expect(logsBody.data[0].changeAmount).toBe(6);
  });
});
