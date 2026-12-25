import { BadRequestException, INestApplicationContext, NotFoundException } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { RoleCode } from '@prisma/client';
import { AppModule } from '../../src/app.module';
import { RolesService } from '../../src/modules/roles/roles.service';
import { UsersService } from '../../src/modules/users/users.service';
import { PrismaService } from '../../src/prisma/prisma.service';

import { resolveTestDatabaseUrl } from './verify-test-db';

const ID_TWO_POW_63 = '9223372036854775808';
const ID_UINT64_MAX = '18446744073709551615';
const ID_OVERFLOW = '18446744073709551616';

const TEMP_EMAIL_63 = '__cp03_u63@example.local';
const TEMP_EMAIL_MAX = '__cp03_umax@example.local';

describe('BIGINT UNSIGNED existing records (2^63 and 2^64-1)', () => {
  let ctx: INestApplicationContext;
  let prisma: PrismaService;
  let rolesService: RolesService;
  let usersService: UsersService;
  beforeAll(async () => {
    const baseUrl = resolveTestDatabaseUrl();
    const isolatedDb = process.env.JA_TECH_TEST_DB_NAME;
    if (isolatedDb && isolatedDb !== 'cp03_boundary_test') {
      throw new Error('Unsupported isolated database name for boundary suite.');
    }
    const parsed = new URL(baseUrl);
    if (isolatedDb) {
      parsed.pathname = `/${isolatedDb}`;
    }
    process.env.DATABASE_URL = parsed.toString();

    ctx = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
    prisma = ctx.get(PrismaService);
    rolesService = ctx.get(RolesService);
    usersService = ctx.get(UsersService);

    const existingRoles = await rolesService.listRoles();
    const customer = existingRoles.find((r) => r.code === RoleCode.CUSTOMER);
    const staff = existingRoles.find((r) => r.code === RoleCode.STAFF);
    const admin = existingRoles.find((r) => r.code === RoleCode.ADMIN);
    if (!customer || !staff || !admin) {
      throw new Error('Expected CUSTOMER, STAFF, and ADMIN roles to be seeded before running integration test');
    }

    // Temporarily move STAFF -> 2^63 and ADMIN -> 2^64-1 so RolesService lookup/list see real boundary IDs.
    await prisma.$executeRaw`UPDATE roles SET id = CAST(CAST(${ID_TWO_POW_63} AS CHAR) AS UNSIGNED) WHERE code = 'STAFF'`;
    await prisma.$executeRaw`UPDATE roles SET id = CAST(CAST(${ID_UINT64_MAX} AS CHAR) AS UNSIGNED) WHERE code = 'ADMIN'`;

    await prisma.$executeRaw`
      INSERT INTO users (id, role_id, email, password_hash, full_name, is_active, created_at, updated_at)
      VALUES
        (CAST(CAST(${ID_TWO_POW_63} AS CHAR) AS UNSIGNED), CAST(CAST(${customer.id} AS CHAR) AS UNSIGNED), ${TEMP_EMAIL_63}, 'hash-63', 'User 2^63', 1, NOW(3), NOW(3)),
        (CAST(CAST(${ID_UINT64_MAX} AS CHAR) AS UNSIGNED), CAST(CAST(${ID_TWO_POW_63} AS CHAR) AS UNSIGNED), ${TEMP_EMAIL_MAX}, 'hash-max', 'User 2^64-1', 1, NOW(3), NOW(3))
    `;
  });

  afterAll(async () => {
    await ctx?.close();
  });

  it('lists and looks up roles at 2^63 and 2^64-1 with exact string IDs', async () => {
    const roles = await rolesService.listRoles();
    expect(roles.find((r) => r.code === RoleCode.STAFF)?.id).toBe(ID_TWO_POW_63);
    expect(roles.find((r) => r.code === RoleCode.ADMIN)?.id).toBe(ID_UINT64_MAX);

    const staff = await rolesService.findById(ID_TWO_POW_63);
    expect(staff.id).toBe(ID_TWO_POW_63);
    expect(staff.code).toBe(RoleCode.STAFF);

    const admin = await rolesService.findById(ID_UINT64_MAX);
    expect(admin.id).toBe(ID_UINT64_MAX);
    expect(admin.code).toBe(RoleCode.ADMIN);

    await expect(rolesService.findById(ID_OVERFLOW)).rejects.toThrow(BadRequestException);
    await expect(rolesService.findById('9223372036854775809')).rejects.toThrow(NotFoundException);
  });

  it('looks up and paginates existing users at 2^63 and 2^64-1 without losing precision or leaking passwordHash', async () => {
    const user63 = await usersService.findById(ID_TWO_POW_63);
    expect(user63.id).toBe(ID_TWO_POW_63);
    expect(user63.email).toBe(TEMP_EMAIL_63);
    expect('passwordHash' in user63).toBe(false);

    const userMax = await usersService.findById(ID_UINT64_MAX);
    expect(userMax.id).toBe(ID_UINT64_MAX);
    expect(userMax.roleId).toBe(ID_TWO_POW_63);
    expect(userMax.role.id).toBe(ID_TWO_POW_63);
    expect('passwordHash' in userMax).toBe(false);

    const page1 = await usersService.findPaginated({ page: 1, pageSize: 1 });
    expect(page1.meta.total).toBe(2);
    expect(page1.meta.totalPages).toBe(2);
    expect(page1.data).toHaveLength(1);
    expect(page1.data[0].id).toBe(ID_TWO_POW_63);

    const page2 = await usersService.findPaginated({ page: 2, pageSize: 1 });
    expect(page2.data).toHaveLength(1);
    expect(page2.data[0].id).toBe(ID_UINT64_MAX);

    await expect(usersService.findById(ID_OVERFLOW)).rejects.toThrow(BadRequestException);
  });

  it('updates status and role for existing users at 2^63 and 2^64-1', async () => {
    const deactivated = await usersService.updateStatus(ID_TWO_POW_63, { isActive: false });
    expect(deactivated.id).toBe(ID_TWO_POW_63);
    expect(deactivated.isActive).toBe(false);

    const promoted = await usersService.updateRole(ID_TWO_POW_63, { roleId: ID_UINT64_MAX });
    expect(promoted.id).toBe(ID_TWO_POW_63);
    expect(promoted.roleId).toBe(ID_UINT64_MAX);
    expect(promoted.role.id).toBe(ID_UINT64_MAX);
    expect(promoted.role.code).toBe(RoleCode.ADMIN);

    const maxDeactivated = await usersService.updateStatus(ID_UINT64_MAX, { isActive: false });
    expect(maxDeactivated.id).toBe(ID_UINT64_MAX);
    expect(maxDeactivated.isActive).toBe(false);
  });
});
