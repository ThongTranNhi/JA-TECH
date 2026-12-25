import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { RolesGuard } from '../../guards/roles.guard';
import { BrandsService } from './brands.service';
import { BrandResponseDto } from './dto/brand-response.dto';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';

/** Admin brand management endpoints accessible to STAFF and ADMIN. */
@ApiTags('admin-brands')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleCode.STAFF, RoleCode.ADMIN)
@Controller('admin/brands')
export class AdminBrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  /** Creates a new brand. */
  @Post()
  @ApiOperation({ summary: 'Create brand (STAFF, ADMIN)' })
  @ApiCreatedResponse({ type: BrandResponseDto, description: 'Created brand' })
  create(@Body() dto: CreateBrandDto): Promise<BrandResponseDto> {
    return this.brandsService.create(dto);
  }

  /** Updates a brand by ID. */
  @Patch(':id')
  @ApiOperation({ summary: 'Update brand (STAFF, ADMIN)' })
  @ApiOkResponse({ type: BrandResponseDto, description: 'Updated brand' })
  update(@Param('id') id: string, @Body() dto: UpdateBrandDto): Promise<BrandResponseDto> {
    return this.brandsService.update(id, dto);
  }

  /** Soft-deletes a brand (returns 204 with empty body). */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete brand (STAFF, ADMIN)' })
  @ApiNoContentResponse({ description: 'Brand soft-deleted' })
  async remove(@Param('id') id: string): Promise<void> {
    await this.brandsService.remove(id);
  }
}
