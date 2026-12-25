import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { parseBigIntId } from '../../common/utils/parse-bigint-id.util';
import { CartRepository } from './cart.repository';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart-item-input.dto';
import { CartResponseDto } from './dto/cart-response.dto';

/**
 * Business logic for user-owned shopping carts.
 * Exposes getCartByOwner() so CP-11 checkout can read live cart state inside its transaction.
 */
@Injectable()
export class CartService {
  constructor(private readonly cartRepository: CartRepository) {}

  /**
   * Returns the owner's current cart with live DB pricing and availability.
   * Does not create a cart row if none exists.
   */
  async getCartByOwner(userIdRaw: bigint | string, tx?: Prisma.TransactionClient): Promise<CartResponseDto> {
    const userId = typeof userIdRaw === 'bigint' ? parseBigIntId(userIdRaw.toString(), 'userId') : parseBigIntId(userIdRaw, 'userId');
    return this.cartRepository.findCartByOwner(userId, tx);
  }

  /** Adds a product line or merges into an existing one. Returns `created: true` for 201 or `false` for 200. */
  async addItem(
    userIdRaw: string,
    dto: AddCartItemDto,
  ): Promise<{ cart: CartResponseDto; created: boolean }> {
    const userId = parseBigIntId(userIdRaw, 'userId');
    const productId = parseBigIntId(dto.productId, 'productId');
    return this.cartRepository.addItem(userId, productId, dto.quantity);
  }

  /** Replaces the absolute quantity for an existing product line in the caller's cart. */
  async updateItem(
    userIdRaw: string,
    productIdRaw: string,
    dto: UpdateCartItemDto,
  ): Promise<CartResponseDto> {
    const userId = parseBigIntId(userIdRaw, 'userId');
    const productId = parseBigIntId(productIdRaw, 'productId');
    return this.cartRepository.updateItemQuantity(userId, productId, dto.quantity);
  }

  /** Removes a product line from the caller's cart (idempotent). */
  async removeItem(userIdRaw: string, productIdRaw: string): Promise<void> {
    const userId = parseBigIntId(userIdRaw, 'userId');
    const productId = parseBigIntId(productIdRaw, 'productId');
    await this.cartRepository.removeItem(userId, productId);
  }

  /** Clears all line items from the caller's cart (idempotent). */
  async clearCart(userIdRaw: string): Promise<void> {
    const userId = parseBigIntId(userIdRaw, 'userId');
    await this.cartRepository.clearItems(userId);
  }
}
