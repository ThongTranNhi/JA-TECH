import { IsBoolean } from 'class-validator';

/** Internal DTO for activating or deactivating a user account. */
export class UpdateUserStatusDto {
  @IsBoolean()
  isActive!: boolean;
}
