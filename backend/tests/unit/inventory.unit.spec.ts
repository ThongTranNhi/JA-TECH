import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { InventoryChangeReason, Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  AdjustInventoryDto,
  MAX_SIGNED_INT,
  MAX_UNSIGNED_INT,
  MIN_SIGNED_INT,
} from '../../src/modules/inventory/dto/adjust-inventory.dto';
import { InventoryRepository } from '../../src/modules/inventory/inventory.repository';
import { InventoryService } from '../../src/modules/inventory/inventory.service';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('CP-09 Inventory unit tests', () => {
  describe('AdjustInventoryDto validation', () => {
    const check = async (payload: Record<string, unknown>) => {
      const dto = plainToInstance(AdjustInventoryDto, payload);
      return validate(dto);
    };

    it('accepts valid RESTOCK and ADJUSTMENT payloads including signed INT bounds and 255 emojis', async () => {
      const emoji255 = '📦'.repeat(255);
      expect(await check({ changeAmount: 10, reason: 'RESTOCK', note: emoji255 })).toHaveLength(0);
      expect(await check({ changeAmount: -3, reason: 'ADJUSTMENT' })).toHaveLength(0);
      expect(await check({ changeAmount: MIN_SIGNED_INT, reason: 'ADJUSTMENT' })).toHaveLength(0);
      expect(await check({ changeAmount: MAX_SIGNED_INT, reason: 'RESTOCK' })).toHaveLength(0);
    });

    it('rejects zero, floats, out-of-range INT, internal ORDER_* reasons, and 256 emojis', async () => {
      expect((await check({ changeAmount: 0, reason: 'ADJUSTMENT' })).length).toBeGreaterThan(0);
      expect((await check({ changeAmount: 1.5, reason: 'RESTOCK' })).length).toBeGreaterThan(0);
      expect((await check({ changeAmount: MIN_SIGNED_INT - 1, reason: 'ADJUSTMENT' })).length).toBeGreaterThan(0);
      expect((await check({ changeAmount: MAX_SIGNED_INT + 1, reason: 'RESTOCK' })).length).toBeGreaterThan(0);
      expect((await check({ changeAmount: -1, reason: 'ORDER_DEDUCT' })).length).toBeGreaterThan(0);
      expect((await check({ changeAmount: 1, reason: 'ORDER_CANCEL_RESTORE' })).length).toBeGreaterThan(0);
      expect((await check({ changeAmount: 1, reason: 'RESTOCK', note: '📦'.repeat(256) })).length).toBeGreaterThan(0);
    });
  });

  describe('InventoryService', () => {
    let repo: jest.Mocked<InventoryRepository>;
    let service: InventoryService;

    beforeEach(() => {
      repo = {
        list: jest.fn(),
        listLogs: jest.fn(),
        adjustInTransaction: jest.fn(),
        applyStockChange: jest.fn(),
      } as unknown as jest.Mocked<InventoryRepository>;
      service = new InventoryService(repo);
    });

    it('rejects negative changeAmount for RESTOCK with 400', async () => {
      await expect(
        service.adjust('1', { changeAmount: -5, reason: 'RESTOCK' }, '2'),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.adjustInTransaction).not.toHaveBeenCalled();
    });

    it('forwards normalized note and actorId to repository on adjust', async () => {
      repo.adjustInTransaction.mockResolvedValue({
        productId: '1',
        sku: 'SKU-1',
        name: 'Item',
        stockQuantity: 10,
        reservedQuantity: 0,
        availableQuantity: 10,
        lowStockThreshold: 5,
        updatedAt: new Date(),
      });

      await service.adjust('1', { changeAmount: 10, reason: 'RESTOCK', note: '   ' }, '42');
      expect(repo.adjustInTransaction).toHaveBeenCalledWith({
        productId: 1n,
        changeAmount: 10,
        reason: InventoryChangeReason.RESTOCK,
        actorId: 42n,
        referenceCode: null,
        note: null,
      });
    });

    it('delegates deductStockAtomic and restoreStockAtomic with ORDER_* reasons and signed deltas', async () => {
      const fakeTx = {} as Prisma.TransactionClient;
      repo.applyStockChange.mockResolvedValue({
        productId: '10',
        sku: 'SKU-10',
        name: 'Item 10',
        stockQuantity: 5,
        reservedQuantity: 0,
        availableQuantity: 5,
        lowStockThreshold: 5,
        updatedAt: new Date(),
      });

      await service.deductStockAtomic(fakeTx, {
        productId: '10',
        quantity: 3,
        actorId: '99',
        referenceCode: 'ORD-001',
      });
      expect(repo.applyStockChange).toHaveBeenCalledWith(fakeTx, {
        productId: 10n,
        changeAmount: -3,
        reason: InventoryChangeReason.ORDER_DEDUCT,
        actorId: 99n,
        referenceCode: 'ORD-001',
        note: null,
      });

      await service.restoreStockAtomic(fakeTx, {
        productId: 10n,
        quantity: 3,
        referenceCode: 'ORD-001',
        note: 'Cancelled',
      });
      expect(repo.applyStockChange).toHaveBeenCalledWith(fakeTx, {
        productId: 10n,
        changeAmount: 3,
        reason: InventoryChangeReason.ORDER_CANCEL_RESTORE,
        actorId: null,
        referenceCode: 'ORD-001',
        note: 'Cancelled',
        allowSoftDeletedProduct: true,
      });
    });

    it('rejects non-positive quantity and oversized referenceCode in atomic helpers', async () => {
      const fakeTx = {} as Prisma.TransactionClient;
      await expect(
        service.deductStockAtomic(fakeTx, { productId: '1', quantity: 0 }),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        service.restoreStockAtomic(fakeTx, { productId: '1', quantity: -2 }),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        service.deductStockAtomic(fakeTx, { productId: '1', quantity: 1, referenceCode: 'A'.repeat(101) }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('InventoryRepository.applyStockChange guards', () => {
    const repo = new InventoryRepository(
      {} as PrismaService,
      { log: jest.fn() } as never,
    );

    it('throws 404 when product is missing or soft-deleted', async () => {
      const tx = {
        $queryRaw: jest.fn().mockResolvedValueOnce([{ id: '1', sku: 'S', name: 'N', deleted_at: new Date() }]),
        $executeRaw: jest.fn(),
      } as unknown as Prisma.TransactionClient;

      await expect(
        repo.applyStockChange(tx, {
          productId: 1n,
          changeAmount: 1,
          reason: InventoryChangeReason.RESTOCK,
          actorId: 1n,
          referenceCode: null,
          note: null,
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws 409 when resulting stock drops below reservedQuantity or exceeds MAX_UNSIGNED_INT', async () => {
      const txBelow = {
        $queryRaw: jest
          .fn()
          .mockResolvedValueOnce([{ id: '1', sku: 'S', name: 'N', deleted_at: null }])
          .mockResolvedValueOnce([
            { id: '10', product_id: '1', stock_quantity: 5, reserved_quantity: 3, low_stock_threshold: 2 },
          ]),
        $executeRaw: jest.fn(),
      } as unknown as Prisma.TransactionClient;

      await expect(
        repo.applyStockChange(txBelow, {
          productId: 1n,
          changeAmount: -3,
          reason: InventoryChangeReason.ADJUSTMENT,
          actorId: 1n,
          referenceCode: null,
          note: null,
        }),
      ).rejects.toBeInstanceOf(ConflictException);

      const txOverflow = {
        $queryRaw: jest
          .fn()
          .mockResolvedValueOnce([{ id: '1', sku: 'S', name: 'N', deleted_at: null }])
          .mockResolvedValueOnce([
            { id: '10', product_id: '1', stock_quantity: MAX_UNSIGNED_INT, reserved_quantity: 0, low_stock_threshold: 2 },
          ]),
        $executeRaw: jest.fn(),
      } as unknown as Prisma.TransactionClient;

      await expect(
        repo.applyStockChange(txOverflow, {
          productId: 1n,
          changeAmount: 1,
          reason: InventoryChangeReason.RESTOCK,
          actorId: 1n,
          referenceCode: null,
          note: null,
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });
});
