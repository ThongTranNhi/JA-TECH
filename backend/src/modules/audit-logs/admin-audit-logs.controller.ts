import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { AuditLogsService } from './audit-logs.service';
import { AuditLogResponseDto } from './dto/audit-log-response.dto';
import { ListAuditLogsQueryDto } from './dto/list-audit-logs-query.dto';

/** Admin-only audit log query endpoint (CP-13). */
@ApiTags('admin-audit-logs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleCode.ADMIN)
@Controller('admin/audit-logs')
export class AdminAuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  /** Returns paginated audit logs ordered by createdAt DESC, id DESC. */
  @Get()
  @ApiOperation({ summary: 'List audit logs (ADMIN only)' })
  @ApiOkResponse({ type: [AuditLogResponseDto], description: 'Paginated audit log list' })
  list(@Query() query: ListAuditLogsQueryDto): Promise<PaginatedResult<AuditLogResponseDto[]>> {
    return this.auditLogsService.list(query);
  }
}
