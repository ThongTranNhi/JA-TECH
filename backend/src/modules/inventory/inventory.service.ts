import { BadRequestException, Injectable } from '@nestjs/common';
import { InventoryChangeReason, Prisma } from '@prisma/client';
import { buildPaginationMeta, PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { parseBigIntId } from '../../common/utils/parse-bigint-id.util';
import {
  AdjustInventoryDto,
  MAX_INVENTORY_NOTE_CODE_POINTS,
  MAX_REFERENCE_CODE_CODE_POINTS,
  MAX_SIGNED_INT,
} from './dto/adjust-inventory.dto';
import { InventoryItemResponseDto, InventoryLogResponseDto } from './dto/inventory-response.dto';
import { ListInventoryQueryDto } from './dto/list-inventory-query.dto';
import { InventoryRepository } from './inventory.repository';

/** Input parameters for atomic order stock deduction/restoration executed inside a caller transaction. */
export interface AtomicStockOperationParams {
  productId: bigint | string;
  quantity: number;
  actorId?: bigint | string | null;
  referenceCode?: string | null;
  note?: string | null;
}

/**
 * Business logic for inventory listing, logs, manual adjustments,
 * and atomic order stock operations exported for CP-11 / CP-12.
 */
@Injectable()
export class InventoryService {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  /** Returns paginated inventory summaries for non-deleted products. */
  async list(query: ListInventoryQueryDto): Promise<PaginatedResult<InventoryItemResponseDto[]>> {
    const skip = (query.page - 1) * query.pageSize;
    const lowStock = query.lowStock === 'true' ? true : query.lowStock === 'false' ? false : undefined;

    const { items, total } = await this.inventoryRepository.list({
      lowStock,
      skip,
      take: query.pageSize,
    });

    return {
      data: items,
      meta: buildPaginationMeta(query.page, query.pageSize, total),
    };
  }

  /** Returns paginated movement logs for a non-deleted product's inventory record. */
  async listLogs(
    productIdRaw: string,
    query: PaginationQueryDto,
  ): Promise<PaginatedResult<InventoryLogResponseDto[]>> {
    const productId = parseBigIntId(productIdRaw, 'productId');
    const skip = (query.page - 1) * query.pageSize;

    const { items, total } = await this.inventoryRepository.listLogs(productId, skip, query.pageSize);

    return {
      data: items,
      meta: buildPaginationMeta(query.page, query.pageSize, total),
    };
  }

  /** Performs a manual RESTOCK or ADJUSTMENT mutation and records exactly one inventory log. */
  async adjust(
    productIdRaw: string,
    dto: AdjustInventoryDto,
    actorIdRaw: string,
  ): Promise<InventoryItemResponseDto> {
    const productId = parseBigIntId(productIdRaw, 'productId');
    const actorId = parseBigIntId(actorIdRaw, 'actorId');

    if (dto.reason === 'RESTOCK' && dto.changeAmount <= 0) {
      throw new BadRequestException({
        code: 'INVALID_RESTOCK_AMOUNT',
        message: 'RESTOCK requires a positive changeAmount',
      });
    }

    const note = this.normalizeOptionalNote(dto.note);

    return this.inventoryRepository.adjustInTransaction({
      productId,
      changeAmount: dto.changeAmount,
      reason: dto.reason as InventoryChangeReason,
      actorId,
      referenceCode: null,
      note,
    });
  }

  /**
   * Atomically deducts stock for an order inside the caller's transaction.
   * Writes an ORDER_DEDUCT log with negative delta. Caller owns idempotency and order state.
   */
  async deductStockAtomic(
    tx: Prisma.TransactionClient,
    params: AtomicStockOperationParams,
  ): Promise<InventoryItemResponseDto> {
    const productId = this.normalizeId(params.productId, 'productId');
    const quantity = this.validatePositiveQuantity(params.quantity);
    const actorId = params.actorId != null ? this.normalizeId(params.actorId, 'actorId') : null;
    const referenceCode = this.normalizeOptionalReferenceCode(params.referenceCode);
    const note = this.normalizeOptionalNote(params.note);

    return this.inventoryRepository.applyStockChange(tx, {
      productId,
      changeAmount: -quantity,
      reason: InventoryChangeReason.ORDER_DEDUCT,
      actorId,
      referenceCode,
      note,
    });
  }

  /**
   * Atomically restores stock for a cancelled order inside the caller's transaction.
   * Writes an ORDER_CANCEL_RESTORE log with positive delta. Caller owns idempotency and order state.
   */
  async restoreStockAtomic(
    tx: Prisma.TransactionClient,
    params: AtomicStockOperationParams,
  ): Promise<InventoryItemResponseDto> {
    const productId = this.normalizeId(params.productId, 'productId');
    const quantity = this.validatePositiveQuantity(params.quantity);
    const actorId = params.actorId != null ? this.normalizeId(params.actorId, 'actorId') : null;
    const referenceCode = this.normalizeOptionalReferenceCode(params.referenceCode);
    const note = this.normalizeOptionalNote(params.note);

    return this.inventoryRepository.applyStockChange(tx, {
      productId,
      changeAmount: quantity,
      reason: InventoryChangeReason.ORDER_CANCEL_RESTORE,
      actorId,
      referenceCode,
      note,
      allowSoftDeletedProduct: true,
    });
  }

  private normalizeId(id: bigint | string, fieldName: string): bigint {
    if (typeof id === 'bigint') {
      return parseBigIntId(id.toString(), fieldName);
    }
    return parseBigIntId(id, fieldName);
  }

  private validatePositiveQuantity(quantity: number): number {
    if (!Number.isInteger(quantity) || quantity <= 0 || quantity > MAX_SIGNED_INT) {
      throw new BadRequestException({
        code: 'INVALID_QUANTITY',
        message: `quantity must be a positive integer between 1 and ${MAX_SIGNED_INT}`,
      });
    }
    return quantity;
  }

  private normalizeOptionalNote(note?: string | null): string | null {
    if (note === undefined || note === null) {
      return null;
    }
    const trimmed = note.trim();
    if (trimmed.length === 0) {
      return null;
    }
    if (Array.from(trimmed).length > MAX_INVENTORY_NOTE_CODE_POINTS) {
      throw new BadRequestException({
        code: 'INVALID_NOTE',
        message: `note must not exceed ${MAX_INVENTORY_NOTE_CODE_POINTS} characters`,
      });
    }
    return trimmed;
  }

  private normalizeOptionalReferenceCode(referenceCode?: string | null): string | null {
    if (referenceCode === undefined || referenceCode === null) {
      return null;
    }
    const trimmed = referenceCode.trim();
    if (trimmed.length === 0) {
      return null;
    }
    if (Array.from(trimmed).length > MAX_REFERENCE_CODE_CODE_POINTS) {
      throw new BadRequestException({
        code: 'INVALID_REFERENCE_CODE',
        message: `referenceCode must not exceed ${MAX_REFERENCE_CODE_CODE_POINTS} characters`,
      });
    }
    return trimmed;
  }
}
