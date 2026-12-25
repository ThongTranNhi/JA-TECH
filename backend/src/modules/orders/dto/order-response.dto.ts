import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';

/** Snapshot of an order line item at the time of checkout. */
export class OrderItemResponseDto {
  @ApiProperty({ example: '1' })
  id!: string;

  @ApiProperty({ example: '10' })
  productId!: string;

  @ApiProperty({ example: 'NVIDIA GeForce RTX 4060' })
  productNameSnapshot!: string;

  @ApiProperty({ example: 'VGA-RTX4060-8G' })
  productSkuSnapshot!: string;

  @ApiPropertyOptional({ nullable: true, example: '/media/abc/thumb.webp' })
  productImageSnapshot!: string | null;

  @ApiProperty({ description: 'Unit price snapshot in VND as decimal string', example: '8500000' })
  unitPriceSnapshot!: string;

  @ApiProperty({ example: 1 })
  quantity!: number;

  @ApiProperty({ description: 'Line total in VND as decimal string', example: '8500000' })
  lineTotal!: string;
}

/** Audit trail entry for an order status transition. */
export class OrderStatusHistoryResponseDto {
  @ApiProperty({ example: '1' })
  id!: string;

  @ApiPropertyOptional({ enum: OrderStatus, nullable: true, example: null })
  fromStatus!: OrderStatus | null;

  @ApiProperty({ enum: OrderStatus, example: OrderStatus.PENDING })
  toStatus!: OrderStatus;

  @ApiPropertyOptional({ nullable: true, example: '1' })
  changedBy!: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'Order placed' })
  note!: string | null;

  @ApiProperty({ example: '2026-12-23T04:00:00.000Z' })
  createdAt!: string;
}

/** Order payload returned by customer order endpoints. IDs and VND amounts are strings. */
export class OrderResponseDto {
  @ApiProperty({ example: '1' })
  id!: string;

  @ApiProperty({ example: 'JT-20261223-A1B2C3D4' })
  orderCode!: string;

  @ApiProperty({ example: '1' })
  userId!: string;

  @ApiProperty({ enum: OrderStatus, example: OrderStatus.PENDING })
  status!: OrderStatus;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.COD })
  paymentMethod!: PaymentMethod;

  @ApiProperty({ enum: PaymentStatus, example: PaymentStatus.UNPAID })
  paymentStatus!: PaymentStatus;

  @ApiProperty({ description: 'True when paymentMethod is DEMO_ONLINE (simulated payment)', example: false })
  isDemoPayment!: boolean;

  @ApiProperty({ description: 'Subtotal in VND as decimal string', example: '8500000' })
  subtotal!: string;

  @ApiProperty({ description: 'Shipping fee in VND as decimal string (0 in CP-11)', example: '0' })
  shippingFee!: string;

  @ApiProperty({ description: 'Total amount in VND as decimal string', example: '8500000' })
  totalAmount!: string;

  @ApiProperty({ example: 'Nguyen Van A' })
  shippingName!: string;

  @ApiProperty({ example: '0901234567' })
  shippingPhone!: string;

  @ApiProperty({ example: '123 Le Loi, District 1, Ho Chi Minh City' })
  shippingAddress!: string;

  @ApiPropertyOptional({ nullable: true })
  note!: string | null;

  @ApiPropertyOptional({ nullable: true })
  cancelledReason!: string | null;

  @ApiProperty({ example: '2026-12-23T04:00:00.000Z' })
  createdAt!: string;

  @ApiProperty({ example: '2026-12-23T04:00:00.000Z' })
  updatedAt!: string;

  @ApiPropertyOptional({ type: [OrderItemResponseDto] })
  items?: OrderItemResponseDto[];

  @ApiPropertyOptional({ type: [OrderStatusHistoryResponseDto] })
  statusHistory?: OrderStatusHistoryResponseDto[];
}
