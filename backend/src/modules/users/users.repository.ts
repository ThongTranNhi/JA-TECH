import { Injectable } from '@nestjs/common';
import { RoleCode } from '@prisma/client';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

/** Safe database projection shape for User records (passwordHash is never selected). */
export interface UserEntity {
  id: bigint;
  roleId: bigint;
  email: string;
  fullName: string;
  phone: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  role: {
    id: bigint;
    code: RoleCode;
    name: string;
  };
}

/** Internal credential projection used strictly by AuthService during login. */
export interface UserCredentialEntity extends UserEntity {
  passwordHash: string;
}

interface RawUserRow {
  id: string;
  role_id: string;
  email: string;
  full_name: string;
  phone: string | null;
  is_active: number | boolean;
  created_at: Date;
  updated_at: Date;
  r_id: string;
  r_code: RoleCode;
  r_name: string;
}

interface RawUserCredentialRow extends RawUserRow {
  password_hash: string;
}

interface RawCountRow {
  total: bigint | number | string;
}

/** Maps a raw MySQL user + role row (with CAST(... AS CHAR) IDs) to a safe UserEntity. */
function mapRawUserRow(row: RawUserRow): UserEntity {
  return {
    id: BigInt(row.id),
    roleId: BigInt(row.role_id),
    email: row.email,
    fullName: row.full_name,
    phone: row.phone,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    role: {
      id: BigInt(row.r_id),
      code: row.r_code,
      name: row.r_name,
    },
  };
}

/**
 * Data access layer for User records using CAST(id AS CHAR) and CAST(... AS UNSIGNED)
 * so full BIGINT UNSIGNED values (up to 2^64 - 1) round-trip accurately without INT64 loss.
 * Soft-deleted users are excluded from all reads and updates.
 */
