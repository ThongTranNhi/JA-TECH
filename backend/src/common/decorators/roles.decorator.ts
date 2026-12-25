import { SetMetadata } from '@nestjs/common';
import { RoleCode } from '@prisma/client';

/** Metadata key storing required roles for a route handler or controller. */
export const ROLES_KEY = 'roles';

/** Declares which RoleCode values are authorized to access a route. */
export const Roles = (...roles: RoleCode[]): MethodDecorator & ClassDecorator => SetMetadata(ROLES_KEY, roles);
