import { Injectable, NotFoundException } from '@nestjs/common';
import { PaginationQueryDto, buildPaginationMeta } from '../../common/dto/pagination-query.dto';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { parseBigIntId } from '../../common/utils/parse-bigint-id.util';
import { CategoryResponseDto } from './dto/category-response.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { CategoriesRepository, CategoryEntity } from './categories.repository';

/** Maps a CategoryEntity into its string-ID DTO representation. */
function toCategoryResponse(entity: CategoryEntity): CategoryResponseDto {
  return {
    id: entity.id.toString(),
    parentId: entity.parentId !== null ? entity.parentId.toString() : null,
    slug: entity.slug,
    name: entity.name,
    description: entity.description,
    imageUrl: entity.imageUrl,
    sortOrder: entity.sortOrder,
    isActive: entity.isActive,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}

/** Business logic service for public and admin category operations. */
@Injectable()
export class CategoriesService {
  constructor(private readonly categoriesRepository: CategoriesRepository) {}

  /** Returns paginated visible categories (active & non-deleted with all ancestors visible). */
  async listPublic(query: PaginationQueryDto): Promise<PaginatedResult<CategoryResponseDto[]>> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;
    const { items, total } = await this.categoriesRepository.findVisiblePaginated(skip, pageSize);
    return {
      data: items.map(toCategoryResponse),
      meta: buildPaginationMeta(page, pageSize, total),
    };
  }

  /** Returns a single visible category by slug or throws 404 CATEGORY_NOT_FOUND. */
  async getPublicBySlug(slug: string): Promise<CategoryResponseDto> {
    const category = await this.categoriesRepository.findVisibleBySlug(slug);
    if (!category) {
      throw new NotFoundException({ code: 'CATEGORY_NOT_FOUND', message: 'Category not found' });
    }
    return toCategoryResponse(category);
  }

  /** Creates a new category. */
  async create(dto: CreateCategoryDto): Promise<CategoryResponseDto> {
    const parentId = dto.parentId !== undefined && dto.parentId !== null ? parseBigIntId(dto.parentId, 'parentId') : null;
    const created = await this.categoriesRepository.createCategory({
      parentId,
      slug: dto.slug.trim(),
      name: dto.name.trim(),
      description: dto.description ?? null,
      imageUrl: dto.imageUrl ?? null,
      sortOrder: dto.sortOrder ?? 0,
      isActive: dto.isActive ?? true,
    });
    return toCategoryResponse(created);
  }

  /** Updates a category by decimal string ID, preventing self-parent and concurrent cycles. */
  async update(id: string, dto: UpdateCategoryDto): Promise<CategoryResponseDto> {
    const categoryId = parseBigIntId(id, 'categoryId');
    let parentId: bigint | null | undefined;
    if (dto.parentId !== undefined) {
      parentId = dto.parentId === null ? null : parseBigIntId(dto.parentId, 'parentId');
    }
    const updated = await this.categoriesRepository.updateCategory(categoryId, {
      parentId,
      slug: dto.slug?.trim(),
      name: dto.name?.trim(),
      description: dto.description,
      imageUrl: dto.imageUrl,
      sortOrder: dto.sortOrder,
      isActive: dto.isActive,
    });
    return toCategoryResponse(updated);
  }

  /** Soft-deletes a category by decimal string ID when no dependencies exist. */
  async remove(id: string): Promise<void> {
    const categoryId = parseBigIntId(id, 'categoryId');
    await this.categoriesRepository.softDelete(categoryId);
  }
}
