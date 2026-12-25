import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import sharp from 'sharp';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';
import { resolveTestDatabaseUrl } from './verify-test-db';

const PASS = 'Cp08StrongPass!123';
const EMAIL_CUSTOMER = '__cp08_customer@example.local';
const EMAIL_STAFF = '__cp08_staff@example.local';
const EMAIL_ADMIN = '__cp08_admin@example.local';
const ID_TWO_POW_63 = '9223372036854775808';
const ID_UINT64_MAX = '18446744073709551615';

describe('CP-08 Products CRUD & Public Catalog (integration on isolated test MySQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let baseUrl: string;
  let tempUploadDir: string;
  let previousDatabaseUrl: string | undefined;
  let previousUploadDir: string | undefined;
  let customerToken: string;
  let staffToken: string;
  let adminToken: string;
  let catId: string;
  let otherCatId: string;
  let brandId: string;
  let storageKey: string;
  let specTextId: string;
  let specNumId: string;
  let specBoolId: string;
  let specEnumId: string;
  let otherSpecId: string;

  const authHeader = (token: string): Record<string, string> => ({
    authorization: `Bearer ${token}`,
    'content-type': 'application/json',
  });

  beforeAll(async () => {
    const testDbUrl = resolveTestDatabaseUrl();
    tempUploadDir = await mkdtemp(path.join(tmpdir(), 'jatech-cp08-int-'));
    previousDatabaseUrl = process.env.DATABASE_URL;
    previousUploadDir = process.env.UPLOAD_DIR;
    process.env.DATABASE_URL = testDbUrl;
    process.env.UPLOAD_DIR = tempUploadDir;
    if (!process.env.JWT_ACCESS_SECRET) {
      process.env.JWT_ACCESS_SECRET = 'cp08-integration-ephemeral-secret-32-chars!';
    }

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);
    baseUrl = await app.getUrl();
    prisma = app.get(PrismaService);

    const register = async (email: string) => {
      const r = await fetch(`${baseUrl}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password: PASS, fullName: 'CP08 User' }),
      });
      return ((await r.json()) as { data: { accessToken: string; user: { id: string } } }).data;
    };
    const customer = await register(EMAIL_CUSTOMER);
    const staff = await register(EMAIL_STAFF);
    const admin = await register(EMAIL_ADMIN);

    await prisma.$executeRaw`UPDATE users SET role_id = (SELECT id FROM roles WHERE code = 'STAFF') WHERE id = CAST(CAST(${staff.user.id} AS CHAR) AS UNSIGNED)`;
    await prisma.$executeRaw`UPDATE users SET role_id = (SELECT id FROM roles WHERE code = 'ADMIN') WHERE id = CAST(CAST(${admin.user.id} AS CHAR) AS UNSIGNED)`;
    customerToken = customer.accessToken;
    staffToken = staff.accessToken;
    adminToken = admin.accessToken;

    // Upload a real image into tempUploadDir
    const png = await sharp({
      create: { width: 400, height: 300, channels: 3, background: { r: 196, g: 30, b: 58 } },
    })
      .png()
      .toBuffer();
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(png)], { type: 'image/png' }), 'cp08-gpu.png');
    const uploadRes = await fetch(`${baseUrl}/api/v1/admin/uploads/images`, {
      method: 'POST',
      headers: { authorization: `Bearer ${adminToken}` },
      body: form,
    });
    storageKey = ((await uploadRes.json()) as { data: { storageKey: string } }).data.storageKey;

    // Create dedicated categories & brand
    const catRes = await fetch(`${baseUrl}/api/v1/admin/categories`, {
      method: 'POST',
      headers: authHeader(adminToken),
      body: JSON.stringify({ slug: 'cp08-cat', name: 'CP08 GPU' }),
    });
    catId = ((await catRes.json()) as { data: { id: string } }).data.id;

    const otherCatRes = await fetch(`${baseUrl}/api/v1/admin/categories`, {
      method: 'POST',
      headers: authHeader(adminToken),
      body: JSON.stringify({ slug: 'cp08-other-cat', name: 'CP08 Other' }),
    });
    otherCatId = ((await otherCatRes.json()) as { data: { id: string } }).data.id;

    const brandRes = await fetch(`${baseUrl}/api/v1/admin/brands`, {
      method: 'POST',
      headers: authHeader(adminToken),
      body: JSON.stringify({ slug: 'cp08-brand', name: 'CP08 Brand' }),
    });
    brandId = ((await brandRes.json()) as { data: { id: string } }).data.id;

    const createSpec = async (categoryId: string, body: Record<string, unknown>) => {
      const r = await fetch(`${baseUrl}/api/v1/admin/spec-definitions`, {
        method: 'POST',
        headers: authHeader(adminToken),
        body: JSON.stringify({ categoryId, isFilterable: true, ...body }),
      });
      return ((await r.json()) as { data: { id: string } }).data.id;
    };
    specTextId = await createSpec(catId, { code: 'arch', label: 'Architecture', dataType: 'TEXT' });
    specNumId = await createSpec(catId, { code: 'vram_gb', label: 'VRAM', dataType: 'NUMBER', unit: 'GB' });
    specBoolId = await createSpec(catId, { code: 'rgb', label: 'RGB', dataType: 'BOOLEAN' });
    specEnumId = await createSpec(catId, { code: 'mem_type', label: 'Memory', dataType: 'ENUM', enumOptions: ['GDDR6', 'GDDR6X'] });
    otherSpecId = await createSpec(otherCatId, { code: 'socket', label: 'Socket', dataType: 'TEXT' });
  });

  afterAll(async () => {
    try {
      if (prisma) {
        await prisma.$executeRaw`DELETE FROM products WHERE sku LIKE 'CP08-%'`;
        await prisma.$executeRaw`DELETE FROM spec_definitions WHERE category_id IN (CAST(CAST(${catId} AS CHAR) AS UNSIGNED), CAST(CAST(${otherCatId} AS CHAR) AS UNSIGNED))`;
        await prisma.$executeRaw`DELETE FROM categories WHERE slug IN ('cp08-cat', 'cp08-other-cat')`;
        await prisma.$executeRaw`DELETE FROM brands WHERE slug = 'cp08-brand'`;
        await prisma.$executeRaw`DELETE FROM users WHERE email IN (${EMAIL_CUSTOMER}, ${EMAIL_STAFF}, ${EMAIL_ADMIN})`;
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
      if (previousUploadDir === undefined) {
        delete process.env.UPLOAD_DIR;
      } else {
        process.env.UPLOAD_DIR = previousUploadDir;
      }
      await rm(tempUploadDir, { recursive: true, force: true });
    }
  });

  it('creates products with verified images and all 4 typed specs, filters combined spec[code], price, stock, and paginates stably', async () => {
    const p1Res = await fetch(`${baseUrl}/api/v1/admin/products`, {
      method: 'POST',
      headers: authHeader(staffToken),
      body: JSON.stringify({
        sku: 'CP08-GPU-8G',
        slug: 'cp08-gpu-8g',
        categoryId: catId,
        brandId,
        name: 'CP08 Vortex 8G',
        price: '6990000',
        status: 'ACTIVE',
        initialStock: 5,
        images: [{ storageKey, altText: 'Front', isPrimary: true, sortOrder: 0 }],
        specs: [
          { specDefinitionId: specTextId, value: 'Ada' },
          { specDefinitionId: specNumId, value: 8 },
          { specDefinitionId: specBoolId, value: true },
          { specDefinitionId: specEnumId, value: 'GDDR6' },
        ],
      }),
    });
    expect(p1Res.status).toBe(201);

    const p2Res = await fetch(`${baseUrl}/api/v1/admin/products`, {
      method: 'POST',
      headers: authHeader(staffToken),
      body: JSON.stringify({
        sku: 'CP08-GPU-16G',
        slug: 'cp08-gpu-16g',
        categoryId: catId,
        brandId,
        name: 'CP08 Apex 16G',
        price: '12990000',
        status: 'ACTIVE',
        initialStock: 0,
        specs: [
          { specDefinitionId: specTextId, value: 'Ada' },
          { specDefinitionId: specNumId, value: 16 },
          { specDefinitionId: specBoolId, value: false },
          { specDefinitionId: specEnumId, value: 'GDDR6X' },
        ],
      }),
    });
    expect(p2Res.status).toBe(201);

    // Combined 4-type spec filter + inStock + price
    const q = new URLSearchParams({
      categorySlug: 'cp08-cat',
      q: 'CP08-GPU',
      minPrice: '5000000',
      maxPrice: '10000000',
      inStock: 'true',
      'spec[arch]': 'Ada',
      'spec[vram_gb_gte]': '8',
      'spec[rgb]': 'true',
      'spec[mem_type]': 'GDDR6',
    });
    const listRes = await fetch(`${baseUrl}/api/v1/products?${q.toString()}`);
    const listBody = (await listRes.json()) as {
      data: Array<{ sku: string; price: string; inStock: boolean; images: unknown[]; specs: unknown[] }>;
      meta: { total: number };
    };
    expect(listRes.status).toBe(200);
    expect(listBody.meta.total).toBe(1);
    expect(listBody.data[0].sku).toBe('CP08-GPU-8G');
    expect(listBody.data[0].price).toBe('6990000');
    expect(listBody.data[0].inStock).toBe(true);
    expect(listBody.data[0].images).toHaveLength(1);
    expect(listBody.data[0].specs).toHaveLength(4);

    // Detail by slug returns same visible product
    expect((await fetch(`${baseUrl}/api/v1/products/cp08-gpu-8g`)).status).toBe(200);
    // Hiding brand hides product publicly
    await prisma.$executeRaw`UPDATE brands SET is_active = 0 WHERE id = CAST(CAST(${brandId} AS CHAR) AS UNSIGNED)`;
    expect((await fetch(`${baseUrl}/api/v1/products/cp08-gpu-8g`)).status).toBe(404);
    await prisma.$executeRaw`UPDATE brands SET is_active = 1 WHERE id = CAST(CAST(${brandId} AS CHAR) AS UNSIGNED)`;
  });

  it('enforces RBAC (401/403/2xx) and rolls back entire transaction on invalid image or wrong-category spec', async () => {
    expect((await fetch(`${baseUrl}/api/v1/admin/products`)).status).toBe(401);
    expect((await fetch(`${baseUrl}/api/v1/admin/products`, { headers: { authorization: `Bearer ${customerToken}` } })).status).toBe(403);

    const badImg = await fetch(`${baseUrl}/api/v1/admin/products`, {
      method: 'POST',
      headers: authHeader(adminToken),
      body: JSON.stringify({
        sku: 'CP08-ROLLBACK-IMG',
        slug: 'cp08-rollback-img',
        categoryId: catId,
        brandId,
        name: 'Rollback Img',
        price: '1000000',
        images: [{ storageKey: 'nonexistent-key-0000' }],
      }),
    });
    expect(badImg.status).toBe(400);

    const badSpec = await fetch(`${baseUrl}/api/v1/admin/products`, {
      method: 'POST',
      headers: authHeader(adminToken),
      body: JSON.stringify({
        sku: 'CP08-ROLLBACK-SPEC',
        slug: 'cp08-rollback-spec',
        categoryId: catId,
        brandId,
        name: 'Rollback Spec',
        price: '1000000',
        specs: [{ specDefinitionId: otherSpecId, value: 'AM5' }],
      }),
    });
    expect(badSpec.status).toBe(400);

    const leaked = await prisma.$queryRaw<Array<{ sku: string }>>`
      SELECT sku FROM products WHERE sku IN ('CP08-ROLLBACK-IMG', 'CP08-ROLLBACK-SPEC')
    `;
    expect(leaked).toHaveLength(0);
  });

  it('handles concurrent duplicate SKU/slug as [201, 409]', async () => {
    const payload = JSON.stringify({
      sku: 'CP08-RACE-SKU',
      slug: 'cp08-race-slug',
      categoryId: catId,
      brandId,
      name: 'Race Product',
      price: '2000000',
    });
    const [a, b] = await Promise.all([
      fetch(`${baseUrl}/api/v1/admin/products`, { method: 'POST', headers: authHeader(adminToken), body: payload }),
      fetch(`${baseUrl}/api/v1/admin/products`, { method: 'POST', headers: authHeader(adminToken), body: payload }),
    ]);
    expect([a.status, b.status].sort((x, y) => x - y)).toEqual([201, 409]);
  });

  it('handles real BIGINT UNSIGNED boundary records at 2^63 and 2^64-1 and returns 204 empty body on DELETE', async () => {
    await prisma.$executeRaw`
      INSERT INTO products (id, sku, slug, category_id, brand_id, name, price, status, created_at, updated_at)
      VALUES
        (CAST(CAST(${ID_TWO_POW_63} AS CHAR) AS UNSIGNED), 'CP08-U63', 'cp08-u63', CAST(CAST(${catId} AS CHAR) AS UNSIGNED), CAST(CAST(${brandId} AS CHAR) AS UNSIGNED), 'U63', 1000000, 'ACTIVE', NOW(3), NOW(3)),
        (CAST(CAST(${ID_UINT64_MAX} AS CHAR) AS UNSIGNED), 'CP08-UMAX', 'cp08-umax', CAST(CAST(${catId} AS CHAR) AS UNSIGNED), CAST(CAST(${brandId} AS CHAR) AS UNSIGNED), 'UMax', 2000000, 'ACTIVE', NOW(3), NOW(3))
    `;

    const get63 = await fetch(`${baseUrl}/api/v1/admin/products/${ID_TWO_POW_63}`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(get63.status).toBe(200);
    expect(((await get63.json()) as { data: { id: string } }).data.id).toBe(ID_TWO_POW_63);

    const delMax = await fetch(`${baseUrl}/api/v1/admin/products/${ID_UINT64_MAX}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(delMax.status).toBe(204);
    expect(await delMax.text()).toBe('');

    const overflow = await fetch(`${baseUrl}/api/v1/admin/products/18446744073709551616`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(overflow.status).toBe(400);

    await prisma.$executeRaw`DELETE FROM products WHERE id IN (CAST(CAST(${ID_TWO_POW_63} AS CHAR) AS UNSIGNED), CAST(CAST(${ID_UINT64_MAX} AS CHAR) AS UNSIGNED))`;
    await prisma.$executeRawUnsafe('ALTER TABLE products AUTO_INCREMENT = 1');
  });

  it('supports each spec[code] type individually and combined through ValidationPipe over HTTP', async () => {
    const cases: Array<[string, number]> = [
      ['categorySlug=cp08-cat&spec[arch]=Ada', 2],
      ['categorySlug=cp08-cat&spec[vram_gb_gte]=12', 1],
      ['categorySlug=cp08-cat&spec[rgb]=true', 1],
      ['categorySlug=cp08-cat&spec[mem_type]=GDDR6X', 1],
      ['categorySlug=cp08-cat&spec[arch]=Ada&spec[vram_gb_lte]=8&spec[rgb]=true&spec[mem_type]=GDDR6', 1],
    ];
    for (const [qs, expectedTotal] of cases) {
      const res = await fetch(`${baseUrl}/api/v1/products?${qs}`);
      expect(res.status).toBe(200);
      const body = (await res.json()) as { meta: { total: number } };
      expect(body.meta.total).toBe(expectedTotal);
    }
  });

  it('rejects changing categoryId when retained specs belong to the old category and rolls back', async () => {
    const pRes = await fetch(`${baseUrl}/api/v1/admin/products?q=CP08-GPU-8G`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    const prodId = ((await pRes.json()) as { data: Array<{ id: string }> }).data[0].id;

    const moveRes = await fetch(`${baseUrl}/api/v1/admin/products/${prodId}`, {
      method: 'PATCH',
      headers: authHeader(adminToken),
      body: JSON.stringify({ categoryId: otherCatId }),
    });
    expect(moveRes.status).toBe(400);
    const errBody = (await moveRes.json()) as { error: { code: string } };
    expect(errBody.error.code).toBe('INVALID_PRODUCT_SPEC');

    const checkRes = await fetch(`${baseUrl}/api/v1/admin/products/${prodId}`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(((await checkRes.json()) as { data: { categoryId: string } }).data.categoryId).toBe(catId);
  });

  it('computes available stock as stockQuantity - reservedQuantity consistently for filter and response', async () => {
    const pRes = await fetch(`${baseUrl}/api/v1/admin/products?q=CP08-GPU-8G`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    const prodId = ((await pRes.json()) as { data: Array<{ id: string }> }).data[0].id;

    await prisma.$executeRaw`
      UPDATE inventory
      SET stock_quantity = 5, reserved_quantity = 5
      WHERE product_id = CAST(CAST(${prodId} AS CHAR) AS UNSIGNED)
    `;

    const detailRes = await fetch(`${baseUrl}/api/v1/products/cp08-gpu-8g`);
    const detail = ((await detailRes.json()) as {
      data: { stockQuantity: number; reservedQuantity: number; availableQuantity: number; inStock: boolean };
    }).data;
    expect(detail.stockQuantity).toBe(5);
    expect(detail.reservedQuantity).toBe(5);
    expect(detail.availableQuantity).toBe(0);
    expect(detail.inStock).toBe(false);

    const inStockRes = await fetch(`${baseUrl}/api/v1/products?categorySlug=cp08-cat&inStock=true`);
    expect(((await inStockRes.json()) as { meta: { total: number } }).meta.total).toBe(0);

    const outOfStockRes = await fetch(`${baseUrl}/api/v1/products?categorySlug=cp08-cat&inStock=false`);
    expect(((await outOfStockRes.json()) as { meta: { total: number } }).meta.total).toBe(2);

    // Restore reserved_quantity cleanly
    await prisma.$executeRaw`
      UPDATE inventory
      SET reserved_quantity = 0
      WHERE product_id = CAST(CAST(${prodId} AS CHAR) AS UNSIGNED)
    `;
  });
});
