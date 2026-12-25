import { BadRequestException, ConflictException } from '@nestjs/common';
import { OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import { PaymentsService } from './payments.service';

describe('PaymentsService', () => {
  const service = new PaymentsService();

  it('returns UNPAID as initial payment status for COD and DEMO_ONLINE', () => {
    expect(service.getInitialPaymentStatus(PaymentMethod.COD)).toBe(PaymentStatus.UNPAID);
    expect(service.getInitialPaymentStatus(PaymentMethod.DEMO_ONLINE)).toBe(PaymentStatus.UNPAID);
  });

  it('returns VOID when cancelling an order', () => {
    expect(service.getCancelPaymentStatus(PaymentStatus.UNPAID)).toBe(PaymentStatus.VOID);
    expect(service.getCancelPaymentStatus(PaymentStatus.DEMO_PAID)).toBe(PaymentStatus.VOID);
  });

  it('allows demo-pay only for UNPAID, non-CANCELLED DEMO_ONLINE orders', () => {
    expect(() =>
      service.assertCanDemoPay({
        paymentMethod: PaymentMethod.DEMO_ONLINE,
        paymentStatus: PaymentStatus.UNPAID,
        status: OrderStatus.PENDING,
      }),
    ).not.toThrow();

    expect(() =>
      service.assertCanDemoPay({
        paymentMethod: PaymentMethod.COD,
        paymentStatus: PaymentStatus.UNPAID,
        status: OrderStatus.PENDING,
      }),
    ).toThrow(BadRequestException);

    expect(() =>
      service.assertCanDemoPay({
        paymentMethod: PaymentMethod.DEMO_ONLINE,
        paymentStatus: PaymentStatus.DEMO_PAID,
        status: OrderStatus.PENDING,
      }),
    ).toThrow(ConflictException);

    expect(() =>
      service.assertCanDemoPay({
        paymentMethod: PaymentMethod.DEMO_ONLINE,
        paymentStatus: PaymentStatus.UNPAID,
        status: OrderStatus.CANCELLED,
      }),
    ).toThrow(ConflictException);
  });

  it('computes payment status for admin order transitions', () => {
    expect(
      service.getPaymentStatusForOrderTransition(
        PaymentMethod.COD,
        PaymentStatus.UNPAID,
        OrderStatus.DELIVERED,
      ),
    ).toBe(PaymentStatus.PAID);

    expect(
      service.getPaymentStatusForOrderTransition(
        PaymentMethod.DEMO_ONLINE,
        PaymentStatus.UNPAID,
        OrderStatus.DELIVERED,
      ),
    ).toBe(PaymentStatus.UNPAID);

    expect(
      service.getPaymentStatusForOrderTransition(
        PaymentMethod.DEMO_ONLINE,
        PaymentStatus.DEMO_PAID,
        OrderStatus.DELIVERED,
      ),
    ).toBe(PaymentStatus.DEMO_PAID);

    expect(
      service.getPaymentStatusForOrderTransition(
        PaymentMethod.COD,
        PaymentStatus.UNPAID,
        OrderStatus.CANCELLED,
      ),
    ).toBe(PaymentStatus.VOID);

    expect(
      service.getPaymentStatusForOrderTransition(
        PaymentMethod.DEMO_ONLINE,
        PaymentStatus.DEMO_PAID,
        OrderStatus.CANCELLED,
      ),
    ).toBe(PaymentStatus.VOID);
  });
});
