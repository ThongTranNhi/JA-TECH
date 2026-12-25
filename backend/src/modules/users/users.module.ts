import { Global, Module } from '@nestjs/common';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { RolesModule } from '../roles/roles.module';
import { AdminUsersController } from './admin-users.controller';
import { UsersController } from './users.controller';
import { UsersRepository } from './users.repository';
import { UsersService } from './users.service';

/** Global user module exposing UsersService, /users/me, and ADMIN user endpoints. */
@Global()
@Module({
  imports: [RolesModule],
  controllers: [UsersController, AdminUsersController],
  providers: [UsersRepository, UsersService, JwtAuthGuard, RolesGuard],
  exports: [UsersService, JwtAuthGuard, RolesGuard],
})
export class UsersModule {}
