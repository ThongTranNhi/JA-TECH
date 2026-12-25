import { Module } from '@nestjs/common';
import { AdminRolesController } from './admin-roles.controller';
import { RolesRepository } from './roles.repository';
import { RolesService } from './roles.service';

/** Role module exposing RolesService and ADMIN-only role listing endpoint. */
@Module({
  controllers: [AdminRolesController],
  providers: [RolesRepository, RolesService],
  exports: [RolesService],
})
export class RolesModule {}
