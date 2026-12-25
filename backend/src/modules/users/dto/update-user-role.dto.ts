import { IsString, Matches } from 'class-validator';

/** Internal DTO for reassigning a user's role by decimal string role ID. */
export class UpdateUserRoleDto {
  @IsString()
  @Matches(/^[1-9]\d*$/, { message: 'roleId must be a positive integer string' })
  roleId!: string;
}
