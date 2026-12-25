import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { AuthenticatedUser } from '../auth/auth.constants';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UsersService } from './users.service';

/** Admin-only user management endpoints protected by JWT + RBAC guards. */
@ApiTags('admin-users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleCode.ADMIN)
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly usersService: UsersService) {}

  /** Returns a paginated list of non-deleted users. */
  @Get()
  @ApiOperation({ summary: 'List non-deleted users (ADMIN only)' })
  @ApiOkResponse({ description: 'Paginated user list (safe fields only)' })
  listUsers(@Query() query: PaginationQueryDto): Promise<PaginatedResult<UserResponseDto[]>> {
    return this.usersService.findPaginated(query);
  }

  /** Returns a single non-deleted user by ID. */
  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID (ADMIN only)' })
  @ApiOkResponse({ description: 'User detail (safe fields only)' })
  getUserById(@Param('id') id: string): Promise<UserResponseDto> {
    return this.usersService.findById(id);
  }

  /** Activates or deactivates a non-deleted user. */
  @Patch(':id/status')
  @ApiOperation({ summary: 'Update user active status (ADMIN only)' })
  @ApiOkResponse({ description: 'Updated user' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<UserResponseDto> {
    return this.usersService.updateStatus(id, dto, user.userId);
  }

  /** Reassigns a non-deleted user to another valid role. */
  @Patch(':id/role')
  @ApiOperation({ summary: 'Update user role (ADMIN only)' })
  @ApiOkResponse({ description: 'Updated user' })
  updateRole(
    @Param('id') id: string,
    @Body() dto: UpdateUserRoleDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<UserResponseDto> {
    return this.usersService.updateRole(id, dto, user.userId);
  }
}
