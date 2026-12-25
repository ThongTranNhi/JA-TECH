import { RoleCode } from '@prisma/client';

/** Safe public/internal contract for a Role record (IDs serialized as decimal strings). */
export interface RoleResponseDto {
  id: string;
  code: RoleCode;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}
