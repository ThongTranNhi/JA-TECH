import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import {
  OverviewReportResponseDto,
  RevenueReportQueryDto,
  RevenueReportResponseDto,
} from './dto/reports.dto';
import { ReportsService } from './reports.service';

/** Admin reporting dashboard endpoints accessible to STAFF and ADMIN (CP-13). */
@ApiTags('admin-reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleCode.STAFF, RoleCode.ADMIN)
@Controller('admin/reports')
export class AdminReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  /** Returns overview counts (products, low-stock, orders by status, customers). */
  @Get('overview')
  @ApiOperation({ summary: 'Get dashboard overview report (STAFF, ADMIN)' })
  @ApiOkResponse({ type: OverviewReportResponseDto })
  getOverview(): Promise<OverviewReportResponseDto> {
    return this.reportsService.getOverview();
  }

  /** Returns UTC daily revenue for delivered & paid COD orders. */
  @Get('revenue')
  @ApiOperation({ summary: 'Get UTC daily revenue report for COD paid/delivered orders (STAFF, ADMIN)' })
  @ApiOkResponse({ type: RevenueReportResponseDto })
  getRevenue(@Query() query: RevenueReportQueryDto): Promise<RevenueReportResponseDto> {
    return this.reportsService.getRevenue(query);
  }
}
