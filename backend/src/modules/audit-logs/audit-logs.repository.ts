import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogResponseDto } from './dto/audit-log-response.dto';

export interface WriteAuditLogParams {
  actorId: bigint | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  beforeData?: Record<string, unknown> | null;
  afterData?: Record<string, unknown> | null;
  ipAddress?: string | null;
}

export interface ListAuditLogsFilter {
  actorId?: bigint;
  action?: string;
  entityType?: string;
  entityId?: string;
}

interface RawAuditLogRow {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  before_data: unknown;
  after_data: unknown;
  ip_address: string | null;
  created_at: Date;
}

function parseJsonObject(val: unknown): Record<string, unknown> | null {
  if (val === null || val === undefined) {
    return null;
  }
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val) as unknown;
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  }
  if (typeof val === 'object') {
    return val as Record<string, unknown>;
  }
  return null;
}

function mapAuditRow(row: RawAuditLogRow): AuditLogResponseDto {
  return {
    id: row.id,
    actorId: row.actor_id,
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id,
    beforeData: parseJsonObject(row.before_data),
    afterData: parseJsonObject(row.after_data),
    ipAddress: row.ip_address,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

/** Data access layer for transactional audit logging and ADMIN querying. */
@Injectable()
export class AuditLogsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Writes a single audit log row inside the caller's transaction so errors roll back the mutation. */
  async writeInTransaction(
    tx: Prisma.TransactionClient,
    params: WriteAuditLogParams,
  ): Promise<void> {
    const actorExpr =
      params.actorId !== null
        ? Prisma.sql`CAST(CAST(${params.actorId.toString()} AS CHAR) AS UNSIGNED)`
        : Prisma.sql`NULL`;

    const beforeJson = params.beforeData ? JSON.stringify(params.beforeData) : null;
    const afterJson = params.afterData ? JSON.stringify(params.afterData) : null;

    await tx.$executeRaw`
      INSERT INTO audit_logs (
        actor_id,
        action,
        entity_type,
        entity_id,
        before_data,
        after_data,
        ip_address,
        created_at,
        updated_at
      ) VALUES (
        ${actorExpr},
        ${params.action},
        ${params.entityType},
        ${params.entityId ?? null},
        ${beforeJson},
        ${afterJson},
        ${params.ipAddress ?? null},
        CURRENT_TIMESTAMP(3),
        CURRENT_TIMESTAMP(3)
      )
    `;
  }

  /** Lists audit logs with optional filters, ordered createdAt DESC then id DESC. */
  async list(
    filter: ListAuditLogsFilter,
    skip: number,
    take: number,
  ): Promise<{ items: AuditLogResponseDto[]; total: number }> {
    const conditions: Prisma.Sql[] = [Prisma.sql`1 = 1`];

    if (filter.actorId !== undefined) {
      conditions.push(
        Prisma.sql`actor_id = CAST(CAST(${filter.actorId.toString()} AS CHAR) AS UNSIGNED)`,
      );
    }
    if (filter.action) {
      conditions.push(Prisma.sql`action = ${filter.action}`);
    }
    if (filter.entityType) {
      conditions.push(Prisma.sql`entity_type = ${filter.entityType}`);
    }
    if (filter.entityId) {
      conditions.push(Prisma.sql`entity_id = ${filter.entityId}`);
    }

    const whereClause = Prisma.join(conditions, ' AND ');

    const [rows, countRows] = await Promise.all([
      this.prisma.$queryRaw<RawAuditLogRow[]>`
        SELECT
          CAST(id AS CHAR) AS id,
          CAST(actor_id AS CHAR) AS actor_id,
          action,
          entity_type,
          entity_id,
          before_data,
          after_data,
          ip_address,
          created_at
        FROM audit_logs
        WHERE ${whereClause}
        ORDER BY created_at DESC, id DESC
        LIMIT ${take} OFFSET ${skip}
      `,
      this.prisma.$queryRaw<Array<{ total: bigint | number | string }>>`
        SELECT COUNT(*) AS total
        FROM audit_logs
        WHERE ${whereClause}
      `,
    ]);

    return {
      items: rows.map(mapAuditRow),
      total: Number(countRows[0]?.total ?? 0),
    };
  }
}
