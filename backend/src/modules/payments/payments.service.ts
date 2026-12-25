import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';

export interface DemoPayOrderState {
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
}

/**
 * Payment domain rules for MVP methods (COD and simulated DEMO_ONLINE).
 * Never calls an external payment gateway.
 */
@Injectable()
export class PaymentsService {
  /** Initial payment status assigned when an order is created at checkout. */
  getInitialPaymentStatus(method: PaymentMethod): PaymentStatus {
    void method;
    return PaymentStatus.UNPAID;
  }

  /** Payment status assigned when a PENDING order is cancelled. */
  getCancelPaymentStatus(currentStatus: PaymentStatus): PaymentStatus {
    void currentStatus;
    return PaymentStatus.VOID;
  }

  /** Computes the next payment status for an admin order state transition. */
  getPaymentStatusForOrderTransition(
    paymentMethod: PaymentMethod,
    currentStatus: PaymentStatus,
    nextOrderStatus: OrderStatus,
  ): PaymentStatus {
    if (nextOrderStatus === OrderStatus.CANCELLED) {
      return this.getCancelPaymentStatus(currentStatus);
    }
    if (nextOrderStatus === OrderStatus.DELIVERED && paymentMethod === PaymentMethod.COD) {
      return PaymentStatus.PAID;
    }
    return currentStatus;
  }

  /**
   * Validates that an order is eligible for a single simulated DEMO_ONLINE payment.
   * Rejects COD orders, cancelled orders, and orders already paid/voided.
   */
  assertCanDemoPay(order: DemoPayOrderState): void {
    if (order.paymentMethod !== PaymentMethod.DEMO_ONLINE) {
      throw new BadRequestException({
        code: 'DEMO_PAY_NOT_SUPPORTED',
        message: 'Demo payment is only supported for DEMO_ONLINE orders',
      });
    }

    if (order.status === OrderStatus.CANCELLED) {
      throw new ConflictException({
        code: 'ORDER_ALREADY_CANCELLED',
        message: 'Cannot pay for a cancelled order',
      });
    }

    if (order.paymentStatus !== PaymentStatus.UNPAID) {
      throw new ConflictException({
        code: 'ORDER_ALREADY_PAID',
        message: 'Order has already been paid or voided',
      });
    }
  }
}
