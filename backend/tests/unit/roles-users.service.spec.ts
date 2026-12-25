import { BadRequestException, NotFoundException } from '@nestjs/common';
import { RoleCode } from '@prisma/client';
import { parseBigIntId } from '../../src/common/utils/parse-bigint-id.util';
import { RoleEntity, RolesRepository } from '../../src/modules/roles/roles.repository';
import { RolesService } from '../../src/modules/roles/roles.service';
import { UserEntity, UsersRepository } from '../../src/modules/users/users.repository';
import { UsersService } from '../../src/modules/users/users.service';

const NOW = new Date('2026-12-22T10:00:00.000Z');

const sampleRole: RoleEntity = {
  id: 900719925474099312n,
  code: RoleCode.ADMIN,
  name: 'Administrator',
  description: 'Full access',
  createdAt: NOW,
  updatedAt: NOW,
};

const sampleUser: UserEntity = {
  id: 900719925474099399n,
  roleId: sampleRole.id,
  email: 'user@example.local',
  fullName: 'Sample User',
  phone: null,
  isActive: true,
  createdAt: NOW,
  updatedAt: NOW,
  role: { id: sampleRole.id, code: sampleRole.code, name: sampleRole.name },
};

describe('parseBigIntId', () => {
  it('parses valid positive decimal integer strings including unsigned 64-bit boundaries', () => {
    expect(parseBigIntId('1')).toBe(1n);
    expect(parseBigIntId('9223372036854775807')).toBe(9223372036854775807n);
    expect(parseBigIntId('9223372036854775808')).toBe(9223372036854775808n);
    expect(parseBigIntId('18446744073709551615')).toBe(18446744073709551615n);
  });

  it('throws INVALID_ID for malformed, zero, negative, fractional, or > BIGINT UNSIGNED max values', () => {
    for (const raw of ['', '0', '-1', '1.5', 'abc', ' 12', '18446744073709551616']) {
      expect(() => parseBigIntId(raw, 'userId')).toThrow(BadRequestException);
    }
  });
});

describe('RolesService', () => {
  it('lists roles with string IDs and throws ROLE_NOT_FOUND when missing', async () => {
    const repo = {
      findAll: jest.fn().mockResolvedValue([sampleRole]),
      findById: jest.fn().mockResolvedValue(null),
      findByCode: jest.fn().mockResolvedValue(sampleRole),
    } as unknown as RolesRepository;
    const service = new RolesService(repo);

    const list = await service.listRoles();
    expect(list[0].id).toBe('900719925474099312');
    await expect(service.findById('999')).rejects.toThrow(NotFoundException);
  });
});

describe('UsersService', () => {
  it('returns paginated users with safe fields only and string IDs', async () => {
    const usersRepo = {
      findPaginated: jest.fn().mockResolvedValue({ items: [sampleUser], total: 1 }),
      findActiveById: jest.fn().mockResolvedValue(null),
      updateStatus: jest.fn().mockResolvedValue({ ...sampleUser, isActive: false }),
      updateRole: jest.fn().mockResolvedValue(sampleUser),
    } as unknown as UsersRepository;
    const rolesService = {
      findById: jest.fn().mockResolvedValue({ ...sampleRole, id: sampleRole.id.toString() }),
    } as unknown as RolesService;

    const service = new UsersService(usersRepo, rolesService);
    const page = await service.findPaginated({ page: 1, pageSize: 20 });

    expect(page.meta).toEqual({ page: 1, pageSize: 20, total: 1, totalPages: 1 });
    expect(page.data[0].id).toBe('900719925474099399');
    expect(page.data[0].roleId).toBe('900719925474099312');
    expect('passwordHash' in page.data[0]).toBe(false);
    await expect(service.findById('1')).rejects.toThrow(NotFoundException);
  });

  it('validates status/role updates and rejects soft-deleted users or missing roles', async () => {
    const usersRepo = {
      findPaginated: jest.fn(),
      findActiveById: jest.fn(),
      updateStatus: jest.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ ...sampleUser, isActive: false }),
      updateRole: jest.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(sampleUser),
    } as unknown as UsersRepository;
    const rolesService = {
      findById: jest
        .fn()
        .mockRejectedValueOnce(new NotFoundException({ code: 'ROLE_NOT_FOUND', message: 'Role not found' }))
        .mockResolvedValue({ ...sampleRole, id: sampleRole.id.toString() }),
    } as unknown as RolesService;

    const service = new UsersService(usersRepo, rolesService);

    await expect(service.updateStatus('123', { isActive: false })).rejects.toThrow(NotFoundException);
    const updatedStatus = await service.updateStatus(sampleUser.id.toString(), { isActive: false });
    expect(updatedStatus.isActive).toBe(false);

    await expect(service.updateRole(sampleUser.id.toString(), { roleId: '999' })).rejects.toThrow(NotFoundException);
    await expect(service.updateRole('123', { roleId: sampleRole.id.toString() })).rejects.toThrow(NotFoundException);
    const updatedRole = await service.updateRole(sampleUser.id.toString(), { roleId: sampleRole.id.toString() });
    expect(updatedRole.roleId).toBe(sampleRole.id.toString());
  });
});
