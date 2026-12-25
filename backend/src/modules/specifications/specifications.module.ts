import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { AdminSpecificationsController } from './admin-specifications.controller';
import { SpecificationsController } from './specifications.controller';
import { SpecificationsRepository } from './specifications.repository';
import { SpecificationsService } from './specifications.service';

/** Specifications module exposing public filter definitions and STAFF/ADMIN management endpoints. */
@Module({
  imports: [CategoriesModule],
  controllers: [SpecificationsController, AdminSpecificationsController],
  providers: [SpecificationsRepository, SpecificationsService],
  exports: [SpecificationsService],
})
export class SpecificationsModule {}
