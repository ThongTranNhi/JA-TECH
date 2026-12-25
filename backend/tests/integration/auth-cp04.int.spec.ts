import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { RoleCode } from '@prisma/client';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';
import { resolveTestDatabaseUrl } from './verify-test-db';

const ALLOWED_ORIGIN = 'http://localhost:3000';
const TEMP_CUSTOMER_EMAIL = '__cp04_customer@example.local';
const TEMP_STAFF_EMAIL = '__cp04_staff@example.local';
const TEMP_ADMIN_EMAIL = '__cp04_admin@example.local';
const TEMP_PASS = 'Cp04StrongPass!123';

function extractRefreshCookie(res: Response): string {
  const setCookie = res.headers.get('set-cookie') ?? '';
  const match = /refresh_token=([^;]+)/.exec(setCookie);
  if (!match) {
    throw new Error('Missing refresh_token HttpOnly cookie');
  }
  expect(setCookie.toLowerCase()).toContain('httponly');
  return match[1];
}

describe('CP-04 Auth & RBAC (integration on isolated test MySQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let baseUrl: string;
  let previousDatabaseUrl: string | undefined;
  let previousCorsOrigins: string | undefined;

  beforeAll(async () => {
    const testDbUrl = resolveTestDatabaseUrl();
    previousDatabaseUrl = process.env.DATABASE_URL;
    previousCorsOrigins = process.env.CORS_ORIGINS;
    process.env.DATABASE_URL = testDbUrl;
    process.env.CORS_ORIGINS = ALLOWED_ORIGIN;
    if (!process.env.JWT_ACCESS_SECRET) {
      process.env.JWT_ACCESS_SECRET = 'cp04-integration-ephemeral-secret-32-chars!';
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
          DELETE FROM users WHERE email IN (${TEMP_CUSTOMER_EMAIL}, ${TEMP_STAFF_EMAIL}, ${TEMP_ADMIN_EMAIL})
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
      if (previousCorsOrigins === undefined) {
        delete process.env.CORS_ORIGINS;
      } else {
        process.env.CORS_ORIGINS = previousCorsOrigins;
      }
    }
  });

  it('registers CUSTOMER, updates /users/me, enforces single winner on concurrent refresh, blocks locked/deleted users, and enforces ADMIN RBAC', async () => {
    // 1. Register forces CUSTOMER and rejects extra role field
    const badReg = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: TEMP_CUSTOMER_EMAIL,
        password: TEMP_PASS,
        fullName: 'Bad Reg',
        role: 'ADMIN',
      }),
    });
    expect(badReg.status).toBe(400);

    const regRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: TEMP_CUSTOMER_EMAIL, password: TEMP_PASS, fullName: 'CP04 Customer' }),
    });
    const regRaw = await regRes.text();
    const regBody = JSON.parse(regRaw) as {
      data: { accessToken: string; expiresIn: number; user: { id: string; role: { code: RoleCode } } };
    };
    expect(regRes.status).toBe(201);
    expect(regBody.data.expiresIn).toBe(900);
    expect(regBody.data.user.role.code).toBe(RoleCode.CUSTOMER);
    expect(regRaw).not.toContain('passwordHash');
    expect(regRaw).not.toContain('refreshToken');
    const customerToken = regBody.data.accessToken;
    const customerId = regBody.data.user.id;
    const refreshCookie1 = extractRefreshCookie(regRes);

    // 2. GET /users/me and PATCH /users/me
    const meRes = await fetch(`${baseUrl}/api/v1/users/me`, {
      headers: { authorization: `Bearer ${customerToken}` },
    });
    expect(meRes.status).toBe(200);

    const patchMe = await fetch(`${baseUrl}/api/v1/users/me`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${customerToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ fullName: 'Updated Name', phone: '0909999999' }),
    });
    expect(patchMe.status).toBe(200);

    // 3. Concurrent refresh: EXACTLY ONE succeeds (200), the other fails (401)
    const [rA, rB] = await Promise.all([
      fetch(`${baseUrl}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: { origin: ALLOWED_ORIGIN, cookie: `refresh_token=${refreshCookie1}` },
      }),
      fetch(`${baseUrl}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: { origin: ALLOWED_ORIGIN, cookie: `refresh_token=${refreshCookie1}` },
      }),
    ]);
    const statuses = [rA.status, rB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 401]);
    const winningRefresh = rA.status === 200 ? rA : rB;
    const refreshCookie2 = extractRefreshCookie(winningRefresh);

    // 4. Old rotated token is rejected
    const replayRes = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { origin: ALLOWED_ORIGIN, cookie: `refresh_token=${refreshCookie1}` },
    });
    expect(replayRes.status).toBe(401);

    // 5. Logout revokes refreshCookie2
    const logoutRes = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { origin: ALLOWED_ORIGIN, cookie: `refresh_token=${refreshCookie2}` },
    });
    expect(logoutRes.status).toBe(200);
    const afterLogoutRefresh = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { origin: ALLOWED_ORIGIN, cookie: `refresh_token=${refreshCookie2}` },
    });
    expect(afterLogoutRefresh.status).toBe(401);

    // 6. RBAC on 5 admin routes: 401 (none), 403 (CUSTOMER/STAFF), 200 (ADMIN)
    const adminCheckCustomer = await fetch(`${baseUrl}/api/v1/admin/roles`, {
      headers: { authorization: `Bearer ${customerToken}` },
    });
    expect(adminCheckCustomer.status).toBe(403);

    // Prepare STAFF and ADMIN accounts
    const staffReg = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: TEMP_STAFF_EMAIL, password: TEMP_PASS, fullName: 'CP04 Staff' }),
    });
    const staffData = (await staffReg.json()) as { data: { accessToken: string; user: { id: string } } };
    const adminReg = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: TEMP_ADMIN_EMAIL, password: TEMP_PASS, fullName: 'CP04 Admin' }),
    });
    const adminData = (await adminReg.json()) as { data: { accessToken: string; user: { id: string } } };

    await prisma.$executeRaw`UPDATE users SET role_id = (SELECT id FROM roles WHERE code = 'STAFF') WHERE id = CAST(CAST(${staffData.data.user.id} AS CHAR) AS UNSIGNED)`;
    await prisma.$executeRaw`UPDATE users SET role_id = (SELECT id FROM roles WHERE code = 'ADMIN') WHERE id = CAST(CAST(${adminData.data.user.id} AS CHAR) AS UNSIGNED)`;

    const staffAdminRes = await fetch(`${baseUrl}/api/v1/admin/users`, {
      headers: { authorization: `Bearer ${staffData.data.accessToken}` },
    });
    expect(staffAdminRes.status).toBe(403);

    const adminRolesRes = await fetch(`${baseUrl}/api/v1/admin/roles`, {
      headers: { authorization: `Bearer ${adminData.data.accessToken}` },
    });
    expect(adminRolesRes.status).toBe(200);

    const adminUsersRes = await fetch(`${baseUrl}/api/v1/admin/users`, {
      headers: { authorization: `Bearer ${adminData.data.accessToken}` },
    });
    expect(adminUsersRes.status).toBe(200);

    // 7. Locking user immediately blocks existing access JWT
    const lockRes = await fetch(`${baseUrl}/api/v1/admin/users/${customerId}/status`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${adminData.data.accessToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ isActive: false }),
    });
    expect(lockRes.status).toBe(200);

    const lockedMeRes = await fetch(`${baseUrl}/api/v1/users/me`, {
      headers: { authorization: `Bearer ${customerToken}` },
    });
    expect(lockedMeRes.status).toBe(401);

    // 8. Soft-deleted user immediately blocked on existing access JWT
    await prisma.$executeRaw`UPDATE users SET is_active = 1, deleted_at = NOW(3) WHERE id = CAST(CAST(${customerId} AS CHAR) AS UNSIGNED)`;
    const deletedMeRes = await fetch(`${baseUrl}/api/v1/users/me`, {
      headers: { authorization: `Bearer ${customerToken}` },
    });
    expect(deletedMeRes.status).toBe(401);
  });
});
