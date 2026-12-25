import { BadRequestException, Injectable } from '@nestjs/common';
import { OrderStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  DailyRevenuePointDto,
  OrdersByStatusDto,
  OverviewReportResponseDto,
  RevenueReportQueryDto,
  RevenueReportResponseDto,
} from './dto/reports.dto';

const UTC_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Strictly validates a YYYY-MM-DD string as a real UTC calendar date and returns midnight UTC Date. */
export function parseStrictUtcDate(raw: string, fieldName: string): Date {
  if (!UTC_DATE_REGEX.test(raw)) {
    throw new BadRequestException({
      code: 'INVALID_DATE_RANGE',
      message: `${fieldName} must be a valid date in YYYY-MM-DD format`,
    });
  }
  const [yearStr, monthStr, dayStr] = raw.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const date = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new BadRequestException({
      code: 'INVALID_DATE_RANGE',
      message: `${fieldName} is not a valid calendar date`,
    });
  }
  return date;
}

/** Analytics/reporting service for admin dashboard (CP-13). */
@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Returns high-level counts excluding soft-deleted records. */
  async getOverview(): Promise<OverviewReportResponseDto> {
    const [productCountRows, lowStockRows, orderStatusRows, customerCountRows] = await Promise.all([
      this.prisma.$queryRaw<Array<{ total: bigint | number | string }>>`
        SELECT COUNT(*) AS total FROM products WHERE deleted_at IS NULL
      `,
      this.prisma.$queryRaw<Array<{ total: bigint | number | string }>>`
        SELECT COUNT(*) AS total
        FROM products p
        INNER JOIN inventory inv ON inv.product_id = p.id
        WHERE p.deleted_at IS NULL
          AND GREATEST(0, CAST(inv.stock_quantity AS SIGNED) - CAST(inv.reserved_quantity AS SIGNED)) <= inv.low_stock_threshold
      `,
      this.prisma.$queryRaw<Array<{ status: OrderStatus; total: bigint | number | string }>>`
        SELECT status, COUNT(*) AS total
        FROM orders
        WHERE deleted_at IS NULL
        GROUP BY status
      `,
      this.prisma.$queryRaw<Array<{ total: bigint | number | string }>>`
        SELECT COUNT(*) AS total
        FROM users u
        INNER JOIN roles r ON r.id = u.role_id
        WHERE u.deleted_at IS NULL
          AND r.code = 'CUSTOMER'
      `,
    ]);

    const ordersByStatus: OrdersByStatusDto = {
      PENDING: 0,
      CONFIRMED: 0,
      SHIPPING: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    };

    for (const row of orderStatusRows) {
      ordersByStatus[row.status] = Number(row.total);
    }

    return {
      totalProducts: Number(productCountRows[0]?.total ?? 0),
      lowStockProducts: Number(lowStockRows[0]?.total ?? 0),
      ordersByStatus,
      totalCustomers: Number(customerCountRows[0]?.total ?? 0),
    };
  }

  /**
   * Computes daily UTC revenue from non-deleted COD orders that are DELIVERED and PAID.
   * Uses each order's earliest DELIVERED transition timestamp in order_status_history.
   */
  async getRevenue(query: RevenueReportQueryDto): Promise<RevenueReportResponseDto> {
    const startUtc = parseStrictUtcDate(query.from, 'from');
    const endStartUtc = parseStrictUtcDate(query.to, 'to');

    if (startUtc.getTime() > endStartUtc.getTime()) {
      throw new BadRequestException({
        code: 'INVALID_DATE_RANGE',
        message: 'from date must not be later than to date',
      });
    }

    const endExclusiveUtc = new Date(endStartUtc.getTime() + 24 * 60 * 60 * 1000);

    const rows = await this.prisma.$queryRaw<
      Array<{ delivered_date: string; total_amount: string }>
    >`
      SELECT
        DATE_FORMAT(d.delivered_at, '%Y-%m-%d') AS delivered_date,
        CAST(o.total_amount AS CHAR) AS total_amount
      FROM orders o
      INNER JOIN (
        SELECT order_id, MIN(created_at) AS delivered_at
        FROM order_status_history
        WHERE to_status = 'DELIVERED'
        GROUP BY order_id
      ) d ON d.order_id = o.id
      WHERE o.deleted_at IS NULL
        AND o.payment_method = 'COD'
        AND o.status = 'DELIVERED'
        AND o.payment_status = 'PAID'
        AND d.delivered_at >= ${startUtc}
        AND d.delivered_at < ${endExclusiveUtc}
      ORDER BY delivered_date ASC, o.id ASC
    `;

    const dailyMap = new Map<string, { revenue: bigint; orderCount: number }>();
    let totalRevenue = 0n;

    for (const row of rows) {
      const amount = BigInt(row.total_amount);
      totalRevenue += amount;
      const existing = dailyMap.get(row.delivered_date);
      if (existing) {
        existing.revenue += amount;
        existing.orderCount += 1;
      } else {
        dailyMap.set(row.delivered_date, { revenue: amount, orderCount: 1 });
      }
    }

    const daily: DailyRevenuePointDto[] = Array.from(dailyMap.entries())
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([date, agg]) => ({
        date,
        revenue: agg.revenue.toString(),
        orderCount: agg.orderCount,
      }));

    return {
      from: query.from,
      to: query.to,
      totalRevenue: totalRevenue.toString(),
      daily,
    };
  }
}
