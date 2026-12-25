import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { buildPaginationMeta } from '../../common/dto/pagination-query.dto';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { parseBigIntId } from '../../common/utils/parse-bigint-id.util';
import { AuditLogsRepository, WriteAuditLogParams } from './audit-logs.repository';
import { AuditLogResponseDto } from './dto/audit-log-response.dto';
import { ListAuditLogsQueryDto } from './dto/list-audit-logs-query.dto';

export interface AuditLogInput {
  actorId: bigint | string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  beforeData?: Record<string, unknown> | null;
  afterData?: Record<string, unknown> | null;
  ipAddress?: string | null;
}

/** Shared service for writing transactional audit logs and reading them (ADMIN only). */
@Injectable()
export class AuditLogsService {
  constructor(private readonly auditLogsRepository: AuditLogsRepository) {}

  /** Writes an audit record inside the caller's Prisma transaction. */
  async log(tx: Prisma.TransactionClient, input: AuditLogInput): Promise<void> {
    const actorId =
      input.actorId === null
        ? null
        : typeof input.actorId === 'bigint'
          ? parseBigIntId(input.actorId.toString(), 'actorId')
          : parseBigIntId(input.actorId, 'actorId');

    const params: WriteAuditLogParams = {
      actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      beforeData: input.beforeData ?? null,
      afterData: input.afterData ?? null,
      ipAddress: input.ipAddress ?? null,
    };

    await this.auditLogsRepository.writeInTransaction(tx, params);
  }

  /** Lists paginated audit logs with optional filters. */
  async list(query: ListAuditLogsQueryDto): Promise<PaginatedResult<AuditLogResponseDto[]>> {
    const skip = (query.page - 1) * query.pageSize;
    const actorId = query.actorId ? parseBigIntId(query.actorId, 'actorId') : undefined;

    const { items, total } = await this.auditLogsRepository.list(
      {
        actorId,
        action: query.action || undefined,
        entityType: query.entityType || undefined,
        entityId: query.entityId || undefined,
      },
      skip,
      query.pageSize,
    );

    return {
      data: items,
      meta: buildPaginationMeta(query.page, query.pageSize, total),
    };
  }
}
