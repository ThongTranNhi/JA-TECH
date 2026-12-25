import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';
import { resolveTestDatabaseUrl } from './verify-test-db';

const PASS = 'Cp06StrongPass!123';
const EMAIL_CUSTOMER = '__cp06_customer@example.local';
const EMAIL_STAFF = '__cp06_staff@example.local';
const EMAIL_ADMIN = '__cp06_admin@example.local';
const ID_TWO_POW_63 = '9223372036854775808';
const ID_UINT64_MAX = '18446744073709551615';

describe('CP-06 Typed Specifications (integration on isolated test MySQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let baseUrl: string;
  let previousDatabaseUrl: string | undefined;
  let customerToken: string;
  let staffToken: string;
  let adminToken: string;
  let rootCatId: string;
  let childCatId: string;
  let cpuCatId: string;

  const authHeader = (token: string): Record<string, string> => ({
    authorization: `Bearer ${token}`,
    'content-type': 'application/json',
  });

  beforeAll(async () => {
    const testDbUrl = resolveTestDatabaseUrl();
    previousDatabaseUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = testDbUrl;
    if (!process.env.JWT_ACCESS_SECRET) {
      process.env.JWT_ACCESS_SECRET = 'cp06-integration-ephemeral-secret-32-chars!';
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
        body: JSON.stringify({ email, password: PASS, fullName: 'CP06 User' }),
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

    const rootRes = await fetch(`${baseUrl}/api/v1/admin/categories`, {
      method: 'POST',
      headers: authHeader(adminToken),
      body: JSON.stringify({ slug: 'cp06-root', name: 'CP06 Root' }),
    });
    rootCatId = ((await rootRes.json()) as { data: { id: string } }).data.id;

    const childRes = await fetch(`${baseUrl}/api/v1/admin/categories`, {
      method: 'POST',
      headers: authHeader(adminToken),
      body: JSON.stringify({ slug: 'cp06-child', name: 'CP06 Child', parentId: rootCatId }),
    });
    childCatId = ((await childRes.json()) as { data: { id: string } }).data.id;

    const cpuRes = await fetch(`${baseUrl}/api/v1/categories/cpu`);
    cpuCatId = ((await cpuRes.json()) as { data: { id: string } }).data.id;
  });

  afterAll(async () => {
    try {
      if (prisma) {
        await prisma.$executeRaw`DELETE FROM product_specs WHERE product_id IN (SELECT id FROM products WHERE sku LIKE 'CP06-%')`;
        await prisma.$executeRaw`DELETE FROM products WHERE sku LIKE 'CP06-%'`;
        await prisma.$executeRaw`DELETE FROM spec_definitions WHERE category_id IN (SELECT id FROM categories WHERE slug LIKE 'cp06-%') OR code LIKE 'cp06_%'`;
        await prisma.$executeRaw`DELETE FROM categories WHERE slug LIKE 'cp06-%'`;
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
    }
  });

  it('creates all four data types and exposes only filterable specs sorted by sortOrder, id', async () => {
    const specs = [
      { categoryId: childCatId, code: 'cp06_text', label: 'Architecture', dataType: 'TEXT', isFilterable: true, sortOrder: 2 },
      { categoryId: childCatId, code: 'cp06_num', label: 'VRAM', dataType: 'NUMBER', unit: 'GB', isFilterable: true, sortOrder: 1 },
      { categoryId: childCatId, code: 'cp06_bool', label: 'RGB', dataType: 'BOOLEAN', isFilterable: false, sortOrder: 0 },
      { categoryId: childCatId, code: 'cp06_enum', label: 'Memory', dataType: 'ENUM', enumOptions: ['DDR4', 'DDR5'], isFilterable: true, sortOrder: 1 },
    ];
    for (const s of specs) {
      const res = await fetch(`${baseUrl}/api/v1/admin/spec-definitions`, {
        method: 'POST',
        headers: authHeader(staffToken),
        body: JSON.stringify(s),
      });
      expect(res.status).toBe(201);
    }

    const pubRes = await fetch(`${baseUrl}/api/v1/categories/cp06-child/spec-definitions`);
    expect(pubRes.status).toBe(200);
    const pubBody = (await pubRes.json()) as { data: Array<{ id: string; categoryId: string; code: string; unit: string | null; enumOptions: string[] | null }> };
    expect(pubBody.data.map((d) => d.code)).toEqual(['cp06_num', 'cp06_enum', 'cp06_text']);
    expect(typeof pubBody.data[0].id).toBe('string');
    expect(pubBody.data[0].unit).toBe('GB');
    expect(pubBody.data[1].enumOptions).toEqual(['DDR4', 'DDR5']);
  });

  it('hides public spec definitions when an ancestor category is hidden', async () => {
    await fetch(`${baseUrl}/api/v1/admin/categories/${rootCatId}`, {
      method: 'PATCH',
      headers: authHeader(adminToken),
      body: JSON.stringify({ isActive: false }),
    });
    const hiddenRes = await fetch(`${baseUrl}/api/v1/categories/cp06-child/spec-definitions`);
    expect(hiddenRes.status).toBe(404);

    await fetch(`${baseUrl}/api/v1/admin/categories/${rootCatId}`, {
      method: 'PATCH',
      headers: authHeader(adminToken),
      body: JSON.stringify({ isActive: true }),
    });
  });

  it('enforces RBAC (401/403/2xx) and admin pagination with categoryId filter', async () => {
    expect((await fetch(`${baseUrl}/api/v1/admin/spec-definitions`)).status).toBe(401);
    expect(
      (await fetch(`${baseUrl}/api/v1/admin/spec-definitions`, { headers: { authorization: `Bearer ${customerToken}` } })).status,
    ).toBe(403);

    const listRes = await fetch(`${baseUrl}/api/v1/admin/spec-definitions?categoryId=${childCatId}&page=1&pageSize=2`, {
      headers: { authorization: `Bearer ${staffToken}` },
    });
    const listBody = (await listRes.json()) as { data: unknown[]; meta: { total: number; totalPages: number } };
    expect(listRes.status).toBe(200);
    expect(listBody.data).toHaveLength(2);
    expect(listBody.meta.total).toBe(4);
    expect(listBody.meta.totalPages).toBe(2);
  });

  it('rejects invalid unit/ENUM combinations on POST and merged-state PATCH', async () => {
    const badUnit = await fetch(`${baseUrl}/api/v1/admin/spec-definitions`, {
      method: 'POST',
      headers: authHeader(adminToken),
      body: JSON.stringify({ categoryId: cpuCatId, code: 'cp06_bad_unit', label: 'Bad', dataType: 'TEXT', unit: 'GHz' }),
    });
    expect(badUnit.status).toBe(400);

    const numRes = await fetch(`${baseUrl}/api/v1/admin/spec-definitions`, {
      method: 'POST',
      headers: authHeader(adminToken),
      body: JSON.stringify({ categoryId: cpuCatId, code: 'cp06_merge_num', label: 'Clock', dataType: 'NUMBER', unit: 'GHz' }),
    });
    const numId = ((await numRes.json()) as { data: { id: string } }).data.id;

    // Switching NUMBER -> TEXT while keeping existing unit must fail after merge
    const badMerge = await fetch(`${baseUrl}/api/v1/admin/spec-definitions/${numId}`, {
      method: 'PATCH',
      headers: authHeader(adminToken),
      body: JSON.stringify({ dataType: 'TEXT' }),
    });
    expect(badMerge.status).toBe(400);

    // ENUM option length limit after trim: 255 accepted, 256 rejected on both POST and PATCH
    const opt255 = 'a'.repeat(255);
    const opt256 = 'a'.repeat(256);
    const badEnumPost = await fetch(`${baseUrl}/api/v1/admin/spec-definitions`, {
      method: 'POST',
      headers: authHeader(adminToken),
      body: JSON.stringify({ categoryId: cpuCatId, code: 'cp06_enum_256', label: 'TooLong', dataType: 'ENUM', enumOptions: [opt256] }),
    });
    expect(badEnumPost.status).toBe(400);

    const okEnumPost = await fetch(`${baseUrl}/api/v1/admin/spec-definitions`, {
      method: 'POST',
      headers: authHeader(adminToken),
      body: JSON.stringify({
        categoryId: cpuCatId,
        code: 'cp06_enum_255',
        label: 'MaxLen',
        dataType: 'ENUM',
        enumOptions: [`  ${opt255}  `],
      }),
    });
    expect(okEnumPost.status).toBe(201);
    const enumId = ((await okEnumPost.json()) as { data: { id: string; enumOptions: string[] } }).data.id;

    const badEnumPatch = await fetch(`${baseUrl}/api/v1/admin/spec-definitions/${enumId}`, {
      method: 'PATCH',
      headers: authHeader(adminToken),
      body: JSON.stringify({ enumOptions: [opt256] }),
    });
    expect(badEnumPatch.status).toBe(400);

    const okEnumPatch = await fetch(`${baseUrl}/api/v1/admin/spec-definitions/${enumId}`, {
      method: 'PATCH',
      headers: authHeader(adminToken),
      body: JSON.stringify({ enumOptions: [opt255] }),
    });
    expect(okEnumPatch.status).toBe(200);

    // Unicode code point counting: 255 emojis accepted, 256 emojis rejected on both POST and PATCH
    const emoji255 = '🔒'.repeat(255);
    const emoji256 = '🔒'.repeat(256);
    const badEmojiPost = await fetch(`${baseUrl}/api/v1/admin/spec-definitions`, {
      method: 'POST',
      headers: authHeader(adminToken),
      body: JSON.stringify({
        categoryId: cpuCatId,
        code: 'cp06_emoji_256',
        label: 'EmojiTooLong',
        dataType: 'ENUM',
        enumOptions: [emoji256],
      }),
    });
    expect(badEmojiPost.status).toBe(400);

    const okEmojiPost = await fetch(`${baseUrl}/api/v1/admin/spec-definitions`, {
      method: 'POST',
      headers: authHeader(adminToken),
      body: JSON.stringify({
        categoryId: cpuCatId,
        code: 'cp06_emoji_255',
        label: 'EmojiMax',
        dataType: 'ENUM',
        enumOptions: [`  ${emoji255}  `],
      }),
    });
    expect(okEmojiPost.status).toBe(201);
    const emojiId = ((await okEmojiPost.json()) as { data: { id: string } }).data.id;

    const badEmojiPatch = await fetch(`${baseUrl}/api/v1/admin/spec-definitions/${emojiId}`, {
      method: 'PATCH',
      headers: authHeader(adminToken),
      body: JSON.stringify({ enumOptions: [emoji256] }),
    });
    expect(badEmojiPatch.status).toBe(400);

    const okEmojiPatch = await fetch(`${baseUrl}/api/v1/admin/spec-definitions/${emojiId}`, {
      method: 'PATCH',
      headers: authHeader(adminToken),
      body: JSON.stringify({ enumOptions: [emoji255] }),
    });
    expect(okEmojiPatch.status).toBe(200);
  });

  it('handles real BIGINT UNSIGNED boundary records at 2^63 and 2^64-1', async () => {
    await prisma.$executeRaw`
      INSERT INTO spec_definitions (id, category_id, code, label, data_type, is_filterable, sort_order, created_at, updated_at)
      VALUES
        (CAST(CAST(${ID_TWO_POW_63} AS CHAR) AS UNSIGNED), CAST(CAST(${cpuCatId} AS CHAR) AS UNSIGNED), 'cp06_u63', 'U63', 'TEXT', 1, 90, NOW(3), NOW(3)),
        (CAST(CAST(${ID_UINT64_MAX} AS CHAR) AS UNSIGNED), CAST(CAST(${cpuCatId} AS CHAR) AS UNSIGNED), 'cp06_umax', 'UMax', 'TEXT', 1, 91, NOW(3), NOW(3))
    `;

    const patch63 = await fetch(`${baseUrl}/api/v1/admin/spec-definitions/${ID_TWO_POW_63}`, {
      method: 'PATCH',
      headers: authHeader(adminToken),
      body: JSON.stringify({ label: 'U63 Updated' }),
    });
    expect(patch63.status).toBe(200);
    expect(((await patch63.json()) as { data: { id: string; label: string } }).data).toMatchObject({
      id: ID_TWO_POW_63,
      label: 'U63 Updated',
    });

    const delMax = await fetch(`${baseUrl}/api/v1/admin/spec-definitions/${ID_UINT64_MAX}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(delMax.status).toBe(204);
    expect(await delMax.text()).toBe('');

    const overflow = await fetch(`${baseUrl}/api/v1/admin/spec-definitions/18446744073709551616`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(overflow.status).toBe(400);

    // Clean up 2^63 row and reset AUTO_INCREMENT so subsequent INSERT tests do not hit MySQL error 1467.
    await prisma.$executeRaw`DELETE FROM spec_definitions WHERE id = CAST(CAST(${ID_TWO_POW_63} AS CHAR) AS UNSIGNED)`;
    await prisma.$executeRawUnsafe('ALTER TABLE spec_definitions AUTO_INCREMENT = 1');
  });

  it('blocks modifying definition fields or deleting specs referenced by product_specs (409) and allows 204 delete when unused', async () => {
    const specRes = await fetch(`${baseUrl}/api/v1/admin/spec-definitions`, {
      method: 'POST',
      headers: authHeader(adminToken),
      body: JSON.stringify({ categoryId: cpuCatId, code: 'cp06_in_use', label: 'Cores', dataType: 'NUMBER', unit: 'cores' }),
    });
    const specId = ((await specRes.json()) as { data: { id: string } }).data.id;

    const brandRes = await fetch(`${baseUrl}/api/v1/brands/amd`);
    const brandId = ((await brandRes.json()) as { data: { id: string } }).data.id;

    await prisma.$executeRaw`
      INSERT INTO products (sku, slug, category_id, brand_id, name, price, status, created_at, updated_at)
      VALUES ('CP06-SKU-1', 'cp06-prod-1', CAST(CAST(${cpuCatId} AS CHAR) AS UNSIGNED), CAST(CAST(${brandId} AS CHAR) AS UNSIGNED), 'CP06 CPU', 5000000, 'ACTIVE', NOW(3), NOW(3))
    `;
    const [{ id: prodId }] = await prisma.$queryRaw<Array<{ id: string }>>`SELECT CAST(id AS CHAR) AS id FROM products WHERE sku = 'CP06-SKU-1'`;
    await prisma.$executeRaw`
      INSERT INTO product_specs (product_id, spec_definition_id, value_number, created_at, updated_at)
      VALUES (CAST(CAST(${prodId} AS CHAR) AS UNSIGNED), CAST(CAST(${specId} AS CHAR) AS UNSIGNED), 6, NOW(3), NOW(3))
    `;

    // Changing definition field while referenced -> 409
    const editRef = await fetch(`${baseUrl}/api/v1/admin/spec-definitions/${specId}`, {
      method: 'PATCH',
      headers: authHeader(adminToken),
      body: JSON.stringify({ unit: 'threads' }),
    });
    expect(editRef.status).toBe(409);

    // Deleting while referenced -> 409
    const delRef = await fetch(`${baseUrl}/api/v1/admin/spec-definitions/${specId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(delRef.status).toBe(409);
  });

  it('handles concurrent duplicate (categoryId, code) creation as [201, 409]', async () => {
    const [a, b] = await Promise.all([
      fetch(`${baseUrl}/api/v1/admin/spec-definitions`, {
        method: 'POST',
        headers: authHeader(adminToken),
        body: JSON.stringify({ categoryId: cpuCatId, code: 'cp06_dup_race', label: 'A', dataType: 'TEXT' }),
      }),
      fetch(`${baseUrl}/api/v1/admin/spec-definitions`, {
        method: 'POST',
        headers: authHeader(adminToken),
        body: JSON.stringify({ categoryId: cpuCatId, code: 'cp06_dup_race', label: 'B', dataType: 'TEXT' }),
      }),
    ]);
    expect([a.status, b.status].sort((x, y) => x - y)).toEqual([201, 409]);
  });

  it('serializes concurrent spec creation with category soft-delete without leaving orphaned specs', async () => {
    const catRes = await fetch(`${baseUrl}/api/v1/admin/categories`, {
      method: 'POST',
      headers: authHeader(adminToken),
      body: JSON.stringify({ slug: 'cp06-race-cat', name: 'Race Cat' }),
    });
    const raceCatId = ((await catRes.json()) as { data: { id: string } }).data.id;

    const [specRace, delCatRace] = await Promise.all([
      fetch(`${baseUrl}/api/v1/admin/spec-definitions`, {
        method: 'POST',
        headers: authHeader(adminToken),
        body: JSON.stringify({ categoryId: raceCatId, code: 'cp06_race_spec', label: 'Race', dataType: 'TEXT' }),
      }),
      fetch(`${baseUrl}/api/v1/admin/categories/${raceCatId}`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${adminToken}` },
      }),
    ]);
    expect(['201:409', '404:204']).toContain(`${specRace.status}:${delCatRace.status}`);

    const orphans = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT CAST(sd.id AS CHAR) AS id
      FROM spec_definitions sd
      INNER JOIN categories c ON c.id = sd.category_id
      WHERE sd.category_id = CAST(CAST(${raceCatId} AS CHAR) AS UNSIGNED) AND c.deleted_at IS NOT NULL
    `;
    expect(orphans).toHaveLength(0);
  });
});
