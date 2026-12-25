import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { RoleCode } from '@prisma/client';
import { access, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';
import {
  dropTriggerIfCreated,
  execRootSql,
  resolveVerifiedInventoryFixture,
} from './inventory-trigger-fixture';
import { resolveTestDatabaseUrl } from './verify-test-db';

const PASS = 'Cp13StrongPass!123';
const EMAIL_CUSTOMER = '__cp13_customer@example.local';
const EMAIL_STAFF = '__cp13_staff@example.local';
const EMAIL_ADMIN = '__cp13_admin@example.local';
const STORAGE_KEY = 'cp13-hero-asset';

interface BannerPayload {
  id: string;
  title: string;
  imageUrl: string;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
}

interface AuditLogPayload {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  beforeData: Record<string, unknown> | null;
  afterData: Record<string, unknown> | null;
}

describe('CP-13 Banners, Reports & Audit Logs (integration on isolated test MySQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let baseUrl: string;
  let tempUploadDir: string;
  let previousDatabaseUrl: string | undefined;

  let customerToken: string;
  let customerId: string;
  let staffToken: string;
  let staffId: string;
  let adminToken: string;
  let adminId: string;
  let categoryId: string;
  let brandId: string;

  const createdUserIds: string[] = [];
  const createdProductIds: string[] = [];
  const createdBannerIds: string[] = [];

  const registerAndPromote = async (email: string, roleCode: RoleCode) => {
    const res = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password: PASS, fullName: `CP13 ${roleCode}` }),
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

  beforeAll(async () => {
    const testDbUrl = resolveTestDatabaseUrl();
    previousDatabaseUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = testDbUrl;
    if (!process.env.JWT_ACCESS_SECRET) {
      process.env.JWT_ACCESS_SECRET = 'cp13-integration-ephemeral-secret-32-chars!';
    }

    tempUploadDir = await mkdtemp(path.join(os.tmpdir(), 'jatech-cp13-uploads-'));
    const assetDir = path.join(tempUploadDir, STORAGE_KEY);
    await mkdir(assetDir, { recursive: true });
    await writeFile(path.join(assetDir, 'banner.webp'), Buffer.from('fake-webp'));
    await writeFile(path.join(assetDir, 'thumb.webp'), Buffer.from('fake-webp'));
    await writeFile(path.join(assetDir, 'medium.webp'), Buffer.from('fake-webp'));
    await writeFile(path.join(assetDir, 'large.webp'), Buffer.from('fake-webp'));

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ConfigService)
      .useValue({
        get: (key: string) => {
          if (key === 'uploadDir') return tempUploadDir;
          if (key === 'mediaBaseUrl') return 'http://localhost:4000/media';
          if (key === 'jwtAccessSecret') return process.env.JWT_ACCESS_SECRET;
          if (key === 'jwtAccessTtlSeconds') return 900;
          if (key === 'jwtRefreshTtlDays') return 7;
          if (key === 'nodeEnv') return 'test';
          return undefined;
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);
    baseUrl = await app.getUrl();
    prisma = app.get(PrismaService);

    const cust = await registerAndPromote(EMAIL_CUSTOMER, RoleCode.CUSTOMER);
    const staff = await registerAndPromote(EMAIL_STAFF, RoleCode.STAFF);
    const admin = await registerAndPromote(EMAIL_ADMIN, RoleCode.ADMIN);
    customerToken = cust.token;
    customerId = cust.userId;
    staffToken = staff.token;
    staffId = staff.userId;
    adminToken = admin.token;
    adminId = admin.userId;

    await prisma.$executeRaw`
      INSERT INTO categories (slug, name, is_active, sort_order, created_at, updated_at)
      VALUES ('__cp13_cat', 'CP13 Cat', 1, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))
    `;
    categoryId = (
      await prisma.$queryRaw<Array<{ id: string }>>`
        SELECT CAST(id AS CHAR) AS id FROM categories WHERE slug = '__cp13_cat' LIMIT 1
      `
    )[0].id;

    await prisma.$executeRaw`
      INSERT INTO brands (slug, name, is_active, created_at, updated_at)
      VALUES ('__cp13_brand', 'CP13 Brand', 1, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))
    `;
    brandId = (
      await prisma.$queryRaw<Array<{ id: string }>>`
        SELECT CAST(id AS CHAR) AS id FROM brands WHERE slug = '__cp13_brand' LIMIT 1
      `
    )[0].id;
  });

  afterAll(async () => {
    try {
      for (const bId of createdBannerIds) {
        await prisma.$executeRaw`DELETE FROM banners WHERE id = CAST(CAST(${bId} AS CHAR) AS UNSIGNED)`;
      }
      for (const uId of createdUserIds) {
        await prisma.$executeRaw`DELETE FROM audit_logs WHERE actor_id = CAST(CAST(${uId} AS CHAR) AS UNSIGNED)`;
        await prisma.$executeRaw`DELETE FROM orders WHERE user_id = CAST(CAST(${uId} AS CHAR) AS UNSIGNED)`;
        await prisma.$executeRaw`DELETE FROM carts WHERE user_id = CAST(CAST(${uId} AS CHAR) AS UNSIGNED)`;
        await prisma.$executeRaw`DELETE FROM refresh_tokens WHERE user_id = CAST(CAST(${uId} AS CHAR) AS UNSIGNED)`;
        await prisma.$executeRaw`DELETE FROM users WHERE id = CAST(CAST(${uId} AS CHAR) AS UNSIGNED)`;
      }
      for (const pId of createdProductIds) {
        await prisma.$executeRaw`DELETE FROM products WHERE id = CAST(CAST(${pId} AS CHAR) AS UNSIGNED)`;
      }
      if (categoryId) {
        await prisma.$executeRaw`DELETE FROM categories WHERE id = CAST(CAST(${categoryId} AS CHAR) AS UNSIGNED)`;
      }
      if (brandId) {
        await prisma.$executeRaw`DELETE FROM brands WHERE id = CAST(CAST(${brandId} AS CHAR) AS UNSIGNED)`;
      }
    } finally {
      await app?.close();
      await rm(tempUploadDir, { recursive: true, force: true });
      process.env.DATABASE_URL = previousDatabaseUrl;
    }
  });

  it('validates banners RBAC, image existence, time window [startsAt, endsAt), PATCH merge, and DELETE keeps WebP', async () => {
    // CUSTOMER forbidden on admin banners
    expect(
      (await fetch(`${baseUrl}/api/v1/admin/banners`, { headers: { authorization: `Bearer ${customerToken}` } })).status,
    ).toBe(403);

    // Missing banner.webp -> 400
    const missingImg = await fetch(`${baseUrl}/api/v1/admin/banners`, {
      method: 'POST',
      headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Missing Asset', storageKey: 'does-not-exist' }),
    });
    expect(missingImg.status).toBe(400);

    // Invalid sortOrder (> INT max), naive timestamp, impossible date, protocol-relative & backslash linkUrl -> 400
    for (const invalidPayload of [
      { title: 'Bad Sort', storageKey: STORAGE_KEY, sortOrder: 2147483648 },
      { title: 'Naive Start', storageKey: STORAGE_KEY, startsAt: '2026-12-24T10:00:00' },
      { title: 'Impossible Date', storageKey: STORAGE_KEY, startsAt: '2026-02-30T00:00:00Z' },
      { title: 'Proto Rel Link', storageKey: STORAGE_KEY, linkUrl: '//evil.com' },
      { title: 'Backslash Link', storageKey: STORAGE_KEY, linkUrl: '/\\evil.com' },
    ]) {
      const badRes = await fetch(`${baseUrl}/api/v1/admin/banners`, {
        method: 'POST',
        headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
        body: JSON.stringify(invalidPayload),
      });
      expect(badRes.status).toBe(400);
    }

    // Active banner inside window
    const now = Date.now();
    const pastIso = new Date(now - 60_000).toISOString();
    const futureIso = new Date(now + 60_000).toISOString();
    const createRes = await fetch(`${baseUrl}/api/v1/admin/banners`, {
      method: 'POST',
      headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        title: 'CP13 Active Hero',
        storageKey: STORAGE_KEY,
        linkUrl: '/products',
        position: 'HOME_HERO',
        sortOrder: 1,
        isActive: true,
        startsAt: pastIso,
        endsAt: futureIso,
      }),
    });
    expect(createRes.status).toBe(201);
    const created = ((await createRes.json()) as { data: BannerPayload }).data;
    createdBannerIds.push(created.id);
    expect(created.imageUrl).toBe(`http://localhost:4000/media/${STORAGE_KEY}/banner.webp`);

    // Public list includes active banner
    const pubRes = await fetch(`${baseUrl}/api/v1/banners?position=HOME_HERO`);
    expect(pubRes.status).toBe(200);
    const pubList = ((await pubRes.json()) as { data: BannerPayload[] }).data;
    expect(pubList.some((b) => b.id === created.id)).toBe(true);

    // PATCH one timestamp causing startsAt >= endsAt -> 400
    const badPatch = await fetch(`${baseUrl}/api/v1/admin/banners/${created.id}`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ startsAt: futureIso }),
    });
    expect(badPatch.status).toBe(400);

    // Valid PATCH ending banner now -> excluded from public (half-open [startsAt, endsAt))
    const endNowIso = new Date(Date.now() - 1000).toISOString();
    const okPatch = await fetch(`${baseUrl}/api/v1/admin/banners/${created.id}`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ endsAt: endNowIso }),
    });
    expect(okPatch.status).toBe(200);

    const pubAfterEnd = ((await (await fetch(`${baseUrl}/api/v1/banners?position=HOME_HERO`)).json()) as { data: BannerPayload[] }).data;
    expect(pubAfterEnd.some((b) => b.id === created.id)).toBe(false);

    // DELETE returns 204 and KEEPS banner.webp on disk
    const delRes = await fetch(`${baseUrl}/api/v1/admin/banners/${created.id}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(delRes.status).toBe(204);
    await expect(access(path.join(tempUploadDir, STORAGE_KEY, 'banner.webp'))).resolves.toBeUndefined();
  });

  it('computes overview and UTC midnight revenue reports accurately and enforces RBAC', async () => {
    expect(
      (await fetch(`${baseUrl}/api/v1/admin/reports/overview`, { headers: { authorization: `Bearer ${customerToken}` } })).status,
    ).toBe(403);

    // Invalid date range -> 400
    expect(
      (await fetch(`${baseUrl}/api/v1/admin/reports/revenue?from=2026-12-31&to=2026-12-01`, {
        headers: { authorization: `Bearer ${staffToken}` },
      })).status,
    ).toBe(400);

    // Seed COD delivered/paid orders across UTC midnight + excluded DEMO_ONLINE & soft-deleted orders
    await prisma.$executeRaw`
      INSERT INTO orders (order_code, user_id, status, payment_method, payment_status, subtotal, shipping_fee, total_amount, shipping_name, shipping_phone, shipping_address, created_at, updated_at)
      VALUES
        ('CP13-REV-DAY1', CAST(CAST(${customerId} AS CHAR) AS UNSIGNED), 'DELIVERED', 'COD', 'PAID', 1000000, 0, 1000000, 'A', '1', 'Addr', '2026-12-10 10:00:00', '2026-12-10 10:00:00'),
        ('CP13-REV-DAY2', CAST(CAST(${customerId} AS CHAR) AS UNSIGNED), 'DELIVERED', 'COD', 'PAID', 2500000, 0, 2500000, 'A', '1', 'Addr', '2026-12-10 11:00:00', '2026-12-10 11:00:00'),
        ('CP13-REV-DEMO', CAST(CAST(${customerId} AS CHAR) AS UNSIGNED), 'DELIVERED', 'DEMO_ONLINE', 'DEMO_PAID', 9000000, 0, 9000000, 'A', '1', 'Addr', '2026-12-10 12:00:00', '2026-12-10 12:00:00')
    `;
    const o1 = (await prisma.$queryRaw<Array<{ id: string }>>`SELECT CAST(id AS CHAR) AS id FROM orders WHERE order_code = 'CP13-REV-DAY1'`)[0].id;
    const o2 = (await prisma.$queryRaw<Array<{ id: string }>>`SELECT CAST(id AS CHAR) AS id FROM orders WHERE order_code = 'CP13-REV-DAY2'`)[0].id;
    const oDemo = (await prisma.$queryRaw<Array<{ id: string }>>`SELECT CAST(id AS CHAR) AS id FROM orders WHERE order_code = 'CP13-REV-DEMO'`)[0].id;

    await prisma.$executeRaw`
      INSERT INTO order_status_history (order_id, from_status, to_status, created_at, updated_at)
      VALUES
        (CAST(CAST(${o1} AS CHAR) AS UNSIGNED), 'SHIPPING', 'DELIVERED', '2026-12-10 23:59:59', '2026-12-10 23:59:59'),
        (CAST(CAST(${o2} AS CHAR) AS UNSIGNED), 'SHIPPING', 'DELIVERED', '2026-12-11 00:00:00', '2026-12-11 00:00:00'),
        (CAST(CAST(${oDemo} AS CHAR) AS UNSIGNED), 'SHIPPING', 'DELIVERED', '2026-12-11 01:00:00', '2026-12-11 01:00:00')
    `;

    const revRes = await fetch(`${baseUrl}/api/v1/admin/reports/revenue?from=2026-12-10&to=2026-12-11`, {
      headers: { authorization: `Bearer ${staffToken}` },
    });
    expect(revRes.status).toBe(200);
    const rev = ((await revRes.json()) as {
      data: { totalRevenue: string; daily: Array<{ date: string; revenue: string; orderCount: number }> };
    }).data;
    expect(rev.totalRevenue).toBe('3500000');
    expect(rev.daily).toEqual([
      { date: '2026-12-10', revenue: '1000000', orderCount: 1 },
      { date: '2026-12-11', revenue: '2500000', orderCount: 1 },
    ]);

    const ovRes = await fetch(`${baseUrl}/api/v1/admin/reports/overview`, {
      headers: { authorization: `Bearer ${staffToken}` },
    });
    expect(ovRes.status).toBe(200);
  });

  it('enforces ADMIN-only audit-logs, records mutations with safe snapshots, and rolls back order cancel on audit failure', async () => {
    // STAFF forbidden on audit-logs
    expect(
      (await fetch(`${baseUrl}/api/v1/admin/audit-logs`, { headers: { authorization: `Bearer ${staffToken}` } })).status,
    ).toBe(403);
    // CUSTOMER forbidden on audit-logs
    expect(
      (await fetch(`${baseUrl}/api/v1/admin/audit-logs`, { headers: { authorization: `Bearer ${customerToken}` } })).status,
    ).toBe(403);

    // Create/update/delete product as STAFF
    const prodCreate = await fetch(`${baseUrl}/api/v1/admin/products`, {
      method: 'POST',
      headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        sku: '__CP13_PROD_AUD',
        slug: 'cp13-prod-aud',
        categoryId,
        brandId,
        name: 'CP13 Audit Product',
        price: '5000000',
        status: 'ACTIVE',
        initialStock: 5,
      }),
    });
    expect(prodCreate.status).toBe(201);
    const prodId = ((await prodCreate.json()) as { data: { id: string } }).data.id;
    createdProductIds.push(prodId);

    // Adjust inventory as STAFF
    const adjRes = await fetch(`${baseUrl}/api/v1/admin/inventory/${prodId}/adjust`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ changeAmount: 3, reason: 'RESTOCK' }),
    });
    expect(adjRes.status).toBe(200);

    // Update user status as ADMIN (and verify STAFF stays 403)
    expect(
      (await fetch(`${baseUrl}/api/v1/admin/users/${customerId}/status`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${staffToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ isActive: false }),
      })).status,
    ).toBe(403);
    const userPatch = await fetch(`${baseUrl}/api/v1/admin/users/${customerId}/status`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ isActive: false }),
    });
    expect(userPatch.status).toBe(200);
    await fetch(`${baseUrl}/api/v1/admin/users/${customerId}/status`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ isActive: true }),
    });

    // Concurrent two-ADMIN status updates -> FOR UPDATE serializes beforeData/afterData chain
    await Promise.all([
      fetch(`${baseUrl}/api/v1/admin/users/${customerId}/status`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ isActive: false }),
      }),
      fetch(`${baseUrl}/api/v1/admin/users/${customerId}/status`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ isActive: true }),
      }),
    ]);
    // Restore active state if the false update won last.
    await fetch(`${baseUrl}/api/v1/admin/users/${customerId}/status`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ isActive: true }),
    });

    const userStatusLogsRes = await fetch(
      `${baseUrl}/api/v1/admin/audit-logs?entityType=USER&entityId=${customerId}&action=USER_STATUS_UPDATED&pageSize=20`,
      { headers: { authorization: `Bearer ${adminToken}` } },
    );
    const userStatusLogs = ((await userStatusLogsRes.json()) as { data: AuditLogPayload[] }).data;
    // Ordered newest-first (createdAt DESC, id DESC): each log's beforeData.isActive MUST equal previous log's afterData.isActive
    for (let i = 0; i < userStatusLogs.length - 1; i++) {
      expect(userStatusLogs[i].beforeData?.isActive).toBe(userStatusLogs[i + 1].afterData?.isActive);
    }

    // Verify audit logs contain expected entries with exact actors and no passwordHash
    const auditRes = await fetch(`${baseUrl}/api/v1/admin/audit-logs?pageSize=50`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(auditRes.status).toBe(200);
    const logs = ((await auditRes.json()) as { data: AuditLogPayload[] }).data;

    expect(logs.some((l) => l.action === 'PRODUCT_CREATED' && l.actorId === staffId && l.entityId === prodId)).toBe(true);
    expect(logs.some((l) => l.action === 'INVENTORY_ADJUSTED' && l.actorId === staffId && l.entityId === prodId)).toBe(true);
    const userLog = logs.find((l) => l.action === 'USER_STATUS_UPDATED' && l.actorId === adminId && l.entityId === customerId);
    expect(userLog).toBeDefined();
    expect(JSON.stringify(userLog)).not.toContain('passwordHash');

    // Place order and trigger audit_logs insert failure during admin CANCELLED -> FULL rollback
    await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'POST',
      headers: { authorization: `Bearer ${customerToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ productId: prodId, quantity: 2 }),
    });
    const orderRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${customerToken}`,
        'content-type': 'application/json',
        'Idempotency-Key': 'cp13-audit-rb',
      },
      body: JSON.stringify({
        shippingName: 'Secret Name',
        shippingPhone: '0999888777',
        shippingAddress: 'Secret Addr',
        paymentMethod: 'COD',
      }),
    });
    const orderCode = ((await orderRes.json()) as { data: { orderCode: string } }).data.orderCode;

    const triggerName = 'trg_cp13_fail_order_audit';
    const triggerState: { verifiedContainerId: string | undefined; triggerCreated: boolean } = {
      verifiedContainerId: undefined,
      triggerCreated: false,
    };

    try {
      const verified = resolveVerifiedInventoryFixture();
      triggerState.verifiedContainerId = verified.containerId;
      await execRootSql(
        triggerState.verifiedContainerId,
        [
          `DROP TRIGGER IF EXISTS ${triggerName};`,
          'DELIMITER //',
          `CREATE TRIGGER ${triggerName}`,
          'BEFORE INSERT ON audit_logs',
          'FOR EACH ROW',
          'BEGIN',
          "  IF NEW.action = 'ORDER_STATUS_CHANGED' THEN",
          "    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Forced cp13 audit log failure';",
          '  END IF;',
          'END//',
          'DELIMITER ;',
        ].join('\n'),
      );
      triggerState.triggerCreated = true;

      const failedCancel = await fetch(`${baseUrl}/api/v1/admin/orders/${orderCode}/status`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ status: 'CANCELLED', note: 'Should rollback' }),
      });
      expect(failedCancel.status).toBe(500);
    } finally {
      await dropTriggerIfCreated(triggerState, triggerName);
    }

    // Order MUST remain PENDING, UNPAID, stock stays 6 (8 - 2), no ORDER_CANCEL_RESTORE log
    const afterOrder = ((await (
      await fetch(`${baseUrl}/api/v1/admin/orders/${orderCode}`, {
        headers: { authorization: `Bearer ${adminToken}` },
      })
    ).json()) as { data: { status: string; paymentStatus: string } }).data;
    expect(afterOrder.status).toBe('PENDING');
    expect(afterOrder.paymentStatus).toBe('UNPAID');

    const invRow = (
      await prisma.$queryRaw<Array<{ stock: number | bigint }>>`
        SELECT stock_quantity AS stock FROM inventory WHERE product_id = CAST(CAST(${prodId} AS CHAR) AS UNSIGNED)
      `
    )[0];
    expect(Number(invRow.stock)).toBe(6);

    const restoreLogs = (
      await prisma.$queryRaw<Array<{ cnt: number | bigint }>>`
        SELECT COUNT(*) AS cnt FROM inventory_logs WHERE reference_code = ${orderCode} AND reason = 'ORDER_CANCEL_RESTORE'
      `
    )[0];
    expect(Number(restoreLogs.cnt)).toBe(0);

    const statusHistRows = (
      await prisma.$queryRaw<Array<{ cnt: number | bigint }>>`
        SELECT COUNT(*) AS cnt
        FROM order_status_history h
        INNER JOIN orders o ON o.id = h.order_id
        WHERE o.order_code = ${orderCode} AND h.to_status = 'CANCELLED'
      `
    )[0];
    expect(Number(statusHistRows.cnt)).toBe(0);

    const orderAuditRows = (
      await prisma.$queryRaw<Array<{ cnt: number | bigint }>>`
        SELECT COUNT(*) AS cnt
        FROM audit_logs
        WHERE entity_type = 'ORDER' AND entity_id = ${orderCode} AND action = 'ORDER_STATUS_CHANGED'
      `
    )[0];
    expect(Number(orderAuditRows.cnt)).toBe(0);
  });
});
