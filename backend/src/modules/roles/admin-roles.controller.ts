import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { RoleResponseDto } from './dto/role-response.dto';
import { RolesService } from './roles.service';

/** Admin-only role listing endpoint protected by JWT + RBAC guards. */
@ApiTags('admin-roles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleCode.ADMIN)
@Controller('admin/roles')
export class AdminRolesController {
  constructor(private readonly rolesService: RolesService) {}

  /** Lists all system roles ordered by code. */
  @Get()
  @ApiOperation({ summary: 'List all roles (ADMIN only)' })
  @ApiOkResponse({ description: 'List of roles' })
  listRoles(): Promise<RoleResponseDto[]> {
    return this.rolesService.listRoles();
  }
}