@Injectable()
export class UsersRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  /** Returns a paginated list of non-deleted users along with total count. */
  async findPaginated(skip: number, take: number): Promise<{ items: UserEntity[]; total: number }> {
    const [rows, countRows] = await this.prisma.$transaction([
      this.prisma.$queryRaw<RawUserRow[]>`
        SELECT
          CAST(u.id AS CHAR) AS id,
          CAST(u.role_id AS CHAR) AS role_id,
          u.email,
          u.full_name,
          u.phone,
          u.is_active,
          u.created_at,
          u.updated_at,
          CAST(r.id AS CHAR) AS r_id,
          r.code AS r_code,
          r.name AS r_name
        FROM users u
        INNER JOIN roles r ON r.id = u.role_id
        WHERE u.deleted_at IS NULL
        ORDER BY u.id ASC
        LIMIT ${take} OFFSET ${skip}
      `,
      this.prisma.$queryRaw<RawCountRow[]>`
        SELECT COUNT(*) AS total
        FROM users
        WHERE deleted_at IS NULL
      `,
    ]);

    return {
      items: rows.map(mapRawUserRow),
      total: Number(countRows[0]?.total ?? 0),
    };
  }

  /** Finds a non-deleted user by BIGINT UNSIGNED primary key (supports full 1..2^64-1 range). */
  async findActiveById(id: bigint): Promise<UserEntity | null> {
    const rows = await this.prisma.$queryRaw<RawUserRow[]>`
      SELECT
        CAST(u.id AS CHAR) AS id,
        CAST(u.role_id AS CHAR) AS role_id,
        u.email,
        u.full_name,
        u.phone,
        u.is_active,
        u.created_at,
        u.updated_at,
        CAST(r.id AS CHAR) AS r_id,
        r.code AS r_code,
        r.name AS r_name
      FROM users u
      INNER JOIN roles r ON r.id = u.role_id
      WHERE u.id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND u.deleted_at IS NULL
      LIMIT 1
    `;
    return rows[0] ? mapRawUserRow(rows[0]) : null;
  }

  /** Finds a non-deleted user with passwordHash strictly for login verification. */
  async findActiveCredentialByEmail(email: string): Promise<UserCredentialEntity | null> {
    const rows = await this.prisma.$queryRaw<RawUserCredentialRow[]>`
      SELECT
        CAST(u.id AS CHAR) AS id,
        CAST(u.role_id AS CHAR) AS role_id,
        u.email,
        u.password_hash,
        u.full_name,
        u.phone,
        u.is_active,
        u.created_at,
        u.updated_at,
        CAST(r.id AS CHAR) AS r_id,
        r.code AS r_code,
        r.name AS r_name
      FROM users u
      INNER JOIN roles r ON r.id = u.role_id
      WHERE u.email = ${email} AND u.deleted_at IS NULL
      LIMIT 1
    `;
    const row = rows[0];
    if (!row) {
      return null;
    }
    return {
      ...mapRawUserRow(row),
      passwordHash: row.password_hash,
    };
  }

  /** Checks whether any user record (including soft-deleted) already owns the given email. */
  async existsByEmail(email: string): Promise<boolean> {
    const rows = await this.prisma.$queryRaw<Array<{ found: number }>>`
      SELECT 1 AS found FROM users WHERE email = ${email} LIMIT 1
    `;
    return rows.length > 0;
  }

  /** Inserts a new user with the specified roleId and returns its safe projection. */
  async createUser(input: {
    roleId: bigint;
    email: string;
    passwordHash: string;
    fullName: string;
    phone: string | null;
  }): Promise<UserEntity> {
    await this.prisma.$executeRaw`
      INSERT INTO users (role_id, email, password_hash, full_name, phone, is_active, created_at, updated_at)
      VALUES (
        CAST(CAST(${input.roleId.toString()} AS CHAR) AS UNSIGNED),
        ${input.email},
        ${input.passwordHash},
        ${input.fullName},
        ${input.phone},
        1,
        NOW(3),
        NOW(3)
      )
    `;
    const created = await this.findActiveCredentialByEmail(input.email);
    if (!created) {
      throw new Error('Failed to load newly created user');
    }
    return {
      id: created.id,
      roleId: created.roleId,
      email: created.email,
      fullName: created.fullName,
      phone: created.phone,
      isActive: created.isActive,
      createdAt: created.createdAt,
      updatedAt: created.updatedAt,
      role: created.role,
    };
  }

  /** Updates safe self-service profile fields for a non-deleted user. */
  async updateProfile(id: bigint, data: { fullName?: string; phone?: string | null }): Promise<UserEntity | null> {
    const existing = await this.findActiveById(id);
    if (!existing) {
      return null;
    }
    const nextFullName = data.fullName ?? existing.fullName;
    const nextPhone = data.phone !== undefined ? data.phone : existing.phone;
    const affected = await this.prisma.$executeRaw`
      UPDATE users
      SET full_name = ${nextFullName}, phone = ${nextPhone}, updated_at = NOW(3)
      WHERE id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
    `;
    if (affected === 0) {
      return null;
    }
    return this.findActiveById(id);
  }

  /** Updates isActive for a non-deleted user and optionally writes a transactional audit log. */
  async updateStatus(id: bigint, isActive: boolean, actorId: bigint | null = null): Promise<UserEntity | null> {
    return this.prisma.$transaction(async (tx) => {
      const before = await this.findActiveByIdWithClient(tx, id, true);
      if (!before) {
        return null;
      }

      const affected = await tx.$executeRaw`
        UPDATE users
        SET is_active = ${isActive ? 1 : 0}, updated_at = NOW(3)
        WHERE id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
      `;
      if (affected === 0) {
        return null;
      }

      const after = await this.findActiveByIdWithClient(tx, id, false);
      if (!after) {
        return null;
      }

      if (actorId !== null) {
        await this.auditLogsService.log(tx, {
          actorId,
          action: 'USER_STATUS_UPDATED',
          entityType: 'USER',
          entityId: after.id.toString(),
          beforeData: {
            id: before.id.toString(),
            email: before.email,
            roleCode: before.role.code,
            isActive: before.isActive,
          },
          afterData: {
            id: after.id.toString(),
            email: after.email,
            roleCode: after.role.code,
            isActive: after.isActive,
          },
        });
      }

      return after;
    });
  }

  /** Updates roleId for a non-deleted user and optionally writes a transactional audit log. */
  async updateRole(id: bigint, roleId: bigint, actorId: bigint | null = null): Promise<UserEntity | null> {
    return this.prisma.$transaction(async (tx) => {
      const before = await this.findActiveByIdWithClient(tx, id, true);
      if (!before) {
        return null;
      }

      const affected = await tx.$executeRaw`
        UPDATE users
        SET role_id = CAST(CAST(${roleId.toString()} AS CHAR) AS UNSIGNED), updated_at = NOW(3)
        WHERE id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
      `;
      if (affected === 0) {
        return null;
      }

      const after = await this.findActiveByIdWithClient(tx, id, false);
      if (!after) {
        return null;
      }

      if (actorId !== null) {
        await this.auditLogsService.log(tx, {
          actorId,
          action: 'USER_ROLE_UPDATED',
          entityType: 'USER',
          entityId: after.id.toString(),
          beforeData: {
            id: before.id.toString(),
            email: before.email,
            roleId: before.roleId.toString(),
            roleCode: before.role.code,
            isActive: before.isActive,
          },
          afterData: {
            id: after.id.toString(),
            email: after.email,
            roleId: after.roleId.toString(),
            roleCode: after.role.code,
            isActive: after.isActive,
          },
        });
      }

      return after;
    });
  }

  private async findActiveByIdWithClient(
    db: Prisma.TransactionClient | PrismaService,
    id: bigint,
    forUpdate: boolean,
  ): Promise<UserEntity | null> {
    const lockClause = forUpdate ? Prisma.sql`FOR UPDATE` : Prisma.empty;
    const rows = await db.$queryRaw<RawUserRow[]>`
      SELECT
        CAST(u.id AS CHAR) AS id,
        CAST(u.role_id AS CHAR) AS role_id,
        u.email,
        u.full_name,
        u.phone,
        u.is_active,
        u.created_at,
        u.updated_at,
        CAST(r.id AS CHAR) AS r_id,
        r.code AS r_code,
        r.name AS r_name
      FROM users u
      INNER JOIN roles r ON r.id = u.role_id
      WHERE u.id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND u.deleted_at IS NULL
      LIMIT 1
      ${lockClause}
    `;
    return rows[0] ? mapRawUserRow(rows[0]) : null;
  }
}
