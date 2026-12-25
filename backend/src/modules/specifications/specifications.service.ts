import { Injectable } from '@nestjs/common';
import { buildPaginationMeta } from '../../common/dto/pagination-query.dto';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { parseBigIntId } from '../../common/utils/parse-bigint-id.util';
import { CategoriesService } from '../categories/categories.service';
import { CreateSpecDefinitionDto } from './dto/create-spec-definition.dto';
import { ListSpecDefinitionsQueryDto } from './dto/list-spec-definitions-query.dto';
import { SpecDefinitionResponseDto } from './dto/spec-definition-response.dto';
import { UpdateSpecDefinitionDto } from './dto/update-spec-definition.dto';
import { validateSpecDefinitionShape } from './spec-definition.validator';
import { SpecDefinitionEntity, SpecificationsRepository } from './specifications.repository';

/** Maps a SpecDefinitionEntity into its string-ID DTO representation. */
function toSpecResponse(entity: SpecDefinitionEntity): SpecDefinitionResponseDto {
  return {
    id: entity.id.toString(),
    categoryId: entity.categoryId.toString(),
    code: entity.code,
    label: entity.label,
    dataType: entity.dataType,
    unit: entity.unit,
    enumOptions: entity.enumOptions,
    isFilterable: entity.isFilterable,
    sortOrder: entity.sortOrder,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}

/** Business logic service for typed specification definitions. */
@Injectable()
export class SpecificationsService {
  constructor(
    private readonly specificationsRepository: SpecificationsRepository,
    private readonly categoriesService: CategoriesService,
  ) {}

  /** Returns filterable spec definitions for a visible category (reuses CP-05 visibility rules). */
  async listPublicByCategorySlug(slug: string): Promise<SpecDefinitionResponseDto[]> {
    const category = await this.categoriesService.getPublicBySlug(slug);
    const items = await this.specificationsRepository.findFilterableByCategoryId(BigInt(category.id));
    return items.map(toSpecResponse);
  }

  /** Returns paginated spec definitions with optional categoryId filter. */
  async listAdmin(query: ListSpecDefinitionsQueryDto): Promise<PaginatedResult<SpecDefinitionResponseDto[]>> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;
    const categoryId = query.categoryId !== undefined ? parseBigIntId(query.categoryId, 'categoryId') : undefined;
    const { items, total } = await this.specificationsRepository.findPaginated(skip, pageSize, categoryId);
    return {
      data: items.map(toSpecResponse),
      meta: buildPaginationMeta(page, pageSize, total),
    };
  }

  /** Creates a new typed specification definition after validating type/unit/enum rules. */
  async create(dto: CreateSpecDefinitionDto): Promise<SpecDefinitionResponseDto> {
    const categoryId = parseBigIntId(dto.categoryId, 'categoryId');
    const shape = validateSpecDefinitionShape(dto.dataType, dto.unit, dto.enumOptions);
    const created = await this.specificationsRepository.createSpec({
      categoryId,
      code: dto.code.trim(),
      label: dto.label.trim(),
      dataType: dto.dataType,
      unit: shape.unit,
      enumOptions: shape.enumOptions,
      isFilterable: dto.isFilterable ?? false,
      sortOrder: dto.sortOrder ?? 0,
    });
    return toSpecResponse(created);
  }

  /** Updates a specification definition (merged-state validation & reference protection run in repository). */
  async update(id: string, dto: UpdateSpecDefinitionDto): Promise<SpecDefinitionResponseDto> {
    const specId = parseBigIntId(id, 'specDefinitionId');
    const categoryId = dto.categoryId !== undefined ? parseBigIntId(dto.categoryId, 'categoryId') : undefined;
    const updated = await this.specificationsRepository.updateSpec(specId, {
      categoryId,
      code: dto.code?.trim(),
      label: dto.label?.trim(),
      dataType: dto.dataType,
      unit: dto.unit,
      enumOptions: dto.enumOptions,
      isFilterable: dto.isFilterable,
      sortOrder: dto.sortOrder,
    });
    return toSpecResponse(updated);
  }

  /** Deletes a specification definition when no product_specs reference it. */
  async remove(id: string): Promise<void> {
    const specId = parseBigIntId(id, 'specDefinitionId');
    await this.specificationsRepository.deleteSpec(specId);
  }
}
