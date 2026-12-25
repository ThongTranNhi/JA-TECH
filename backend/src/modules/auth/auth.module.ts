import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { RefreshTokensRepository } from './refresh-tokens.repository';

/** Authentication module implementing JWT access + HttpOnly refresh token rotation. */
@Module({
  controllers: [AuthController],
  providers: [RefreshTokensRepository, AuthService],
  exports: [AuthService],
})
export class AuthModule {}
