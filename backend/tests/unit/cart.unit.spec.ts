import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CartRepository } from '../../src/modules/cart/cart.repository';
import { CartService } from '../../src/modules/cart/cart.service';
import { AddCartItemDto, UpdateCartItemDto } from '../../src/modules/cart/dto/cart-item-input.dto';
import { MAX_UNSIGNED_INT } from '../../src/modules/inventory/dto/adjust-inventory.dto';

describe('CP-10 Cart unit tests', () => {
  describe('DTO validation', () => {
    it('accepts valid positive INT UNSIGNED quantities and BIGINT UNSIGNED string productIds', async () => {
      const add = plainToInstance(AddCartItemDto, { productId: '9223372036854775812', quantity: MAX_UNSIGNED_INT });
      expect(await validate(add)).toHaveLength(0);

      const upd = plainToInstance(UpdateCartItemDto, { quantity: 1 });
      expect(await validate(upd)).toHaveLength(0);
    });

    it('rejects zero, negative, float, out-of-range quantities, and invalid productId', async () => {
      for (const bad of [
        { productId: '0', quantity: 1 },
        { productId: 'abc', quantity: 1 },
        { productId: '1', quantity: 0 },
        { productId: '1', quantity: -2 },
        { productId: '1', quantity: 1.5 },
        { productId: '1', quantity: MAX_UNSIGNED_INT + 1 },
      ]) {
        const dto = plainToInstance(AddCartItemDto, bad);
        expect((await validate(dto)).length).toBeGreaterThan(0);
      }

      for (const badQty of [0, -1, 2.5, MAX_UNSIGNED_INT + 1]) {
        const dto = plainToInstance(UpdateCartItemDto, { quantity: badQty });
        expect((await validate(dto)).length).toBeGreaterThan(0);
      }
    });
  });

  describe('CartService', () => {
    let repo: jest.Mocked<CartRepository>;
    let service: CartService;

    beforeEach(() => {
      repo = {
        findCartByOwner: jest.fn(),
        addItem: jest.fn(),
        updateItemQuantity: jest.fn(),
        removeItem: jest.fn(),
        clearItems: jest.fn(),
      } as unknown as jest.Mocked<CartRepository>;
      service = new CartService(repo);
    });

    it('forwards bigint or string owner IDs and optional TransactionClient to getCartByOwner', async () => {
      const tx = {} as Prisma.TransactionClient;
      repo.findCartByOwner.mockResolvedValue({ items: [], subtotal: '0' });

      await service.getCartByOwner('42', tx);
      expect(repo.findCartByOwner).toHaveBeenCalledWith(42n, tx);

      await service.getCartByOwner(9223372036854775812n);
      expect(repo.findCartByOwner).toHaveBeenCalledWith(9223372036854775812n, undefined);
    });

    it('forwards add, update, remove, and clear calls with parsed BigInt IDs', async () => {
      repo.addItem.mockResolvedValue({ cart: { items: [], subtotal: '0' }, created: true });
      repo.updateItemQuantity.mockResolvedValue({ items: [], subtotal: '0' });

      await service.addItem('1', { productId: '10', quantity: 2 });
      expect(repo.addItem).toHaveBeenCalledWith(1n, 10n, 2);

      await service.updateItem('1', '10', { quantity: 5 });
      expect(repo.updateItemQuantity).toHaveBeenCalledWith(1n, 10n, 5);

      await service.removeItem('1', '10');
      expect(repo.removeItem).toHaveBeenCalledWith(1n, 10n);

      await service.clearCart('1');
      expect(repo.clearItems).toHaveBeenCalledWith(1n);
    });
  });
});
