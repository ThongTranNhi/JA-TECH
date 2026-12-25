import { ApiProperty } from '@nestjs/swagger';
import { UserResponseDto } from '../../users/dto/user-response.dto';

/**
 * Public auth response payload.
 * Refresh tokens are NEVER returned here — they travel strictly via HttpOnly cookie.
 */
export class AuthResponseDto {
  @ApiProperty({ description: 'Short-lived HS256 Bearer access token' })
  accessToken!: string;

  @ApiProperty({ example: 900, description: 'Access token lifetime in seconds' })
  expiresIn!: number;

  @ApiProperty({ description: 'Authenticated user safe profile' })
  user!: UserResponseDto;
}
