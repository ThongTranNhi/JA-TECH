import { Module } from '@nestjs/common';
import { AdminInventoryController } from './admin-inventory.controller';
import { InventoryRepository } from './inventory.repository';
import { InventoryService } from './inventory.service';

/** Inventory module exposing STAFF/ADMIN stock endpoints and exporting atomic stock helpers for Orders. */
@Module({
  controllers: [AdminInventoryController],
  providers: [InventoryRepository, InventoryService],
  exports: [InventoryService],
})
export class InventoryModule {}
