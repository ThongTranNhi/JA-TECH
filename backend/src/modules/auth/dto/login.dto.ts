import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { MaxUtf8Bytes } from '../../../common/validators/max-utf8-bytes.validator';
import { BCRYPT_MAX_PASSWORD_BYTES } from './register.dto';

/** Request payload for email/password login. */
export class LoginDto {
  @ApiProperty({ example: 'customer@example.com' })
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @ApiProperty({
    minLength: 1,
    maxLength: BCRYPT_MAX_PASSWORD_BYTES,
    example: 'StrongPass123!',
    description: 'Password (max 72 UTF-8 bytes)',
  })
  @IsString()
  @MinLength(1)
  @MaxUtf8Bytes(BCRYPT_MAX_PASSWORD_BYTES)
  password!: string;
}
