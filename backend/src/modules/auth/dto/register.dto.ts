import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { MaxUtf8Bytes } from '../../../common/validators/max-utf8-bytes.validator';

/** Maximum UTF-8 byte length supported by bcryptjs without truncation. */
export const BCRYPT_MAX_PASSWORD_BYTES = 72;

/** Request payload for customer self-registration (role is always forced to CUSTOMER server-side). */
export class RegisterDto {
  @ApiProperty({ example: 'customer@example.com' })
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @ApiProperty({
    minLength: 8,
    maxLength: BCRYPT_MAX_PASSWORD_BYTES,
    example: 'StrongPass123!',
    description: 'Password (8 chars min, max 72 UTF-8 bytes)',
  })
  @IsString()
  @MinLength(8)
  @MaxUtf8Bytes(BCRYPT_MAX_PASSWORD_BYTES)
  password!: string;

  @ApiProperty({ minLength: 1, maxLength: 150, example: 'Nguyen Van A' })
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  fullName!: string;

  @ApiPropertyOptional({ maxLength: 30, example: '0901234567' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;
}
