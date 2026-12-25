import { Injectable } from '@nestjs/common';
import { RoleCode } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/** Safe database projection shape for Role records. */
export interface RoleEntity {
  id: bigint;
  code: RoleCode;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface RawRoleRow {
  id: string;
  code: RoleCode;
  name: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;
}

/** Maps a raw MySQL role row (with CAST(id AS CHAR)) to a safe RoleEntity. */
function mapRawRoleRow(row: RawRoleRow): RoleEntity {
  return {
    id: BigInt(row.id),
    code: row.code,
    name: row.name,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Data access layer for Role records using CAST(id AS CHAR) for full BIGINT UNSIGNED fidelity. */
@Injectable()
export class RolesRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Returns all roles ordered by code ascending. */
  async findAll(): Promise<RoleEntity[]> {
    const rows = await this.prisma.$queryRaw<RawRoleRow[]>`
      SELECT
        CAST(id AS CHAR) AS id,
        code,
        name,
        description,
        created_at,
        updated_at
      FROM roles
      ORDER BY code ASC
    `;
    return rows.map(mapRawRoleRow);
  }

  /** Finds a role by its internal BIGINT UNSIGNED primary key (supports full 1..2^64-1 range). */
  async findById(id: bigint): Promise<RoleEntity | null> {
    const rows = await this.prisma.$queryRaw<RawRoleRow[]>`
      SELECT
        CAST(id AS CHAR) AS id,
        code,
        name,
        description,
        created_at,
        updated_at
      FROM roles
      WHERE id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED)
      LIMIT 1
    `;
    return rows[0] ? mapRawRoleRow(rows[0]) : null;
  }

  /** Finds a role by its unique RoleCode enum value. */
  async findByCode(code: RoleCode): Promise<RoleEntity | null> {
    const rows = await this.prisma.$queryRaw<RawRoleRow[]>`
      SELECT
        CAST(id AS CHAR) AS id,
        code,
        name,
        description,
        created_at,
        updated_at
      FROM roles
      WHERE code = ${code}
      LIMIT 1
    `;
    return rows[0] ? mapRawRoleRow(rows[0]) : null;
  }
}
