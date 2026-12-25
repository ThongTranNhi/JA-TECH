import { Injectable, NotFoundException } from '@nestjs/common';
import { RoleCode } from '@prisma/client';
import { parseBigIntId } from '../../common/utils/parse-bigint-id.util';
import { RoleResponseDto } from './dto/role-response.dto';
import { RoleEntity, RolesRepository } from './roles.repository';

/** Maps a Role database entity into its string-ID response DTO. */
function toRoleResponse(entity: RoleEntity): RoleResponseDto {
  return {
    id: entity.id.toString(),
    code: entity.code,
    name: entity.name,
    description: entity.description,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}

/** Internal service exposing role lookup operations across modules. */
@Injectable()
export class RolesService {
  constructor(private readonly rolesRepository: RolesRepository) {}

  /** Lists all available roles ordered by code. */
  async listRoles(): Promise<RoleResponseDto[]> {
    const roles = await this.rolesRepository.findAll();
    return roles.map(toRoleResponse);
  }

  /** Finds a role by decimal string ID or throws ROLE_NOT_FOUND / INVALID_ID. */
  async findById(id: string): Promise<RoleResponseDto> {
    const roleId = parseBigIntId(id, 'roleId');
    const role = await this.rolesRepository.findById(roleId);
    if (!role) {
      throw new NotFoundException({
        code: 'ROLE_NOT_FOUND',
        message: 'Role not found',
      });
    }
    return toRoleResponse(role);
  }

  /** Finds a role by RoleCode or throws ROLE_NOT_FOUND. */
  async findByCode(code: RoleCode): Promise<RoleResponseDto> {
    const role = await this.rolesRepository.findByCode(code);
    if (!role) {
      throw new NotFoundException({
        code: 'ROLE_NOT_FOUND',
        message: 'Role not found',
      });
    }
    return toRoleResponse(role);
  }
}
