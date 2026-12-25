import { BadRequestException } from '@nestjs/common';
import { OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import { OrdersRepository } from './orders.repository';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  const mockOrder = {
    id: '1',
    orderCode: 'JT-20261223-AABBCCDD',
    userId: '10',
    status: OrderStatus.PENDING,
    paymentMethod: PaymentMethod.COD,
    paymentStatus: PaymentStatus.UNPAID,
    isDemoPayment: false,
    subtotal: '1000000',
    shippingFee: '0',
    totalAmount: '1000000',
    shippingName: 'Test User',
    shippingPhone: '0901234567',
    shippingAddress: '123 Test St',
    note: null,
    cancelledReason: null,
    createdAt: '2026-12-23T04:00:00.000Z',
    updatedAt: '2026-12-23T04:00:00.000Z',
  };

  let repo: jest.Mocked<OrdersRepository>;
  let service: OrdersService;

  beforeEach(() => {
    repo = {
      createOrderIdempotent: jest.fn().mockResolvedValue(mockOrder),
      listByOwner: jest.fn().mockResolvedValue({ items: [mockOrder], total: 1 }),
      findByCodeAndOwner: jest.fn().mockResolvedValue(mockOrder),
      cancelByCodeAndOwner: jest.fn().mockResolvedValue({ ...mockOrder, status: OrderStatus.CANCELLED }),
      demoPayByCodeAndOwner: jest.fn().mockResolvedValue({ ...mockOrder, paymentStatus: PaymentStatus.DEMO_PAID }),
    } as unknown as jest.Mocked<OrdersRepository>;
    service = new OrdersService(repo);
  });

  it('trims Idempotency-Key and rejects missing/blank/overlong keys', async () => {
    const dto = {
      shippingName: 'Test User',
      shippingPhone: '0901234567',
      shippingAddress: '123 Test St',
      paymentMethod: PaymentMethod.COD,
    };

    await service.checkout('10', '  key-123  ', dto);
    expect(repo.createOrderIdempotent).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 10n, idempotencyKey: 'key-123' }),
    );

    await expect(service.checkout('10', undefined, dto)).rejects.toThrow(BadRequestException);
    await expect(service.checkout('10', '   ', dto)).rejects.toThrow(BadRequestException);
    await expect(service.checkout('10', 'a'.repeat(101), dto)).rejects.toThrow(BadRequestException);
  });

  it('validates orderCode format for get/cancel/demo-pay', async () => {
    await expect(service.getMyOrder('10', 'INVALID CODE!')).rejects.toThrow(BadRequestException);
    await expect(service.cancelMyOrder('10', '')).rejects.toThrow(BadRequestException);
    await expect(service.demoPayMyOrder('10', 'a'.repeat(51))).rejects.toThrow(BadRequestException);
  });

  it('paginates caller orders using metadata helper', async () => {
    const result = await service.listMyOrders('10', { page: 2, pageSize: 10 });
    expect(repo.listByOwner).toHaveBeenCalledWith(10n, 10, 10);
    expect(result.meta).toEqual({ page: 2, pageSize: 10, total: 1, totalPages: 1 });
  });
});
