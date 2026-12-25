import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { SpecDataType } from '@prisma/client';
import { isDuplicateKeyError } from '../../common/utils/prisma-error.util';
import { PrismaService } from '../../prisma/prisma.service';
import { validateSpecDefinitionShape } from './spec-definition.validator';

/** Safe database projection shape for SpecDefinition records. */
export interface SpecDefinitionEntity {
  id: bigint;
  categoryId: bigint;
  code: string;
  label: string;
  dataType: SpecDataType;
  unit: string | null;
  enumOptions: string[] | null;
  isFilterable: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

interface RawSpecRow {
  id: string;
  category_id: string;
  code: string;
  label: string;
  data_type: SpecDataType;
  unit: string | null;
  enum_options: unknown;
  is_filterable: number | boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

interface RawCountRow {
  total: bigint | number | string;
}

/** Parses JSON enumOptions safely from MySQL JSON column. */
function parseEnumOptions(raw: unknown): string[] | null {
  if (raw === null || raw === undefined) {
    return null;
  }
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item));
  }
  if (typeof raw === 'string') {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((item) => String(item)) : null;
  }
  return null;
}

/** Maps a raw MySQL spec_definitions row (with CAST IDs as CHAR) to SpecDefinitionEntity. */
function mapRawSpecRow(row: RawSpecRow): SpecDefinitionEntity {
  return {
    id: BigInt(row.id),
    categoryId: BigInt(row.category_id),
    code: row.code,
    label: row.label,
    dataType: row.data_type,
    unit: row.unit,
    enumOptions: parseEnumOptions(row.enum_options),
    isFilterable: Boolean(row.is_filterable),
    sortOrder: Number(row.sort_order),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Checks whether two string arrays contain the exact same values in the same order. */
function arraysEqual(a: string[] | null, b: string[] | null): boolean {
  if (a === b) {
    return true;
  }
  if (!a || !b || a.length !== b.length) {
    return false;
  }
  return a.every((val, idx) => val === b[idx]);
}

/**
 * Data access layer for typed specification definitions using CAST(... AS CHAR)
 * and CAST(CAST(? AS CHAR) AS UNSIGNED) for full BIGINT UNSIGNED fidelity.
 */
@Injectable()
export class SpecificationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Returns filterable spec definitions for a visible category ordered by sort_order, id (numeric BIGINT). */
  async findFilterableByCategoryId(categoryId: bigint): Promise<SpecDefinitionEntity[]> {
    const rows = await this.prisma.$queryRaw<RawSpecRow[]>`
      SELECT
        CAST(sd.id AS CHAR) AS id,
        CAST(sd.category_id AS CHAR) AS category_id,
        sd.code, sd.label, sd.data_type, sd.unit, sd.enum_options, sd.is_filterable, sd.sort_order, sd.created_at, sd.updated_at
      FROM spec_definitions sd
      WHERE sd.category_id = CAST(CAST(${categoryId.toString()} AS CHAR) AS UNSIGNED)
        AND sd.is_filterable = 1
      ORDER BY sd.sort_order ASC, sd.id ASC
    `;
    return rows.map(mapRawSpecRow);
  }

  /** Returns paginated spec definitions with optional categoryId filter (numeric BIGINT ordering). */
  async findPaginated(
    skip: number,
    take: number,
    categoryId?: bigint,
  ): Promise<{ items: SpecDefinitionEntity[]; total: number }> {
    if (categoryId !== undefined) {
      const catStr = categoryId.toString();
      const [rows, countRows] = await this.prisma.$transaction([
        this.prisma.$queryRaw<RawSpecRow[]>`
          SELECT
            CAST(sd.id AS CHAR) AS id,
            CAST(sd.category_id AS CHAR) AS category_id,
            sd.code, sd.label, sd.data_type, sd.unit, sd.enum_options, sd.is_filterable, sd.sort_order, sd.created_at, sd.updated_at
          FROM spec_definitions sd
          WHERE sd.category_id = CAST(CAST(${catStr} AS CHAR) AS UNSIGNED)
          ORDER BY sd.sort_order ASC, sd.id ASC
          LIMIT ${take} OFFSET ${skip}
        `,
        this.prisma.$queryRaw<RawCountRow[]>`
          SELECT COUNT(*) AS total
          FROM spec_definitions sd
          WHERE sd.category_id = CAST(CAST(${catStr} AS CHAR) AS UNSIGNED)
        `,
      ]);
      return { items: rows.map(mapRawSpecRow), total: Number(countRows[0]?.total ?? 0) };
    }

    const [rows, countRows] = await this.prisma.$transaction([
      this.prisma.$queryRaw<RawSpecRow[]>`
        SELECT
          CAST(sd.id AS CHAR) AS id,
          CAST(sd.category_id AS CHAR) AS category_id,
          sd.code, sd.label, sd.data_type, sd.unit, sd.enum_options, sd.is_filterable, sd.sort_order, sd.created_at, sd.updated_at
        FROM spec_definitions sd
        ORDER BY sd.category_id ASC, sd.sort_order ASC, sd.id ASC
        LIMIT ${take} OFFSET ${skip}
      `,
      this.prisma.$queryRaw<RawCountRow[]>`
        SELECT COUNT(*) AS total FROM spec_definitions sd
      `,
    ]);
    return { items: rows.map(mapRawSpecRow), total: Number(countRows[0]?.total ?? 0) };
  }

  /**
   * Creates a spec definition inside a transaction locking the parent category row
   * with FOR UPDATE so concurrent category soft-delete cannot leave an orphan spec.
   */
  async createSpec(input: {
    categoryId: bigint;
    code: string;
    label: string;
    dataType: SpecDataType;
    unit: string | null;
    enumOptions: string[] | null;
    isFilterable: boolean;
    sortOrder: number;
  }): Promise<SpecDefinitionEntity> {
    return this.prisma.$transaction(async (tx) => {
      const catStr = input.categoryId.toString();
      const catRows = await tx.$queryRaw<Array<{ found: number }>>`
        SELECT 1 AS found
        FROM categories
        WHERE id = CAST(CAST(${catStr} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
        FOR UPDATE
      `;
      if (catRows.length === 0) {
        throw new NotFoundException({ code: 'CATEGORY_NOT_FOUND', message: 'Category not found' });
      }

      const enumJson = input.enumOptions !== null ? JSON.stringify(input.enumOptions) : null;
      try {
        await tx.$executeRaw`
          INSERT INTO spec_definitions (
            category_id, code, label, data_type, unit, enum_options, is_filterable, sort_order, created_at, updated_at
          )
          VALUES (
            CAST(CAST(${catStr} AS CHAR) AS UNSIGNED),
            ${input.code}, ${input.label}, ${input.dataType}, ${input.unit},
            ${enumJson}, ${input.isFilterable ? 1 : 0}, ${input.sortOrder}, NOW(3), NOW(3)
          )
        `;
      } catch (error: unknown) {
        if (isDuplicateKeyError(error)) {
          throw new ConflictException({
            code: 'SPEC_CODE_EXISTS',
            message: 'Specification code already exists in this category',
          });
        }
        throw error;
      }

      const created = await tx.$queryRaw<RawSpecRow[]>`
        SELECT
          CAST(id AS CHAR) AS id,
          CAST(category_id AS CHAR) AS category_id,
          code, label, data_type, unit, enum_options, is_filterable, sort_order, created_at, updated_at
        FROM spec_definitions
        WHERE category_id = CAST(CAST(${catStr} AS CHAR) AS UNSIGNED) AND code = ${input.code}
        LIMIT 1
      `;
      return mapRawSpecRow(created[0]);
    });
  }

  /**
   * Updates a spec definition after locking the row, validating the merged state,
   * and blocking changes to definition fields when referenced by product_specs.
   */
  async updateSpec(
    id: bigint,
    patch: {
      categoryId?: bigint;
      code?: string;
      label?: string;
      dataType?: SpecDataType;
      unit?: string | null;
      enumOptions?: string[] | null;
      isFilterable?: boolean;
      sortOrder?: number;
    },
  ): Promise<SpecDefinitionEntity> {
    return this.prisma.$transaction(async (tx) => {
      const idStr = id.toString();
      const existingRows = await tx.$queryRaw<RawSpecRow[]>`
        SELECT
          CAST(id AS CHAR) AS id,
          CAST(category_id AS CHAR) AS category_id,
          code, label, data_type, unit, enum_options, is_filterable, sort_order, created_at, updated_at
        FROM spec_definitions
        WHERE id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED)
        FOR UPDATE
      `;
      if (!existingRows[0]) {
        throw new NotFoundException({ code: 'SPEC_DEFINITION_NOT_FOUND', message: 'Specification definition not found' });
      }
      const existing = mapRawSpecRow(existingRows[0]);

      const nextCategoryId = patch.categoryId ?? existing.categoryId;
      const nextCode = patch.code ?? existing.code;
      const nextLabel = patch.label ?? existing.label;
      const nextDataType = patch.dataType ?? existing.dataType;
      const rawNextUnit = patch.unit !== undefined ? patch.unit : existing.unit;
      const rawNextEnum = patch.enumOptions !== undefined ? patch.enumOptions : existing.enumOptions;
      const nextFilterable = patch.isFilterable ?? existing.isFilterable;
      const nextSortOrder = patch.sortOrder ?? existing.sortOrder;

      const shape = validateSpecDefinitionShape(nextDataType, rawNextUnit, rawNextEnum);

      const definitionChanged =
        nextCategoryId !== existing.categoryId ||
        nextCode !== existing.code ||
        nextDataType !== existing.dataType ||
        shape.unit !== existing.unit ||
        !arraysEqual(shape.enumOptions, existing.enumOptions);

      if (definitionChanged) {
        const [refCount] = await tx.$queryRaw<RawCountRow[]>`
          SELECT COUNT(*) AS total
          FROM product_specs
          WHERE spec_definition_id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED)
        `;
        if (Number(refCount?.total ?? 0) > 0) {
          throw new ConflictException({
            code: 'SPEC_DEFINITION_IN_USE',
            message: 'Cannot modify definition fields while referenced by product specifications',
          });
        }
      }

      if (patch.categoryId !== undefined && patch.categoryId !== existing.categoryId) {
        const catRows = await tx.$queryRaw<Array<{ found: number }>>`
          SELECT 1 AS found
          FROM categories
          WHERE id = CAST(CAST(${nextCategoryId.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
          FOR UPDATE
        `;
        if (catRows.length === 0) {
          throw new NotFoundException({ code: 'CATEGORY_NOT_FOUND', message: 'Category not found' });
        }
      }

      const enumJson = shape.enumOptions !== null ? JSON.stringify(shape.enumOptions) : null;
      try {
        await tx.$executeRaw`
          UPDATE spec_definitions
          SET
            category_id = CAST(CAST(${nextCategoryId.toString()} AS CHAR) AS UNSIGNED),
            code = ${nextCode},
            label = ${nextLabel},
            data_type = ${nextDataType},
            unit = ${shape.unit},
            enum_options = ${enumJson},
            is_filterable = ${nextFilterable ? 1 : 0},
            sort_order = ${nextSortOrder},
            updated_at = NOW(3)
          WHERE id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED)
        `;
      } catch (error: unknown) {
        if (isDuplicateKeyError(error)) {
          throw new ConflictException({
            code: 'SPEC_CODE_EXISTS',
            message: 'Specification code already exists in this category',
          });
        }
        throw error;
      }

      const updatedRows = await tx.$queryRaw<RawSpecRow[]>`
        SELECT
          CAST(id AS CHAR) AS id,
          CAST(category_id AS CHAR) AS category_id,
          code, label, data_type, unit, enum_options, is_filterable, sort_order, created_at, updated_at
        FROM spec_definitions
        WHERE id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED)
        LIMIT 1
      `;
      return mapRawSpecRow(updatedRows[0]);
    });
  }

  /** Deletes a spec definition if no product_specs rows reference it. */
  async deleteSpec(id: bigint): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const idStr = id.toString();
      const existing = await tx.$queryRaw<Array<{ found: number }>>`
        SELECT 1 AS found
        FROM spec_definitions
        WHERE id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED)
        FOR UPDATE
      `;
      if (existing.length === 0) {
        throw new NotFoundException({ code: 'SPEC_DEFINITION_NOT_FOUND', message: 'Specification definition not found' });
      }

      const [refCount] = await tx.$queryRaw<RawCountRow[]>`
        SELECT COUNT(*) AS total
        FROM product_specs
        WHERE spec_definition_id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED)
      `;
      if (Number(refCount?.total ?? 0) > 0) {
        throw new ConflictException({
          code: 'SPEC_DEFINITION_IN_USE',
          message: 'Cannot delete specification definition while referenced by product specifications',
        });
      }

      await tx.$executeRaw`
        DELETE FROM spec_definitions
        WHERE id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED)
      `;
    });
  }
}
