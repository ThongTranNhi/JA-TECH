import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

/** Query DTO for paginated admin listing of specification definitions. */
export class ListSpecDefinitionsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: '1', description: 'Optional category ID filter (positive integer string)' })
  @IsOptional()
  @IsString()
  @Matches(/^[1-9]\d*$/, { message: 'categoryId must be a positive integer string' })
  categoryId?: string;
}
