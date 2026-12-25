import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';
import { resolveTestDatabaseUrl } from './verify-test-db';

const PASS = 'Cp10StrongPass!123';
const EMAIL_A = '__cp10_user_a@example.local';
const EMAIL_B = '__cp10_user_b@example.local';
const EMAIL_RACE_OK = '__cp10_race_ok@example.local';
const EMAIL_RACE_CONFLICT = '__cp10_race_conflict@example.local';
const HIGH_PRODUCT_ID = '9223372036854775812'; // >= 2^63 (avoids colliding with CP-08/CP-09 fixtures)

interface CartResponsePayload {
  data: {
    items: Array<{
      productId: string;
      quantity: number;
      availableQuantity: number;
      status: 'AVAILABLE' | 'INSUFFICIENT_STOCK' | 'UNAVAILABLE';
      unitPrice: string | null;
      lineTotal: string | null;
    }>;
    subtotal: string;
  };
}

describe('CP-10 Cart Module (integration on isolated test MySQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let baseUrl: string;
  let previousDatabaseUrl: string | undefined;

  let userAToken: string;
  let userAId: string;
  let userBToken: string;
  let userBId: string;
  let raceOkToken: string;
  let raceOkId: string;
  let raceConflictToken: string;
  let raceConflictId: string;
  let categoryId: string;
  let brandId: string;

  const createdProductIds: string[] = [];
  const createdUserIds: string[] = [];

  const registerUser = async (email: string) => {
    const res = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password: PASS, fullName: 'CP10 User' }),
    });
    const body = (await res.json()) as { data: { accessToken: string; user: { id: string } } };
    createdUserIds.push(body.data.user.id);
    return body.data;
  };

  const createProductRow = async (opts: {
    sku: string;
    slug: string;
    price?: string;
    status?: 'DRAFT' | 'ACTIVE' | 'INACTIVE';
    withInventory?: boolean;
    stock?: number;
    reserved?: number;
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
          ${opts.sku},
          ${opts.price ?? '1000000'},
          ${opts.status ?? 'ACTIVE'},
          CURRENT_TIMESTAMP(3),
          CURRENT_TIMESTAMP(3)
        )
      `;
      if (opts.withInventory !== false) {
        await prisma.$executeRaw`
          INSERT INTO inventory (product_id, stock_quantity, reserved_quantity, low_stock_threshold, created_at, updated_at)
          VALUES (
            CAST(CAST(${opts.explicitId} AS CHAR) AS UNSIGNED),
            ${opts.stock ?? 10},
            ${opts.reserved ?? 0},
            5,
            CURRENT_TIMESTAMP(3),
            CURRENT_TIMESTAMP(3)
          )
        `;
      }
      createdProductIds.push(opts.explicitId);
      return opts.explicitId;
    }

    await prisma.$executeRaw`
      INSERT INTO products (sku, slug, category_id, brand_id, name, price, status, created_at, updated_at)
      VALUES (
        ${opts.sku},
        ${opts.slug},
        CAST(CAST(${categoryId} AS CHAR) AS UNSIGNED),
        CAST(CAST(${brandId} AS CHAR) AS UNSIGNED),
        ${opts.sku},
        ${opts.price ?? '1000000'},
        ${opts.status ?? 'ACTIVE'},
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
          ${opts.stock ?? 10},
          ${opts.reserved ?? 0},
          5,
          CURRENT_TIMESTAMP(3),
          CURRENT_TIMESTAMP(3)
        )
      `;
    }
    return id;
  };

  beforeAll(async () => {
    const testDbUrl = resolveTestDatabaseUrl();
    previousDatabaseUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = testDbUrl;
    if (!process.env.JWT_ACCESS_SECRET) {
      process.env.JWT_ACCESS_SECRET = 'cp10-integration-ephemeral-secret-32-chars!';
    }

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);
    baseUrl = await app.getUrl();
    prisma = app.get(PrismaService);

    const a = await registerUser(EMAIL_A);
    const b = await registerUser(EMAIL_B);
    const rOk = await registerUser(EMAIL_RACE_OK);
    const rConflict = await registerUser(EMAIL_RACE_CONFLICT);

    userAToken = a.accessToken;
    userAId = a.user.id;
    userBToken = b.accessToken;
    userBId = b.user.id;
    raceOkToken = rOk.accessToken;
    raceOkId = rOk.user.id;
    raceConflictToken = rConflict.accessToken;
    raceConflictId = rConflict.user.id;

    const catRes = await prisma.$queryRaw<Array<{ id: string }>>`SELECT CAST(id AS CHAR) AS id FROM categories WHERE slug = 'cpu' LIMIT 1`;
    const brandRes = await prisma.$queryRaw<Array<{ id: string }>>`SELECT CAST(id AS CHAR) AS id FROM brands WHERE slug = 'amd' LIMIT 1`;
    categoryId = catRes[0].id;
    brandId = brandRes[0].id;
  });

  afterAll(async () => {
    try {
      if (prisma) {
        for (const id of createdProductIds) {
          await prisma.$executeRaw`DELETE FROM products WHERE id = CAST(CAST(${id} AS CHAR) AS UNSIGNED)`;
        }
        for (const uid of createdUserIds) {
          await prisma.$executeRaw`DELETE FROM users WHERE id = CAST(CAST(${uid} AS CHAR) AS UNSIGNED)`;
        }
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

  it('requires JWT (401), rejects extra DTO fields (400), and does not create a cart on empty GET', async () => {
    for (const [method, path] of [
      ['GET', '/api/v1/cart'],
      ['POST', '/api/v1/cart/items'],
      ['PATCH', '/api/v1/cart/items/1'],
      ['DELETE', '/api/v1/cart/items/1'],
      ['DELETE', '/api/v1/cart'],
    ] as const) {
      const noAuth = await fetch(`${baseUrl}${path}`, { method });
      await noAuth.text();
      expect(noAuth.status).toBe(401);
    }

    const emptyGet = await fetch(`${baseUrl}/api/v1/cart`, {
      headers: { authorization: `Bearer ${userAToken}` },
    });
    const emptyBody = (await emptyGet.json()) as CartResponsePayload;
    expect(emptyGet.status).toBe(200);
    expect(emptyBody.data).toEqual({ items: [], subtotal: '0' });

    const cartRows = await prisma.$queryRaw<Array<{ total: bigint }>>`
      SELECT COUNT(*) AS total FROM carts WHERE user_id = CAST(CAST(${userAId} AS CHAR) AS UNSIGNED)
    `;
    expect(Number(cartRows[0].total)).toBe(0);

    // Reject client-supplied userId, price, or subtotal
    const extraRes = await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userAToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ productId: '1', quantity: 1, userId: userBId, price: '1', subtotal: '1' }),
    });
    await extraRes.text();
    expect(extraRes.status).toBe(400);
  });

  it('handles POST create (201), merge (200), PATCH replace (200), owner isolation, and idempotent DELETEs (204)', async () => {
    const productId = await createProductRow({
      sku: 'CP10-BASIC',
      slug: 'cp10-basic',
      price: '2000000',
      stock: 10,
      reserved: 2, // available = 8
    });

    // POST creates line (201)
    const add1 = await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userAToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ productId, quantity: 3 }),
    });
    const add1Body = (await add1.json()) as CartResponsePayload;
    expect(add1.status).toBe(201);
    expect(add1Body.data.items).toEqual([
      {
        productId,
        quantity: 3,
        availableQuantity: 8,
        status: 'AVAILABLE',
        unitPrice: '2000000',
        lineTotal: '6000000',
      },
    ]);
    expect(add1Body.data.subtotal).toBe('6000000');

    // POST merges existing line (200)
    const add2 = await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userAToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ productId, quantity: 2 }),
    });
    const add2Body = (await add2.json()) as CartResponsePayload;
    expect(add2.status).toBe(200);
    expect(add2Body.data.items[0].quantity).toBe(5);
    expect(add2Body.data.subtotal).toBe('10000000');

    // POST exceeding available stock after merge -> 409 and cart stays at 5
    const overMerge = await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userAToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ productId, quantity: 4 }),
    });
    await overMerge.text();
    expect(overMerge.status).toBe(409);

    // PATCH sets absolute quantity (200)
    const patchRes = await fetch(`${baseUrl}/api/v1/cart/items/${productId}`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${userAToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ quantity: 2 }),
    });
    const patchBody = (await patchRes.json()) as CartResponsePayload;
    expect(patchRes.status).toBe(200);
    expect(patchBody.data.items[0].quantity).toBe(2);
    expect(patchBody.data.subtotal).toBe('4000000');

    // Owner isolation: userB cannot see or patch userA's line
    const bGet = await fetch(`${baseUrl}/api/v1/cart`, {
      headers: { authorization: `Bearer ${userBToken}` },
    });
    const bGetBody = (await bGet.json()) as CartResponsePayload;
    expect(bGetBody.data.items).toEqual([]);

    const bPatch = await fetch(`${baseUrl}/api/v1/cart/items/${productId}`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${userBToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ quantity: 1 }),
    });
    await bPatch.text();
    expect(bPatch.status).toBe(404);

    // DELETE item twice -> 204 empty both times
    const del1 = await fetch(`${baseUrl}/api/v1/cart/items/${productId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${userAToken}` },
    });
    expect(del1.status).toBe(204);
    expect(await del1.text()).toBe('');

    const del2 = await fetch(`${baseUrl}/api/v1/cart/items/${productId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${userAToken}` },
    });
    expect(del2.status).toBe(204);
    expect(await del2.text()).toBe('');

    // Re-add then DELETE /cart clears items only (keeps carts row) and is idempotent
    await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userAToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ productId, quantity: 1 }),
    });
    const clr1 = await fetch(`${baseUrl}/api/v1/cart`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${userAToken}` },
    });
    expect(clr1.status).toBe(204);
    expect(await clr1.text()).toBe('');
    const clr2 = await fetch(`${baseUrl}/api/v1/cart`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${userAToken}` },
    });
    expect(clr2.status).toBe(204);
    expect(await clr2.text()).toBe('');

    const cartCountAfterClear = await prisma.$queryRaw<Array<{ total: bigint }>>`
      SELECT COUNT(*) AS total FROM carts WHERE user_id = CAST(CAST(${userAId} AS CHAR) AS UNSIGNED)
    `;
    expect(Number(cartCountAfterClear[0].total)).toBe(1);
  });

  it('tracks live price changes, exact BigInt subtotals > MAX_SAFE_INTEGER, UNAVAILABLE, INSUFFICIENT_STOCK, missing inventory, and BIGINT UNSIGNED ID >= 2^63', async () => {
    const hugePriceId = await createProductRow({
      sku: 'CP10-HUGE',
      slug: 'cp10-huge',
      price: '999999999999999', // max DECIMAL(15,0)
      stock: 15,
      reserved: 0,
      explicitId: HIGH_PRODUCT_ID,
    });
    const draftId = await createProductRow({
      sku: 'CP10-DRAFT',
      slug: 'cp10-draft',
      status: 'DRAFT',
      stock: 10,
    });
    const noInvId = await createProductRow({
      sku: 'CP10-NOINV',
      slug: 'cp10-noinv',
      withInventory: false,
    });

    // Non-public product and missing inventory product rejected on POST
    const postDraft = await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userBToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ productId: draftId, quantity: 1 }),
    });
    expect(postDraft.status).toBe(404);

    const postNoInv = await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userBToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ productId: noInvId, quantity: 1 }),
    });
    expect(postNoInv.status).toBe(409);

    // Add 10 units at 999,999,999,999,999 VND => 9,999,999,999,999,990 (> Number.MAX_SAFE_INTEGER = 9,007,199,254,740,991)
    const addHuge = await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userBToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ productId: hugePriceId, quantity: 10 }),
    });
    const hugeBody = (await addHuge.json()) as CartResponsePayload;
    expect(addHuge.status).toBe(201);
    expect(hugeBody.data.items[0].productId).toBe(HIGH_PRODUCT_ID);
    expect(hugeBody.data.subtotal).toBe('9999999999999990');

    // Add a second item that will later become UNAVAILABLE
    const staleId = await createProductRow({
      sku: 'CP10-STALE',
      slug: 'cp10-stale',
      price: '500000',
      stock: 5,
    });
    await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'POST',
      headers: { authorization: `Bearer ${userBToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ productId: staleId, quantity: 2 }),
    });

    // Change price, reserve stock below cart quantity (available = 3 < 10), and deactivate stale item
    await prisma.$executeRaw`
      UPDATE products SET price = 999999999999998 WHERE id = CAST(CAST(${hugePriceId} AS CHAR) AS UNSIGNED)
    `;
    await prisma.$executeRaw`
      UPDATE inventory SET reserved_quantity = 12 WHERE product_id = CAST(CAST(${hugePriceId} AS CHAR) AS UNSIGNED)
    `;
    await prisma.$executeRaw`
      UPDATE products SET status = 'INACTIVE' WHERE id = CAST(CAST(${staleId} AS CHAR) AS UNSIGNED)
    `;

    const getRes = await fetch(`${baseUrl}/api/v1/cart`, {
      headers: { authorization: `Bearer ${userBToken}` },
    });
    const getBody = (await getRes.json()) as CartResponsePayload;
    expect(getRes.status).toBe(200);
    expect(getBody.data.items).toEqual([
      {
        productId: HIGH_PRODUCT_ID,
        quantity: 10,
        availableQuantity: 3,
        status: 'INSUFFICIENT_STOCK',
        unitPrice: '999999999999998',
        lineTotal: '9999999999999980',
      },
      {
        productId: staleId,
        quantity: 2,
        availableQuantity: 0,
        status: 'UNAVAILABLE',
        unitPrice: null,
        lineTotal: null,
      },
    ]);
    // INSUFFICIENT_STOCK line included; UNAVAILABLE line excluded
    expect(getBody.data.subtotal).toBe('9999999999999980');

    // User can still DELETE the UNAVAILABLE line
    const delStale = await fetch(`${baseUrl}/api/v1/cart/items/${staleId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${userBToken}` },
    });
    expect(delStale.status).toBe(204);
  });

  it('serializes concurrent first-time POSTs when cart does not exist (both merge or one 409) without modifying inventory', async () => {
    const okProdId = await createProductRow({
      sku: 'CP10-RACE-OK',
      slug: 'cp10-race-ok',
      stock: 5,
      reserved: 0,
    });
    const conflictProdId = await createProductRow({
      sku: 'CP10-RACE-CONFLICT',
      slug: 'cp10-race-conflict',
      stock: 3,
      reserved: 0,
    });

    // Case A: enough stock for both (2 + 2 <= 5) -> 1 cart, 1 line, quantity = 4
    const [ok1, ok2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/cart/items`, {
        method: 'POST',
        headers: { authorization: `Bearer ${raceOkToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ productId: okProdId, quantity: 2 }),
      }),
      fetch(`${baseUrl}/api/v1/cart/items`, {
        method: 'POST',
        headers: { authorization: `Bearer ${raceOkToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ productId: okProdId, quantity: 2 }),
      }),
    ]);
    expect([ok1.status, ok2.status].sort((a, b) => a - b)).toEqual([200, 201]);

    const okCarts = await prisma.$queryRaw<Array<{ total: bigint }>>`
      SELECT COUNT(*) AS total FROM carts WHERE user_id = CAST(CAST(${raceOkId} AS CHAR) AS UNSIGNED)
    `;
    const okItems = await prisma.$queryRaw<Array<{ quantity: number }>>`
      SELECT ci.quantity
      FROM cart_items ci
      INNER JOIN carts c ON c.id = ci.cart_id
      WHERE c.user_id = CAST(CAST(${raceOkId} AS CHAR) AS UNSIGNED)
    `;
    expect(Number(okCarts[0].total)).toBe(1);
    expect(okItems).toHaveLength(1);
    expect(Number(okItems[0].quantity)).toBe(4);

    // Case B: only enough stock for one (2 + 2 > 3) -> one 201, one 409, 1 cart, 1 line, qty = 2
    const [c1, c2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/cart/items`, {
        method: 'POST',
        headers: { authorization: `Bearer ${raceConflictToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ productId: conflictProdId, quantity: 2 }),
      }),
      fetch(`${baseUrl}/api/v1/cart/items`, {
        method: 'POST',
        headers: { authorization: `Bearer ${raceConflictToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ productId: conflictProdId, quantity: 2 }),
      }),
    ]);
    expect([c1.status, c2.status].sort((a, b) => a - b)).toEqual([201, 409]);

    const conflictCarts = await prisma.$queryRaw<Array<{ total: bigint }>>`
      SELECT COUNT(*) AS total FROM carts WHERE user_id = CAST(CAST(${raceConflictId} AS CHAR) AS UNSIGNED)
    `;
    const conflictItems = await prisma.$queryRaw<Array<{ quantity: number }>>`
      SELECT ci.quantity
      FROM cart_items ci
      INNER JOIN carts c ON c.id = ci.cart_id
      WHERE c.user_id = CAST(CAST(${raceConflictId} AS CHAR) AS UNSIGNED)
    `;
    expect(Number(conflictCarts[0].total)).toBe(1);
    expect(conflictItems).toHaveLength(1);
    expect(Number(conflictItems[0].quantity)).toBe(2);

    // Verify inventory and inventory_logs are completely untouched
    const invRows = await prisma.$queryRaw<Array<{ stock_quantity: number; reserved_quantity: number }>>`
      SELECT stock_quantity, reserved_quantity
      FROM inventory
      WHERE product_id IN (
        CAST(CAST(${okProdId} AS CHAR) AS UNSIGNED),
        CAST(CAST(${conflictProdId} AS CHAR) AS UNSIGNED)
      )
      ORDER BY stock_quantity DESC
    `;
    expect(Number(invRows[0].stock_quantity)).toBe(5);
    expect(Number(invRows[0].reserved_quantity)).toBe(0);
    expect(Number(invRows[1].stock_quantity)).toBe(3);
    expect(Number(invRows[1].reserved_quantity)).toBe(0);

    const logRows = await prisma.$queryRaw<Array<{ total: bigint }>>`
      SELECT COUNT(*) AS total
      FROM inventory_logs l
      INNER JOIN inventory i ON i.id = l.inventory_id
      WHERE i.product_id IN (
        CAST(CAST(${okProdId} AS CHAR) AS UNSIGNED),
        CAST(CAST(${conflictProdId} AS CHAR) AS UNSIGNED)
      )
    `;
    expect(Number(logRows[0].total)).toBe(0);
  });

  const withInsertBarrier = async <T>(
    targetSqlFragment: string,
    fn: () => Promise<T>,
  ): Promise<T> => {
    let arrived = 0;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const waitAtGate = async () => {
      arrived += 1;
      if (arrived >= 2) {
        release();
      } else {
        await Promise.race([
          gate,
          new Promise<void>((resolve) => setTimeout(resolve, 2000)),
        ]);
      }
    };

    const originalTx = prisma.$transaction.bind(prisma);
    const spy = jest.spyOn(prisma, '$transaction').mockImplementation((async (arg: unknown, opts?: unknown) => {
      if (typeof arg !== 'function') {
        return (originalTx as (...args: unknown[]) => Promise<unknown>)(arg, opts);
      }
      return originalTx(async (tx) => {
        const origExec = tx.$executeRaw.bind(tx);
        const wrappedTx = new Proxy(tx, {
          get(target, prop, receiver) {
            if (prop === '$executeRaw') {
              return async (strings: TemplateStringsArray, ...values: unknown[]) => {
                const text = strings.join(' ');
                if (text.includes(targetSqlFragment)) {
                  await waitAtGate();
                }
                return origExec(strings, ...values);
              };
            }
            return Reflect.get(target, prop, receiver) as unknown;
          },
        });
        return (arg as (client: typeof tx) => Promise<unknown>)(wrappedTx);
      });
    }) as typeof prisma.$transaction);

    try {
      return await fn();
    } finally {
      spy.mockRestore();
    }
  };

  it('does not deadlock when two different users POST concurrently without existing carts (INSERT INTO carts)', async () => {
    const u1 = await registerUser('__cp10_dl_nocart_1@example.local');
    const u2 = await registerUser('__cp10_dl_nocart_2@example.local');
    const p1 = await createProductRow({ sku: 'CP10-DL-NC-1', slug: 'cp10-dl-nc-1', stock: 5, reserved: 0 });
    const p2 = await createProductRow({ sku: 'CP10-DL-NC-2', slug: 'cp10-dl-nc-2', stock: 5, reserved: 0 });

    const [r1, r2] = await withInsertBarrier('INSERT INTO carts', () =>
      Promise.all([
        fetch(`${baseUrl}/api/v1/cart/items`, {
          method: 'POST',
          headers: { authorization: `Bearer ${u1.accessToken}`, 'content-type': 'application/json' },
          body: JSON.stringify({ productId: p1, quantity: 1 }),
        }),
        fetch(`${baseUrl}/api/v1/cart/items`, {
          method: 'POST',
          headers: { authorization: `Bearer ${u2.accessToken}`, 'content-type': 'application/json' },
          body: JSON.stringify({ productId: p2, quantity: 2 }),
        }),
      ]),
    );

    expect([r1.status, r2.status]).toEqual([201, 201]);

    for (const [uid, pid, qty] of [
      [u1.user.id, p1, 1],
      [u2.user.id, p2, 2],
    ] as const) {
      const carts = await prisma.$queryRaw<Array<{ total: bigint }>>`
        SELECT COUNT(*) AS total FROM carts WHERE user_id = CAST(CAST(${uid} AS CHAR) AS UNSIGNED)
      `;
      const items = await prisma.$queryRaw<Array<{ product_id: string; quantity: number }>>`
        SELECT CAST(ci.product_id AS CHAR) AS product_id, ci.quantity
        FROM cart_items ci
        INNER JOIN carts c ON c.id = ci.cart_id
        WHERE c.user_id = CAST(CAST(${uid} AS CHAR) AS UNSIGNED)
      `;
      expect(Number(carts[0].total)).toBe(1);
      expect(items).toHaveLength(1);
      expect(items[0].product_id).toBe(pid);
      expect(Number(items[0].quantity)).toBe(qty);
    }

    const inv = await prisma.$queryRaw<Array<{ stock_quantity: number; reserved_quantity: number }>>`
      SELECT stock_quantity, reserved_quantity
      FROM inventory
      WHERE product_id IN (
        CAST(CAST(${p1} AS CHAR) AS UNSIGNED),
        CAST(CAST(${p2} AS CHAR) AS UNSIGNED)
      )
    `;
    expect(inv.every((r) => Number(r.stock_quantity) === 5 && Number(r.reserved_quantity) === 0)).toBe(true);

    const logs = await prisma.$queryRaw<Array<{ total: bigint }>>`
      SELECT COUNT(*) AS total
      FROM inventory_logs l
      INNER JOIN inventory i ON i.id = l.inventory_id
      WHERE i.product_id IN (
        CAST(CAST(${p1} AS CHAR) AS UNSIGNED),
        CAST(CAST(${p2} AS CHAR) AS UNSIGNED)
      )
    `;
    expect(Number(logs[0].total)).toBe(0);
  });

  it('does not deadlock when two different users POST concurrently into existing empty carts (INSERT INTO cart_items)', async () => {
    const u1 = await registerUser('__cp10_dl_empty_1@example.local');
    const u2 = await registerUser('__cp10_dl_empty_2@example.local');
    const p1 = await createProductRow({ sku: 'CP10-DL-EC-1', slug: 'cp10-dl-ec-1', stock: 5, reserved: 0 });
    const p2 = await createProductRow({ sku: 'CP10-DL-EC-2', slug: 'cp10-dl-ec-2', stock: 5, reserved: 0 });

    // Pre-create empty carts for both users.
    await prisma.$executeRaw`
      INSERT INTO carts (user_id, created_at, updated_at)
      VALUES
        (CAST(CAST(${u1.user.id} AS CHAR) AS UNSIGNED), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
        (CAST(CAST(${u2.user.id} AS CHAR) AS UNSIGNED), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))
    `;

    const [r1, r2] = await withInsertBarrier('INSERT INTO cart_items', () =>
      Promise.all([
        fetch(`${baseUrl}/api/v1/cart/items`, {
          method: 'POST',
          headers: { authorization: `Bearer ${u1.accessToken}`, 'content-type': 'application/json' },
          body: JSON.stringify({ productId: p1, quantity: 2 }),
        }),
        fetch(`${baseUrl}/api/v1/cart/items`, {
          method: 'POST',
          headers: { authorization: `Bearer ${u2.accessToken}`, 'content-type': 'application/json' },
          body: JSON.stringify({ productId: p2, quantity: 3 }),
        }),
      ]),
    );

    expect([r1.status, r2.status]).toEqual([201, 201]);

    for (const [uid, pid, qty] of [
      [u1.user.id, p1, 2],
      [u2.user.id, p2, 3],
    ] as const) {
      const carts = await prisma.$queryRaw<Array<{ total: bigint }>>`
        SELECT COUNT(*) AS total FROM carts WHERE user_id = CAST(CAST(${uid} AS CHAR) AS UNSIGNED)
      `;
      const items = await prisma.$queryRaw<Array<{ product_id: string; quantity: number }>>`
        SELECT CAST(ci.product_id AS CHAR) AS product_id, ci.quantity
        FROM cart_items ci
        INNER JOIN carts c ON c.id = ci.cart_id
        WHERE c.user_id = CAST(CAST(${uid} AS CHAR) AS UNSIGNED)
      `;
      expect(Number(carts[0].total)).toBe(1);
      expect(items).toHaveLength(1);
      expect(items[0].product_id).toBe(pid);
      expect(Number(items[0].quantity)).toBe(qty);
    }

    const inv = await prisma.$queryRaw<Array<{ stock_quantity: number; reserved_quantity: number }>>`
      SELECT stock_quantity, reserved_quantity
      FROM inventory
      WHERE product_id IN (
        CAST(CAST(${p1} AS CHAR) AS UNSIGNED),
        CAST(CAST(${p2} AS CHAR) AS UNSIGNED)
      )
    `;
    expect(inv.every((r) => Number(r.stock_quantity) === 5 && Number(r.reserved_quantity) === 0)).toBe(true);

    const logs = await prisma.$queryRaw<Array<{ total: bigint }>>`
      SELECT COUNT(*) AS total
      FROM inventory_logs l
      INNER JOIN inventory i ON i.id = l.inventory_id
      WHERE i.product_id IN (
        CAST(CAST(${p1} AS CHAR) AS UNSIGNED),
        CAST(CAST(${p2} AS CHAR) AS UNSIGNED)
      )
    `;
    expect(Number(logs[0].total)).toBe(0);
  });
});
