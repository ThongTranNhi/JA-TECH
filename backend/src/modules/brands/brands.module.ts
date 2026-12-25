import { Module } from '@nestjs/common';
import { AdminBrandsController } from './admin-brands.controller';
import { BrandsController } from './brands.controller';
import { BrandsRepository } from './brands.repository';
import { BrandsService } from './brands.service';

/** Brands module exposing public reads and STAFF/ADMIN management endpoints. */
@Module({
  controllers: [BrandsController, AdminBrandsController],
  providers: [BrandsRepository, BrandsService],
  exports: [BrandsService],
})
export class BrandsModule {}
