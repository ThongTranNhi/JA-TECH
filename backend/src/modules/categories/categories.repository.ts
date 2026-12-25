import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { isDuplicateKeyError } from '../../common/utils/prisma-error.util';
import { PrismaService } from '../../prisma/prisma.service';

/** Safe database projection shape for Category records. */
export interface CategoryEntity {
  id: bigint;
  parentId: bigint | null;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface RawCategoryRow {
  id: string;
  parent_id: string | null;
  slug: string;
  name: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: number | boolean;
  created_at: Date;
  updated_at: Date;
}

interface RawCountRow {
  total: bigint | number | string;
}

interface RawParentLinkRow {
  id: string;
  parent_id: string | null;
}

/** Maps a raw MySQL category row (with CAST(... AS CHAR) IDs) to CategoryEntity. */
function mapRawCategoryRow(row: RawCategoryRow): CategoryEntity {
  return {
    id: BigInt(row.id),
    parentId: row.parent_id !== null ? BigInt(row.parent_id) : null,
    slug: row.slug,
    name: row.name,
    description: row.description,
    imageUrl: row.image_url,
    sortOrder: Number(row.sort_order),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Walks parent links in memory to detect self-reference or ancestor cycles. */
export function hasCategoryCycle(
  parentMap: ReadonlyMap<string, string | null>,
  targetId: string,
  proposedParentId: string,
): boolean {
  let current: string | null = proposedParentId;
  const visited = new Set<string>();
  while (current !== null) {
    if (current === targetId) {
      return true;
    }
    if (visited.has(current)) {
      return true;
    }
    visited.add(current);
    current = parentMap.get(current) ?? null;
  }
  return false;
}

/**
 * Data access layer for categories using CAST(... AS CHAR) / CAST(CAST(? AS CHAR) AS UNSIGNED)
 * for full BIGINT UNSIGNED fidelity and recursive CTEs for ancestor visibility checks.
 */
@Injectable()
export class CategoriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Lists paginated categories where the category AND all ancestors are active and non-deleted. */
  async findVisiblePaginated(skip: number, take: number): Promise<{ items: CategoryEntity[]; total: number }> {
    const [rows, countRows] = await this.prisma.$transaction([
      this.prisma.$queryRaw<RawCategoryRow[]>`
        WITH RECURSIVE visible_categories AS (
          SELECT
            id, parent_id, slug, name, description, image_url, sort_order, is_active, created_at, updated_at
          FROM categories
          WHERE parent_id IS NULL AND is_active = 1 AND deleted_at IS NULL
          UNION ALL
          SELECT
            c.id, c.parent_id, c.slug, c.name, c.description, c.image_url, c.sort_order, c.is_active, c.created_at, c.updated_at
          FROM categories c
          INNER JOIN visible_categories vc ON c.parent_id = vc.id
          WHERE c.is_active = 1 AND c.deleted_at IS NULL
        )
        SELECT
          CAST(id AS CHAR) AS id,
          CAST(parent_id AS CHAR) AS parent_id,
          slug, name, description, image_url, sort_order, is_active, created_at, updated_at
        FROM visible_categories
        ORDER BY sort_order ASC, id ASC
        LIMIT ${take} OFFSET ${skip}
      `,
      this.prisma.$queryRaw<RawCountRow[]>`
        WITH RECURSIVE visible_categories AS (
          SELECT id
          FROM categories
          WHERE parent_id IS NULL AND is_active = 1 AND deleted_at IS NULL
          UNION ALL
          SELECT c.id
          FROM categories c
          INNER JOIN visible_categories vc ON c.parent_id = vc.id
          WHERE c.is_active = 1 AND c.deleted_at IS NULL
        )
        SELECT COUNT(*) AS total FROM visible_categories
      `,
    ]);

    return { items: rows.map(mapRawCategoryRow), total: Number(countRows[0]?.total ?? 0) };
  }

  /** Finds a single visible category by slug (all ancestors must also be active and non-deleted). */
  async findVisibleBySlug(slug: string): Promise<CategoryEntity | null> {
    const rows = await this.prisma.$queryRaw<RawCategoryRow[]>`
      WITH RECURSIVE visible_categories AS (
        SELECT
          id, parent_id, slug, name, description, image_url, sort_order, is_active, created_at, updated_at
        FROM categories
        WHERE parent_id IS NULL AND is_active = 1 AND deleted_at IS NULL
        UNION ALL
        SELECT
          c.id, c.parent_id, c.slug, c.name, c.description, c.image_url, c.sort_order, c.is_active, c.created_at, c.updated_at
        FROM categories c
        INNER JOIN visible_categories vc ON c.parent_id = vc.id
        WHERE c.is_active = 1 AND c.deleted_at IS NULL
      )
      SELECT
        CAST(id AS CHAR) AS id,
        CAST(parent_id AS CHAR) AS parent_id,
        slug, name, description, image_url, sort_order, is_active, created_at, updated_at
      FROM visible_categories
      WHERE slug = ${slug}
      LIMIT 1
    `;
    return rows[0] ? mapRawCategoryRow(rows[0]) : null;
  }

  /** Finds a non-deleted category by BIGINT UNSIGNED ID. */
  async findActiveById(id: bigint): Promise<CategoryEntity | null> {
    const rows = await this.prisma.$queryRaw<RawCategoryRow[]>`
      SELECT
        CAST(id AS CHAR) AS id,
        CAST(parent_id AS CHAR) AS parent_id,
        slug, name, description, image_url, sort_order, is_active, created_at, updated_at
      FROM categories
      WHERE id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
      LIMIT 1
    `;
    return rows[0] ? mapRawCategoryRow(rows[0]) : null;
  }

  /** Creates a category after validating parent existence and slug uniqueness. */
  async createCategory(input: {
    parentId: bigint | null;
    slug: string;
    name: string;
    description: string | null;
    imageUrl: string | null;
    sortOrder: number;
    isActive: boolean;
  }): Promise<CategoryEntity> {
    return this.prisma.$transaction(async (tx) => {
      const dupRows = await tx.$queryRaw<Array<{ found: number }>>`
        SELECT 1 AS found FROM categories WHERE slug = ${input.slug} LIMIT 1
      `;
      if (dupRows.length > 0) {
        throw new ConflictException({ code: 'CATEGORY_SLUG_EXISTS', message: 'Category slug already exists' });
      }

      if (input.parentId !== null) {
        const parentRows = await tx.$queryRaw<Array<{ found: number }>>`
          SELECT 1 AS found
          FROM categories
          WHERE id = CAST(CAST(${input.parentId.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
          FOR UPDATE
        `;
        if (parentRows.length === 0) {
          throw new NotFoundException({ code: 'PARENT_CATEGORY_NOT_FOUND', message: 'Parent category not found' });
        }
      }

      const parentExpr = input.parentId !== null ? input.parentId.toString() : null;
      try {
        if (parentExpr !== null) {
          await tx.$executeRaw`
            INSERT INTO categories (parent_id, slug, name, description, image_url, sort_order, is_active, created_at, updated_at)
            VALUES (
              CAST(CAST(${parentExpr} AS CHAR) AS UNSIGNED),
              ${input.slug}, ${input.name}, ${input.description}, ${input.imageUrl},
              ${input.sortOrder}, ${input.isActive ? 1 : 0}, NOW(3), NOW(3)
            )
          `;
        } else {
          await tx.$executeRaw`
            INSERT INTO categories (parent_id, slug, name, description, image_url, sort_order, is_active, created_at, updated_at)
            VALUES (
              NULL,
              ${input.slug}, ${input.name}, ${input.description}, ${input.imageUrl},
              ${input.sortOrder}, ${input.isActive ? 1 : 0}, NOW(3), NOW(3)
            )
          `;
        }
      } catch (error: unknown) {
        if (isDuplicateKeyError(error)) {
          throw new ConflictException({ code: 'CATEGORY_SLUG_EXISTS', message: 'Category slug already exists' });
        }
        throw error;
      }

      const created = await tx.$queryRaw<RawCategoryRow[]>`
        SELECT
          CAST(id AS CHAR) AS id,
          CAST(parent_id AS CHAR) AS parent_id,
          slug, name, description, image_url, sort_order, is_active, created_at, updated_at
        FROM categories
        WHERE slug = ${input.slug}
        LIMIT 1
      `;
      return mapRawCategoryRow(created[0]);
    });
  }

  /**
   * Updates a non-deleted category inside a transaction locking non-deleted category rows
   * with FOR UPDATE so concurrent parent changes cannot introduce cycles.
   */
  async updateCategory(
    id: bigint,
    patch: {
      parentId?: bigint | null;
      slug?: string;
      name?: string;
      description?: string | null;
      imageUrl?: string | null;
      sortOrder?: number;
      isActive?: boolean;
    },
  ): Promise<CategoryEntity> {
    return this.prisma.$transaction(async (tx) => {
      // Lock all non-deleted category rows to serialize concurrent parent reparenting.
      const treeRows = await tx.$queryRaw<RawParentLinkRow[]>`
        SELECT CAST(id AS CHAR) AS id, CAST(parent_id AS CHAR) AS parent_id
        FROM categories
        WHERE deleted_at IS NULL
        FOR UPDATE
      `;

      const existingRows = await tx.$queryRaw<RawCategoryRow[]>`
        SELECT
          CAST(id AS CHAR) AS id,
          CAST(parent_id AS CHAR) AS parent_id,
          slug, name, description, image_url, sort_order, is_active, created_at, updated_at
        FROM categories
        WHERE id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
        LIMIT 1
      `;
      if (!existingRows[0]) {
        throw new NotFoundException({ code: 'CATEGORY_NOT_FOUND', message: 'Category not found' });
      }
      const existing = mapRawCategoryRow(existingRows[0]);

      if (patch.slug !== undefined && patch.slug !== existing.slug) {
        const dup = await tx.$queryRaw<Array<{ found: number }>>`
          SELECT 1 AS found FROM categories WHERE slug = ${patch.slug} LIMIT 1
        `;
        if (dup.length > 0) {
          throw new ConflictException({ code: 'CATEGORY_SLUG_EXISTS', message: 'Category slug already exists' });
        }
      }

      const nextParentId = patch.parentId !== undefined ? patch.parentId : existing.parentId;
      if (patch.parentId !== undefined && patch.parentId !== null) {
        const parentKey = patch.parentId.toString();
        const parentMap = new Map<string, string | null>(treeRows.map((row) => [row.id, row.parent_id]));
        if (!parentMap.has(parentKey)) {
          throw new NotFoundException({ code: 'PARENT_CATEGORY_NOT_FOUND', message: 'Parent category not found' });
        }
        if (hasCategoryCycle(parentMap, id.toString(), parentKey)) {
          throw new UnprocessableEntityException({
            code: 'CATEGORY_CYCLE_DETECTED',
            message: 'Updating parentId would create a category cycle',
          });
        }
      }

      const nextSlug = patch.slug ?? existing.slug;
      const nextName = patch.name ?? existing.name;
      const nextDesc = patch.description !== undefined ? patch.description : existing.description;
      const nextImg = patch.imageUrl !== undefined ? patch.imageUrl : existing.imageUrl;
      const nextSort = patch.sortOrder ?? existing.sortOrder;
      const nextActive = patch.isActive ?? existing.isActive;

      try {
        if (nextParentId !== null) {
          await tx.$executeRaw`
            UPDATE categories
            SET
              parent_id = CAST(CAST(${nextParentId.toString()} AS CHAR) AS UNSIGNED),
              slug = ${nextSlug},
              name = ${nextName},
              description = ${nextDesc},
              image_url = ${nextImg},
              sort_order = ${nextSort},
              is_active = ${nextActive ? 1 : 0},
              updated_at = NOW(3)
            WHERE id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
          `;
        } else {
          await tx.$executeRaw`
            UPDATE categories
            SET
              parent_id = NULL,
              slug = ${nextSlug},
              name = ${nextName},
              description = ${nextDesc},
              image_url = ${nextImg},
              sort_order = ${nextSort},
              is_active = ${nextActive ? 1 : 0},
              updated_at = NOW(3)
            WHERE id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
          `;
        }
      } catch (error: unknown) {
        if (isDuplicateKeyError(error)) {
          throw new ConflictException({ code: 'CATEGORY_SLUG_EXISTS', message: 'Category slug already exists' });
        }
        throw error;
      }

      const updatedRows = await tx.$queryRaw<RawCategoryRow[]>`
        SELECT
          CAST(id AS CHAR) AS id,
          CAST(parent_id AS CHAR) AS parent_id,
          slug, name, description, image_url, sort_order, is_active, created_at, updated_at
        FROM categories
        WHERE id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
        LIMIT 1
      `;
      return mapRawCategoryRow(updatedRows[0]);
    });
  }

  /** Soft-deletes a category after confirming no active child categories, products, or spec definitions depend on it. */
  async softDelete(id: bigint): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.$queryRaw<Array<{ found: number }>>`
        SELECT 1 AS found
        FROM categories
        WHERE id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
        FOR UPDATE
      `;
      if (existing.length === 0) {
        throw new NotFoundException({ code: 'CATEGORY_NOT_FOUND', message: 'Category not found' });
      }

      const [childCount] = await tx.$queryRaw<RawCountRow[]>`
        SELECT COUNT(*) AS total
        FROM categories
        WHERE parent_id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
      `;
      const [productCount] = await tx.$queryRaw<RawCountRow[]>`
        SELECT COUNT(*) AS total
        FROM products
        WHERE category_id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
      `;
      const [specCount] = await tx.$queryRaw<RawCountRow[]>`
        SELECT COUNT(*) AS total
        FROM spec_definitions
        WHERE category_id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED)
      `;

      if (
        Number(childCount?.total ?? 0) > 0 ||
        Number(productCount?.total ?? 0) > 0 ||
        Number(specCount?.total ?? 0) > 0
      ) {
        throw new ConflictException({
          code: 'CATEGORY_HAS_DEPENDENCIES',
          message: 'Category cannot be deleted while it has dependent records',
        });
      }

      await tx.$executeRaw`
        UPDATE categories
        SET deleted_at = NOW(3), updated_at = NOW(3)
        WHERE id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
      `;
    });
  }
}
