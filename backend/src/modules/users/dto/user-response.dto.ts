import { RoleCode } from '@prisma/client';

/** Safe role summary nested inside UserResponseDto. */
export interface UserRoleSummaryDto {
  id: string;
  code: RoleCode;
  name: string;
}

/** Safe User response contract excluding sensitive credentials such as passwordHash. */
export interface UserResponseDto {
  id: string;
  roleId: string;
  email: string;
  fullName: string;
  phone: string | null;
  isActive: boolean;
  role: UserRoleSummaryDto;
  createdAt: Date;
  updatedAt: Date;
}
