import { Injectable, NotFoundException } from '@nestjs/common';
import { PaginationQueryDto, buildPaginationMeta } from '../../common/dto/pagination-query.dto';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { parseBigIntId } from '../../common/utils/parse-bigint-id.util';
import { BrandEntity, BrandsRepository } from './brands.repository';
import { BrandResponseDto } from './dto/brand-response.dto';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';

/** Maps a BrandEntity into its string-ID DTO representation. */
function toBrandResponse(entity: BrandEntity): BrandResponseDto {
  return {
    id: entity.id.toString(),
    slug: entity.slug,
    name: entity.name,
    logoUrl: entity.logoUrl,
    isActive: entity.isActive,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}

/** Business logic service for public and admin brand operations. */
@Injectable()
export class BrandsService {
  constructor(private readonly brandsRepository: BrandsRepository) {}

  /** Returns paginated visible (active and non-deleted) brands. */
  async listPublic(query: PaginationQueryDto): Promise<PaginatedResult<BrandResponseDto[]>> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;
    const { items, total } = await this.brandsRepository.findVisiblePaginated(skip, pageSize);
    return {
      data: items.map(toBrandResponse),
      meta: buildPaginationMeta(page, pageSize, total),
    };
  }

  /** Returns a single visible brand by slug or throws 404 BRAND_NOT_FOUND. */
  async getPublicBySlug(slug: string): Promise<BrandResponseDto> {
    const brand = await this.brandsRepository.findVisibleBySlug(slug);
    if (!brand) {
      throw new NotFoundException({ code: 'BRAND_NOT_FOUND', message: 'Brand not found' });
    }
    return toBrandResponse(brand);
  }

  /** Creates a new brand. */
  async create(dto: CreateBrandDto): Promise<BrandResponseDto> {
    const created = await this.brandsRepository.createBrand({
      slug: dto.slug.trim(),
      name: dto.name.trim(),
      logoUrl: dto.logoUrl ?? null,
      isActive: dto.isActive ?? true,
    });
    return toBrandResponse(created);
  }

  /** Updates a brand by decimal string ID. */
  async update(id: string, dto: UpdateBrandDto): Promise<BrandResponseDto> {
    const brandId = parseBigIntId(id, 'brandId');
    const updated = await this.brandsRepository.updateBrand(brandId, {
      slug: dto.slug?.trim(),
      name: dto.name?.trim(),
      logoUrl: dto.logoUrl,
      isActive: dto.isActive,
    });
    return toBrandResponse(updated);
  }

  /** Soft-deletes a brand by decimal string ID when no dependent products exist. */
  async remove(id: string): Promise<void> {
    const brandId = parseBigIntId(id, 'brandId');
    await this.brandsRepository.softDelete(brandId);
  }
}
