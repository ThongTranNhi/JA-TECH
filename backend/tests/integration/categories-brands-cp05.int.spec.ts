import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';
import { resolveTestDatabaseUrl } from './verify-test-db';

const execFileAsync = promisify(execFile);

const PASS = 'Cp05StrongPass!123';
const EMAIL_CUSTOMER = '__cp05_customer@example.local';
const EMAIL_STAFF = '__cp05_staff@example.local';
const EMAIL_ADMIN = '__cp05_admin@example.local';

describe('CP-05 Categories & Brands (integration on isolated test MySQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let baseUrl: string;
  let testDbUrl: string;
  let previousDatabaseUrl: string | undefined;

  beforeAll(async () => {
    testDbUrl = resolveTestDatabaseUrl();
    previousDatabaseUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = testDbUrl;
    if (!process.env.JWT_ACCESS_SECRET) {
      process.env.JWT_ACCESS_SECRET = 'cp05-integration-ephemeral-secret-32-chars!';
    }

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);
    baseUrl = await app.getUrl();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    try {
      if (prisma) {
        await prisma.$executeRaw`
          DELETE FROM categories WHERE slug LIKE 'cp05-test-%'
        `;
        await prisma.$executeRaw`
          DELETE FROM brands WHERE slug LIKE 'cp05-test-%'
        `;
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

  it('verifies seed idempotency, public tree visibility, RBAC, 409 conflicts, concurrent cycle prevention, boundary IDs, and 204 deletes', async () => {
    // 1. Register CUSTOMER, STAFF, ADMIN users
    const register = async (email: string) => {
      const r = await fetch(`${baseUrl}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password: PASS, fullName: 'CP05 User' }),
      });
      const b = (await r.json()) as { data: { accessToken: string; user: { id: string } } };
      return b.data;
    };
    const customer = await register(EMAIL_CUSTOMER);
    const staff = await register(EMAIL_STAFF);
    const admin = await register(EMAIL_ADMIN);

    await prisma.$executeRaw`UPDATE users SET role_id = (SELECT id FROM roles WHERE code = 'STAFF') WHERE id = CAST(CAST(${staff.user.id} AS CHAR) AS UNSIGNED)`;
    await prisma.$executeRaw`UPDATE users SET role_id = (SELECT id FROM roles WHERE code = 'ADMIN') WHERE id = CAST(CAST(${admin.user.id} AS CHAR) AS UNSIGNED)`;

    // 2. Public pagination on seeded 9 categories and 12 brands
    const catsRes = await fetch(`${baseUrl}/api/v1/categories?page=1&pageSize=5`);
    const catsBody = (await catsRes.json()) as { data: Array<{ id: string; slug: string }>; meta: { total: number; totalPages: number } };
    expect(catsRes.status).toBe(200);
    expect(catsBody.meta.total).toBe(9);
    expect(catsBody.meta.totalPages).toBe(2);
    expect(typeof catsBody.data[0].id).toBe('string');

    const brandsRes = await fetch(`${baseUrl}/api/v1/brands?page=1&pageSize=20`);
    const brandsBody = (await brandsRes.json()) as { data: Array<{ id: string; slug: string }>; meta: { total: number } };
    expect(brandsRes.status).toBe(200);
    expect(brandsBody.meta.total).toBe(12);

    // 3. Re-running seed preserves edited names and soft-deleted rows
    await prisma.$executeRaw`UPDATE categories SET name = 'CPU Edited' WHERE slug = 'cpu'`;
    await prisma.$executeRaw`UPDATE brands SET deleted_at = NOW(3) WHERE slug = 'wd'`;
    await execFileAsync(process.execPath, [require.resolve('ts-node/dist/bin.js'), 'prisma/seed/seed.ts'], {
      cwd: process.cwd(),
      env: { ...process.env, NODE_ENV: 'test', DATABASE_URL: testDbUrl },
    });
    const cpuDetail = await fetch(`${baseUrl}/api/v1/categories/cpu`);
    const cpuBody = (await cpuDetail.json()) as { data: { name: string } };
    expect(cpuBody.data.name).toBe('CPU Edited');
    const wdDetail = await fetch(`${baseUrl}/api/v1/brands/wd`);
    await wdDetail.text();
    expect(wdDetail.status).toBe(404);
    // Restore seeded cpu/wd cleanly
    await prisma.$executeRaw`UPDATE categories SET name = 'CPU' WHERE slug = 'cpu'`;
    await prisma.$executeRaw`UPDATE brands SET deleted_at = NULL WHERE slug = 'wd'`;

    // 4. RBAC: 401 (no token), 403 (CUSTOMER), 201 (STAFF)
    const noAuth = await fetch(`${baseUrl}/api/v1/admin/brands`, { method: 'POST' });
    await noAuth.text();
    expect(noAuth.status).toBe(401);

    const custCreate = await fetch(`${baseUrl}/api/v1/admin/brands`, {
      method: 'POST',
      headers: { authorization: `Bearer ${customer.accessToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ slug: 'cp05-test-deny', name: 'Deny' }),
    });
    expect(custCreate.status).toBe(403);

    // 5. Boundary ID checks (overflow -> 400, valid > INT64 missing -> 404)
    const overflow = await fetch(`${baseUrl}/api/v1/admin/categories/18446744073709551616`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${staff.accessToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Nope' }),
    });
    expect(overflow.status).toBe(400);

    const missingHigh = await fetch(`${baseUrl}/api/v1/admin/brands/9223372036854775808`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${admin.accessToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Nope' }),
    });
    expect(missingHigh.status).toBe(404);

    // 6. Category tree: parent -> child -> grandchild + duplicate slug 409 + concurrent cycle prevention
    const createCat = async (slug: string, parentId?: string) => {
      const r = await fetch(`${baseUrl}/api/v1/admin/categories`, {
        method: 'POST',
        headers: { authorization: `Bearer ${staff.accessToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ slug, name: slug, parentId: parentId ?? null }),
      });
      return { status: r.status, body: (await r.json()) as { data: { id: string; parentId: string | null } } };
    };
    const root = await createCat('cp05-test-root');
    expect(root.status).toBe(201);
    const dupCat = await createCat('cp05-test-root');
    expect(dupCat.status).toBe(409);

    const child = await createCat('cp05-test-child', root.body.data.id);
    const grandchild = await createCat('cp05-test-grandchild', child.body.data.id);
    expect(grandchild.body.data.parentId).toBe(child.body.data.id);

    // Deactivating root hides child & grandchild publicly
    await fetch(`${baseUrl}/api/v1/admin/categories/${root.body.data.id}`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${staff.accessToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ isActive: false }),
    });
    expect((await fetch(`${baseUrl}/api/v1/categories/cp05-test-child`)).status).toBe(404);
    expect((await fetch(`${baseUrl}/api/v1/categories/cp05-test-grandchild`)).status).toBe(404);

    // Delete parent with active child -> 409
    const delWithChild = await fetch(`${baseUrl}/api/v1/admin/categories/${root.body.data.id}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${staff.accessToken}` },
    });
    expect(delWithChild.status).toBe(409);

    // Concurrent reparenting cycle check between two independent roots
    const nodeA = await createCat('cp05-test-node-a');
    const nodeB = await createCat('cp05-test-node-b');
    const [pA, pB] = await Promise.all([
      fetch(`${baseUrl}/api/v1/admin/categories/${nodeA.body.data.id}`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${admin.accessToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ parentId: nodeB.body.data.id }),
      }),
      fetch(`${baseUrl}/api/v1/admin/categories/${nodeB.body.data.id}`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${admin.accessToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ parentId: nodeA.body.data.id }),
      }),
    ]);
    expect([pA.status, pB.status].sort((a, b) => a - b)).toEqual([200, 422]);

    // Soft-delete leaf brand returns 204 with empty body
    const brandCreate = await fetch(`${baseUrl}/api/v1/admin/brands`, {
      method: 'POST',
      headers: { authorization: `Bearer ${admin.accessToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ slug: 'cp05-test-brand', name: 'CP05 Brand' }),
    });
    const brandId = ((await brandCreate.json()) as { data: { id: string } }).data.id;
    const brandDel = await fetch(`${baseUrl}/api/v1/admin/brands/${brandId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${admin.accessToken}` },
    });
    expect(brandDel.status).toBe(204);
    expect(await brandDel.text()).toBe('');

    // Regression 1: Concurrent create child + soft-delete parent never leaves active child under deleted parent
    const raceParent = await createCat('cp05-test-race-parent');
    expect(raceParent.status).toBe(201);
    const [childRace, deleteRace] = await Promise.all([
      createCat('cp05-test-race-child', raceParent.body.data.id),
      fetch(`${baseUrl}/api/v1/admin/categories/${raceParent.body.data.id}`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${admin.accessToken}` },
      }),
    ]);
    const outcomePair = `${childRace.status}:${deleteRace.status}`;
    expect(['201:409', '404:204']).toContain(outcomePair);
    const orphaned = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT CAST(c.id AS CHAR) AS id
      FROM categories c
      INNER JOIN categories p ON p.id = c.parent_id
      WHERE c.slug = 'cp05-test-race-child' AND c.deleted_at IS NULL AND p.deleted_at IS NOT NULL
    `;
    expect(orphaned).toHaveLength(0);

    // Regression 2: Concurrent duplicate slug creation maps unique DB violation to 409 (never 500)
    const [dupA, dupB] = await Promise.all([
      fetch(`${baseUrl}/api/v1/admin/brands`, {
        method: 'POST',
        headers: { authorization: `Bearer ${admin.accessToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ slug: 'cp05-test-dup-brand', name: 'Dup A' }),
      }),
      fetch(`${baseUrl}/api/v1/admin/brands`, {
        method: 'POST',
        headers: { authorization: `Bearer ${admin.accessToken}`, 'content-type': 'application/json' },
        body: JSON.stringify({ slug: 'cp05-test-dup-brand', name: 'Dup B' }),
      }),
    ]);
    expect([dupA.status, dupB.status].sort((a, b) => a - b)).toEqual([201, 409]);
  }, 45000);
});
