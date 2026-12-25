import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Audit log entry returned by GET /api/v1/admin/audit-logs. */
export class AuditLogResponseDto {
  @ApiProperty({ example: '1' })
  id!: string;

  @ApiPropertyOptional({ nullable: true, example: '1' })
  actorId!: string | null;

  @ApiProperty({ example: 'PRODUCT_UPDATED' })
  action!: string;

  @ApiProperty({ example: 'PRODUCT' })
  entityType!: string;

  @ApiPropertyOptional({ nullable: true, example: '10' })
  entityId!: string | null;

  @ApiPropertyOptional({ nullable: true })
  beforeData!: Record<string, unknown> | null;

  @ApiPropertyOptional({ nullable: true })
  afterData!: Record<string, unknown> | null;

  @ApiPropertyOptional({ nullable: true })
  ipAddress!: string | null;

  @ApiProperty({ example: '2026-12-24T01:50:00.000Z' })
  createdAt!: string;
}
