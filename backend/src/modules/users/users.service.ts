import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { RoleCode } from '@prisma/client';
import { PaginationQueryDto, buildPaginationMeta } from '../../common/dto/pagination-query.dto';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { parseBigIntId } from '../../common/utils/parse-bigint-id.util';
import { RolesService } from '../roles/roles.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UserCredentialEntity, UserEntity, UsersRepository } from './users.repository';

/** Maps a safe User database entity into its string-ID response DTO. */
function toUserResponse(entity: UserEntity): UserResponseDto {
  return {
    id: entity.id.toString(),
    roleId: entity.roleId.toString(),
    email: entity.email,
    fullName: entity.fullName,
    phone: entity.phone,
    isActive: entity.isActive,
    role: {
      id: entity.role.id.toString(),
      code: entity.role.code,
      name: entity.role.name,
    },
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}

/** Internal service exposing safe user management operations across modules. */
@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly rolesService: RolesService,
  ) {}

  /** Returns a paginated list of non-deleted users with safe fields only. */
  async findPaginated(query: PaginationQueryDto): Promise<PaginatedResult<UserResponseDto[]>> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;

    const { items, total } = await this.usersRepository.findPaginated(skip, pageSize);
    return {
      data: items.map(toUserResponse),
      meta: buildPaginationMeta(page, pageSize, total),
    };
  }

  /** Finds a non-deleted user by decimal string ID or throws INVALID_ID / USER_NOT_FOUND. */
  async findById(id: string): Promise<UserResponseDto> {
    const userId = parseBigIntId(id, 'userId');
    const user = await this.usersRepository.findActiveById(userId);
    if (!user) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'User not found',
      });
    }
    return toUserResponse(user);
  }

  /** Looks up a live non-deleted user for JWT guard verification; returns null if absent. */
  async findActiveAuthPrincipal(id: string): Promise<UserResponseDto | null> {
    const userId = parseBigIntId(id, 'userId');
    const user = await this.usersRepository.findActiveById(userId);
    return user ? toUserResponse(user) : null;
  }

  /** Finds credential entity strictly for AuthService login verification. */
  async findActiveCredentialByEmail(email: string): Promise<UserCredentialEntity | null> {
    return this.usersRepository.findActiveCredentialByEmail(email.trim().toLowerCase());
  }

  /** Registers a new account strictly with the CUSTOMER role. */
  async createCustomer(input: {
    email: string;
    passwordHash: string;
    fullName: string;
    phone?: string | null;
  }): Promise<UserResponseDto> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const exists = await this.usersRepository.existsByEmail(normalizedEmail);
    if (exists) {
      throw new ConflictException({
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'Email is already registered',
      });
    }
    const customerRole = await this.rolesService.findByCode(RoleCode.CUSTOMER);
    const created = await this.usersRepository.createUser({
      roleId: BigInt(customerRole.id),
      email: normalizedEmail,
      passwordHash: input.passwordHash,
      fullName: input.fullName.trim(),
      phone: input.phone ? input.phone.trim() : null,
    });
    return toUserResponse(created);
  }

  /** Updates allowed self-service profile fields (fullName, phone) for the authenticated user. */
  async updateOwnProfile(id: string, dto: UpdateProfileDto): Promise<UserResponseDto> {
    const userId = parseBigIntId(id, 'userId');
    const updated = await this.usersRepository.updateProfile(userId, {
      fullName: dto.fullName !== undefined ? dto.fullName.trim() : undefined,
      phone: dto.phone !== undefined ? (dto.phone === null ? null : dto.phone.trim()) : undefined,
    });
    if (!updated) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'User not found',
      });
    }
    return toUserResponse(updated);
  }

  /** Updates active status for a non-deleted user and writes a transactional audit log. */
  async updateStatus(
    id: string,
    dto: UpdateUserStatusDto,
    actorIdRaw?: string,
  ): Promise<UserResponseDto> {
    const userId = parseBigIntId(id, 'userId');
    const actorId = actorIdRaw ? parseBigIntId(actorIdRaw, 'actorId') : null;
    const updated = await this.usersRepository.updateStatus(userId, dto.isActive, actorId);
    if (!updated) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'User not found',
      });
    }
    return toUserResponse(updated);
  }

  /** Reassigns a non-deleted user's role and writes a transactional audit log. */
  async updateRole(
    id: string,
    dto: UpdateUserRoleDto,
    actorIdRaw?: string,
  ): Promise<UserResponseDto> {
    const userId = parseBigIntId(id, 'userId');
    const actorId = actorIdRaw ? parseBigIntId(actorIdRaw, 'actorId') : null;
    const role = await this.rolesService.findById(dto.roleId);
    const updated = await this.usersRepository.updateRole(userId, BigInt(role.id), actorId);
    if (!updated) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'User not found',
      });
    }
    return toUserResponse(updated);
  }
}
