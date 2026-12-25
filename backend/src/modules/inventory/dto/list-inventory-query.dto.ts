import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

/** Query parameters for GET /api/v1/admin/inventory. */
export class ListInventoryQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: ['true', 'false'],
    description:
      'Filter by low-stock state: true returns availableQuantity <= lowStockThreshold, false returns availableQuantity > lowStockThreshold',
  })
  @IsOptional()
  @IsIn(['true', 'false'])
  lowStock?: 'true' | 'false';
}
