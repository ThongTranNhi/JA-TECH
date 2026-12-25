import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';

/** Query parameters for GET /api/v1/admin/reports/revenue (UTC YYYY-MM-DD inclusive). */
export class RevenueReportQueryDto {
  @ApiProperty({ description: 'Start date (UTC, inclusive, YYYY-MM-DD)', example: '2026-12-01' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  from!: string;

  @ApiProperty({ description: 'End date (UTC, inclusive, YYYY-MM-DD)', example: '2026-12-31' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  to!: string;
}

/** Order counts grouped by OrderStatus. */
export class OrdersByStatusDto {
  @ApiProperty({ example: 3 })
  PENDING!: number;

  @ApiProperty({ example: 2 })
  CONFIRMED!: number;

  @ApiProperty({ example: 1 })
  SHIPPING!: number;

  @ApiProperty({ example: 10 })
  DELIVERED!: number;

  @ApiProperty({ example: 1 })
  CANCELLED!: number;
}

/** Response payload for GET /api/v1/admin/reports/overview. */
export class OverviewReportResponseDto {
  @ApiProperty({ example: 50 })
  totalProducts!: number;

  @ApiProperty({ example: 4 })
  lowStockProducts!: number;

  @ApiProperty({ type: OrdersByStatusDto })
  ordersByStatus!: OrdersByStatusDto;

  @ApiProperty({ example: 120 })
  totalCustomers!: number;
}

/** Daily UTC revenue entry. */
export class DailyRevenuePointDto {
  @ApiProperty({ example: '2026-12-23' })
  date!: string;

  @ApiProperty({ description: 'Revenue in VND as exact decimal string', example: '17000000' })
  revenue!: string;

  @ApiProperty({ example: 2 })
  orderCount!: number;
}

/** Response payload for GET /api/v1/admin/reports/revenue. */
export class RevenueReportResponseDto {
  @ApiProperty({ example: '2026-12-01' })
  from!: string;

  @ApiProperty({ example: '2026-12-31' })
  to!: string;

  @ApiProperty({ description: 'Total revenue in VND as exact decimal string', example: '17000000' })
  totalRevenue!: string;

  @ApiProperty({ type: [DailyRevenuePointDto] })
  daily!: DailyRevenuePointDto[];
}
