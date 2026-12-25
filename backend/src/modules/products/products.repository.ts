import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, ProductStatus, SpecDataType } from '@prisma/client';
import { isDuplicateKeyError } from '../../common/utils/prisma-error.util';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { MEDIA_STORAGE_DRIVER, MediaStorageDriver } from '../storage/media-storage.interface';
import {
  SpecDefMeta,
  assertStorageKeyExists,
  parseSpecFilterValue,
  validateTypedSpecValue,
} from './product-validation.util';

interface RawProductRow {
  id: string;
  sku: string;
  slug: string;
  category_id: string;
  brand_id: string;
  name: string;
  short_specs: string | null;
  description: string | null;
  price: string;
  original_price: string | null;
  status: ProductStatus;
  is_featured: number | boolean;
  stock_quantity: number | bigint | string;
  reserved_quantity: number | bigint | string;
  created_at: Date;
  updated_at: Date;
}

interface RawProductImageRow {
  id: string;
  product_id: string;
  storage_key: string;
  url_thumb: string;
  url_medium: string;
  url_large: string;
  alt_text: string | null;
  is_primary: number | boolean;
  sort_order: number;
}

interface RawProductSpecRow {
  product_id: string;
  spec_definition_id: string;
  code: string;
  label: string;
  data_type: SpecDataType;
  unit: string | null;
  value_text: string | null;
  value_number: string | null;
  value_boolean: number | boolean | null;
}

interface RawSpecDefRow {
  id: string;
  code: string;
  data_type: SpecDataType;
  enum_options: unknown;
  is_filterable: number | boolean;
}

interface RawCountRow {
  total: bigint | number | string;
}

/** Hydrated product entity ready for DTO mapping. */
export interface HydratedProduct {
  id: string;
  sku: string;
  slug: string;
  categoryId: string;
  brandId: string;
  name: string;
  shortSpecs: string | null;
  description: string | null;
  price: string;
  originalPrice: string | null;
  status: ProductStatus;
  isFeatured: boolean;
  stockQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  inStock: boolean;
  images: Array<{
    id: string;
    storageKey: string;
    urlThumb: string;
    urlMedium: string;
    urlLarge: string;
    altText: string | null;
    isPrimary: boolean;
    sortOrder: number;
  }>;
  specs: Array<{
    specDefinitionId: string;
    code: string;
    label: string;
    dataType: SpecDataType;
    unit: string | null;
    value: string | number | boolean | null;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductFilterInput {
  q?: string;
  categoryId?: bigint;
  categorySlug?: string;
  brandId?: bigint;
  brandSlug?: string;
  minPrice?: string;
  maxPrice?: string;
  inStock?: boolean;
  sortBy: 'price' | 'createdAt' | 'name';
  sortOrder: 'asc' | 'desc';
  specFilters: Record<string, string>;
  skip: number;
  take: number;
}

export interface AdminProductFilterInput {
  q?: string;
  categoryId?: bigint;
  brandId?: bigint;
  status?: ProductStatus;
  skip: number;
  take: number;
}

export interface ProductImageWriteInput {
  storageKey: string;
  altText: string | null;
  isPrimary: boolean;
  sortOrder: number;
}

export interface ProductSpecWriteInput {
  specDefinitionId: bigint;
  value: string | number | boolean;
}

/** Parses JSON enum_options column returned by MySQL. */
function parseEnumOptions(raw: unknown): string[] | null {
  if (raw === null || raw === undefined) {
    return null;
  }
  if (Array.isArray(raw)) {
    return raw.map((entry) => String(entry));
  }
  if (typeof raw === 'string') {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((entry) => String(entry)) : null;
  }
  return null;
}

/** Parses a dynamic spec filter key into its base code and operator (`eq`/`gte`/`lte`). */
function parseSpecFilterKey(rawKey: string): { code: string; operator: 'eq' | 'gte' | 'lte' } {
  if (rawKey.endsWith('_gte')) {
    return { code: rawKey.slice(0, -4), operator: 'gte' };
  }
  if (rawKey.endsWith('_lte')) {
    return { code: rawKey.slice(0, -4), operator: 'lte' };
  }
  return { code: rawKey, operator: 'eq' };
}

/** CTE returning all visible category IDs (active, non-deleted, and all ancestors visible). */
const VISIBLE_CATEGORIES_CTE = Prisma.sql`
  WITH RECURSIVE visible_categories AS (
    SELECT id FROM categories WHERE parent_id IS NULL AND is_active = 1 AND deleted_at IS NULL
    UNION ALL
    SELECT c.id FROM categories c
    INNER JOIN visible_categories vc ON c.parent_id = vc.id
    WHERE c.is_active = 1 AND c.deleted_at IS NULL
  )
`;

function toProductAuditSnapshot(p: RawProductRow): Record<string, unknown> {
  return {
    id: p.id,
    sku: p.sku,
    slug: p.slug,
    categoryId: p.category_id,
    brandId: p.brand_id,
    name: p.name,
    price: p.price,
    originalPrice: p.original_price,
    status: p.status,
    isFeatured: Number(p.is_featured) === 1 || p.is_featured === true,
  };
}

/**
 * Data access layer for products using CAST(... AS CHAR) / CAST(CAST(? AS CHAR) AS UNSIGNED)
 * for full BIGINT UNSIGNED fidelity, shared WHERE predicates between list and count,
 * and transactional writes with image/spec validation and duplicate-key 409 mapping.
 */
@Injectable()
export class ProductsRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    @Inject(MEDIA_STORAGE_DRIVER) private readonly storage: MediaStorageDriver,
  ) {}

  /** Queries public catalog products with exact visibility, typed spec filters, and stable sort. */
  async findPublicPaginated(filter: ProductFilterInput): Promise<{ items: HydratedProduct[]; total: number }> {
    const conditions: Prisma.Sql[] = [
      Prisma.sql`p.status = 'ACTIVE'`,
      Prisma.sql`p.deleted_at IS NULL`,
      Prisma.sql`b.is_active = 1`,
      Prisma.sql`b.deleted_at IS NULL`,
      Prisma.sql`p.category_id IN (SELECT id FROM visible_categories)`,
    ];

    let resolvedCategoryId: bigint | undefined = filter.categoryId;

    if (filter.categorySlug) {
      const catRows = await this.prisma.$queryRaw<Array<{ id: string }>>`
        ${VISIBLE_CATEGORIES_CTE}
        SELECT CAST(c.id AS CHAR) AS id
        FROM categories c
        INNER JOIN visible_categories vc ON vc.id = c.id
        WHERE c.slug = ${filter.categorySlug}
        LIMIT 1
      `;
      if (!catRows[0]) {
        return { items: [], total: 0 };
      }
      if (resolvedCategoryId !== undefined && resolvedCategoryId !== BigInt(catRows[0].id)) {
        return { items: [], total: 0 };
      }
      resolvedCategoryId = BigInt(catRows[0].id);
    }

    if (resolvedCategoryId !== undefined) {
      conditions.push(Prisma.sql`p.category_id = CAST(CAST(${resolvedCategoryId.toString()} AS CHAR) AS UNSIGNED)`);
    }

    if (filter.brandId !== undefined) {
      conditions.push(Prisma.sql`p.brand_id = CAST(CAST(${filter.brandId.toString()} AS CHAR) AS UNSIGNED)`);
    }

    if (filter.brandSlug) {
      conditions.push(Prisma.sql`b.slug = ${filter.brandSlug}`);
    }

    if (filter.q) {
      const pattern = `%${filter.q}%`;
      conditions.push(Prisma.sql`(p.name LIKE ${pattern} OR p.sku LIKE ${pattern})`);
    }

    if (filter.minPrice !== undefined) {
      conditions.push(Prisma.sql`p.price >= CAST(${filter.minPrice} AS DECIMAL(15, 0))`);
    }

    if (filter.maxPrice !== undefined) {
      conditions.push(Prisma.sql`p.price <= CAST(${filter.maxPrice} AS DECIMAL(15, 0))`);
    }

    if (filter.inStock === true) {
      conditions.push(Prisma.sql`(COALESCE(inv.stock_quantity, 0) - COALESCE(inv.reserved_quantity, 0)) > 0`);
    } else if (filter.inStock === false) {
      conditions.push(Prisma.sql`(COALESCE(inv.stock_quantity, 0) - COALESCE(inv.reserved_quantity, 0)) <= 0`);
    }

    const specEntries = Object.entries(filter.specFilters);
    if (specEntries.length > 0) {
      if (resolvedCategoryId === undefined) {
        throw new BadRequestException({
          code: 'CATEGORY_REQUIRED_FOR_SPEC_FILTER',
          message: 'Filtering by spec[code] requires selecting a category via categoryId or categorySlug',
        });
      }
      const defs = await this.prisma.$queryRaw<RawSpecDefRow[]>`
        SELECT CAST(id AS CHAR) AS id, code, data_type, enum_options, is_filterable
        FROM spec_definitions
        WHERE category_id = CAST(CAST(${resolvedCategoryId.toString()} AS CHAR) AS UNSIGNED)
      `;
      const defMap = new Map<string, SpecDefMeta & { isFilterable: boolean }>(
        defs.map((d) => [
          d.code,
          {
            id: d.id,
            code: d.code,
            dataType: d.data_type,
            enumOptions: parseEnumOptions(d.enum_options),
            isFilterable: Boolean(d.is_filterable),
          },
        ]),
      );

      for (const [rawKey, rawVal] of specEntries) {
        const { code, operator } = parseSpecFilterKey(rawKey);
        const def = defMap.get(code);
        if (!def || !def.isFilterable) {
          throw new BadRequestException({
            code: 'INVALID_SPEC_FILTER',
            message: `Unknown or non-filterable spec "${code}" for the selected category`,
          });
        }
        const parsed = parseSpecFilterValue(def, operator, rawVal);
        const defIdStr = def.id;

        if (parsed.column === 'value_number') {
          if (operator === 'gte') {
            conditions.push(Prisma.sql`EXISTS (
              SELECT 1 FROM product_specs ps
              WHERE ps.product_id = p.id
                AND ps.spec_definition_id = CAST(CAST(${defIdStr} AS CHAR) AS UNSIGNED)
                AND ps.value_number >= CAST(${String(parsed.value)} AS DECIMAL(15, 4))
            )`);
          } else if (operator === 'lte') {
            conditions.push(Prisma.sql`EXISTS (
              SELECT 1 FROM product_specs ps
              WHERE ps.product_id = p.id
                AND ps.spec_definition_id = CAST(CAST(${defIdStr} AS CHAR) AS UNSIGNED)
                AND ps.value_number <= CAST(${String(parsed.value)} AS DECIMAL(15, 4))
            )`);
          } else {
            conditions.push(Prisma.sql`EXISTS (
              SELECT 1 FROM product_specs ps
              WHERE ps.product_id = p.id
                AND ps.spec_definition_id = CAST(CAST(${defIdStr} AS CHAR) AS UNSIGNED)
                AND ps.value_number = CAST(${String(parsed.value)} AS DECIMAL(15, 4))
            )`);
          }
        } else if (parsed.column === 'value_boolean') {
          conditions.push(Prisma.sql`EXISTS (
            SELECT 1 FROM product_specs ps
            WHERE ps.product_id = p.id
              AND ps.spec_definition_id = CAST(CAST(${defIdStr} AS CHAR) AS UNSIGNED)
              AND ps.value_boolean = ${parsed.value}
          )`);
        } else {
          conditions.push(Prisma.sql`EXISTS (
            SELECT 1 FROM product_specs ps
            WHERE ps.product_id = p.id
              AND ps.spec_definition_id = CAST(CAST(${defIdStr} AS CHAR) AS UNSIGNED)
              AND ps.value_text = ${String(parsed.value)}
          )`);
        }
      }
    }

    const whereClause = Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`;
    const orderExpr = this.buildOrderBy(filter.sortBy, filter.sortOrder);

    const [rows, countRows] = await this.prisma.$transaction([
      this.prisma.$queryRaw<RawProductRow[]>`
        ${VISIBLE_CATEGORIES_CTE}
        SELECT
          CAST(p.id AS CHAR) AS id,
          p.sku, p.slug,
          CAST(p.category_id AS CHAR) AS category_id,
          CAST(p.brand_id AS CHAR) AS brand_id,
          p.name, p.short_specs, p.description,
          CAST(p.price AS CHAR) AS price,
          CAST(p.original_price AS CHAR) AS original_price,
          p.status, p.is_featured,
          COALESCE(inv.stock_quantity, 0) AS stock_quantity,
          COALESCE(inv.reserved_quantity, 0) AS reserved_quantity,
          p.created_at, p.updated_at
        FROM products p
        INNER JOIN brands b ON b.id = p.brand_id
        LEFT JOIN inventory inv ON inv.product_id = p.id
        ${whereClause}
        ORDER BY ${orderExpr}
        LIMIT ${filter.take} OFFSET ${filter.skip}
      `,
      this.prisma.$queryRaw<RawCountRow[]>`
        ${VISIBLE_CATEGORIES_CTE}
        SELECT COUNT(*) AS total
        FROM products p
        INNER JOIN brands b ON b.id = p.brand_id
        LEFT JOIN inventory inv ON inv.product_id = p.id
        ${whereClause}
      `,
    ]);

    const items = await this.hydrateProducts(this.prisma, rows);
    return { items, total: Number(countRows[0]?.total ?? 0) };
  }

  /** Finds a single visible public product by slug. */
  async findPublicBySlug(slug: string): Promise<HydratedProduct | null> {
    const rows = await this.prisma.$queryRaw<RawProductRow[]>`
      ${VISIBLE_CATEGORIES_CTE}
      SELECT
        CAST(p.id AS CHAR) AS id,
        p.sku, p.slug,
        CAST(p.category_id AS CHAR) AS category_id,
        CAST(p.brand_id AS CHAR) AS brand_id,
        p.name, p.short_specs, p.description,
        CAST(p.price AS CHAR) AS price,
        CAST(p.original_price AS CHAR) AS original_price,
        p.status, p.is_featured,
        COALESCE(inv.stock_quantity, 0) AS stock_quantity,
        COALESCE(inv.reserved_quantity, 0) AS reserved_quantity,
        p.created_at, p.updated_at
      FROM products p
      INNER JOIN brands b ON b.id = p.brand_id
      LEFT JOIN inventory inv ON inv.product_id = p.id
      WHERE p.slug = ${slug}
        AND p.status = 'ACTIVE'
        AND p.deleted_at IS NULL
        AND b.is_active = 1
        AND b.deleted_at IS NULL
        AND p.category_id IN (SELECT id FROM visible_categories)
      LIMIT 1
    `;
    if (!rows[0]) {
      return null;
    }
    const hydrated = await this.hydrateProducts(this.prisma, rows);
    return hydrated[0] ?? null;
  }

  /** Lists paginated non-deleted products for STAFF/ADMIN. */
  async findAdminPaginated(filter: AdminProductFilterInput): Promise<{ items: HydratedProduct[]; total: number }> {
    const conditions: Prisma.Sql[] = [Prisma.sql`p.deleted_at IS NULL`];
    if (filter.categoryId !== undefined) {
      conditions.push(Prisma.sql`p.category_id = CAST(CAST(${filter.categoryId.toString()} AS CHAR) AS UNSIGNED)`);
    }
    if (filter.brandId !== undefined) {
      conditions.push(Prisma.sql`p.brand_id = CAST(CAST(${filter.brandId.toString()} AS CHAR) AS UNSIGNED)`);
    }
    if (filter.status) {
      conditions.push(Prisma.sql`p.status = ${filter.status}`);
    }
    if (filter.q) {
      const pattern = `%${filter.q}%`;
      conditions.push(Prisma.sql`(p.name LIKE ${pattern} OR p.sku LIKE ${pattern})`);
    }
    const whereClause = Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`;

    const [rows, countRows] = await this.prisma.$transaction([
      this.prisma.$queryRaw<RawProductRow[]>`
        SELECT
          CAST(p.id AS CHAR) AS id,
          p.sku, p.slug,
          CAST(p.category_id AS CHAR) AS category_id,
          CAST(p.brand_id AS CHAR) AS brand_id,
          p.name, p.short_specs, p.description,
          CAST(p.price AS CHAR) AS price,
          CAST(p.original_price AS CHAR) AS original_price,
          p.status, p.is_featured,
          COALESCE(inv.stock_quantity, 0) AS stock_quantity,
          COALESCE(inv.reserved_quantity, 0) AS reserved_quantity,
          p.created_at, p.updated_at
        FROM products p
        LEFT JOIN inventory inv ON inv.product_id = p.id
        ${whereClause}
        ORDER BY p.created_at DESC, p.id ASC
        LIMIT ${filter.take} OFFSET ${filter.skip}
      `,
      this.prisma.$queryRaw<RawCountRow[]>`
        SELECT COUNT(*) AS total FROM products p ${whereClause}
      `,
    ]);

    const items = await this.hydrateProducts(this.prisma, rows);
    return { items, total: Number(countRows[0]?.total ?? 0) };
  }

  /** Finds any non-deleted product by ID for STAFF/ADMIN. */
  async findAdminById(id: bigint): Promise<HydratedProduct | null> {
    const rows = await this.prisma.$queryRaw<RawProductRow[]>`
      SELECT
        CAST(p.id AS CHAR) AS id,
        p.sku, p.slug,
        CAST(p.category_id AS CHAR) AS category_id,
        CAST(p.brand_id AS CHAR) AS brand_id,
        p.name, p.short_specs, p.description,
        CAST(p.price AS CHAR) AS price,
        CAST(p.original_price AS CHAR) AS original_price,
        p.status, p.is_featured,
        COALESCE(inv.stock_quantity, 0) AS stock_quantity,
        COALESCE(inv.reserved_quantity, 0) AS reserved_quantity,
        p.created_at, p.updated_at
      FROM products p
      LEFT JOIN inventory inv ON inv.product_id = p.id
      WHERE p.id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND p.deleted_at IS NULL
      LIMIT 1
    `;
    if (!rows[0]) {
      return null;
    }
    const hydrated = await this.hydrateProducts(this.prisma, rows);
    return hydrated[0] ?? null;
  }

  /** Creates product, images, specs, and initial inventory row inside ONE atomic transaction. */
  async createProduct(input: {
    sku: string;
    slug: string;
    categoryId: bigint;
    brandId: bigint;
    name: string;
    shortSpecs: string | null;
    description: string | null;
    price: string;
    originalPrice: string | null;
    status: ProductStatus;
    isFeatured: boolean;
    initialStock: number;
    images: ProductImageWriteInput[];
    specs: ProductSpecWriteInput[];
    uploadDir: string;
    mediaBaseUrl: string;
    actorId?: bigint | null;
  }): Promise<HydratedProduct> {
    return this.prisma.$transaction(async (tx) => {
      await this.assertCategoryAndBrandActive(tx, input.categoryId, input.brandId);

      // Verify uploaded image bundles in the active storage driver before writing any rows
      for (const img of input.images) {
        await assertStorageKeyExists(this.storage, img.storageKey);
      }

      // Validate typed specs belong to the target category
      const normalizedSpecs = await this.validateAndNormalizeSpecs(tx, input.categoryId, input.specs);

      try {
        await tx.$executeRaw`
          INSERT INTO products (
            sku, slug, category_id, brand_id, name, short_specs, description,
            price, original_price, status, is_featured, created_at, updated_at
          )
          VALUES (
            ${input.sku}, ${input.slug},
            CAST(CAST(${input.categoryId.toString()} AS CHAR) AS UNSIGNED),
            CAST(CAST(${input.brandId.toString()} AS CHAR) AS UNSIGNED),
            ${input.name}, ${input.shortSpecs}, ${input.description},
            CAST(${input.price} AS DECIMAL(15, 0)),
            ${input.originalPrice !== null ? Prisma.sql`CAST(${input.originalPrice} AS DECIMAL(15, 0))` : Prisma.sql`NULL`},
            ${input.status}, ${input.isFeatured ? 1 : 0}, NOW(3), NOW(3)
          )
        `;
      } catch (error: unknown) {
        if (isDuplicateKeyError(error)) {
          throw new ConflictException({
            code: 'PRODUCT_SKU_OR_SLUG_EXISTS',
            message: 'Product SKU or slug already exists',
          });
        }
        throw error;
      }

      const [createdRow] = await tx.$queryRaw<RawProductRow[]>`
        SELECT
          CAST(p.id AS CHAR) AS id,
          p.sku, p.slug,
          CAST(p.category_id AS CHAR) AS category_id,
          CAST(p.brand_id AS CHAR) AS brand_id,
          p.name, p.short_specs, p.description,
          CAST(p.price AS CHAR) AS price,
          CAST(p.original_price AS CHAR) AS original_price,
          p.status, p.is_featured,
          ${input.initialStock} AS stock_quantity,
          0 AS reserved_quantity,
          p.created_at, p.updated_at
        FROM products p
        WHERE p.sku = ${input.sku}
        LIMIT 1
      `;
      const productIdStr = createdRow.id;

      await tx.$executeRaw`
        INSERT INTO inventory (product_id, stock_quantity, reserved_quantity, low_stock_threshold, created_at, updated_at)
        VALUES (CAST(CAST(${productIdStr} AS CHAR) AS UNSIGNED), ${input.initialStock}, 0, 5, NOW(3), NOW(3))
      `;

      await this.replaceImages(tx, productIdStr, input.images, input.mediaBaseUrl);
      await this.replaceSpecs(tx, productIdStr, normalizedSpecs);

      if (input.actorId) {
        await this.auditLogsService.log(tx, {
          actorId: input.actorId,
          action: 'PRODUCT_CREATED',
          entityType: 'PRODUCT',
          entityId: productIdStr,
          beforeData: null,
          afterData: toProductAuditSnapshot(createdRow),
        });
      }

      const hydrated = await this.hydrateProducts(tx, [createdRow]);
      return hydrated[0];
    });
  }

  /** Updates product fields, images, and specs atomically inside ONE transaction. */
  async updateProduct(
    id: bigint,
    patch: {
      sku?: string;
      slug?: string;
      categoryId?: bigint;
      brandId?: bigint;
      name?: string;
      shortSpecs?: string | null;
      description?: string | null;
      price?: string;
      originalPrice?: string | null;
      status?: ProductStatus;
      isFeatured?: boolean;
      images?: ProductImageWriteInput[];
      specs?: ProductSpecWriteInput[];
      uploadDir: string;
      mediaBaseUrl: string;
      actorId?: bigint | null;
    },
  ): Promise<HydratedProduct> {
    return this.prisma.$transaction(async (tx) => {
      const idStr = id.toString();
      const existingRows = await tx.$queryRaw<RawProductRow[]>`
        SELECT
          CAST(p.id AS CHAR) AS id,
          p.sku, p.slug,
          CAST(p.category_id AS CHAR) AS category_id,
          CAST(p.brand_id AS CHAR) AS brand_id,
          p.name, p.short_specs, p.description,
          CAST(p.price AS CHAR) AS price,
          CAST(p.original_price AS CHAR) AS original_price,
          p.status, p.is_featured,
          COALESCE(inv.stock_quantity, 0) AS stock_quantity,
          COALESCE(inv.reserved_quantity, 0) AS reserved_quantity,
          p.created_at, p.updated_at
        FROM products p
        LEFT JOIN inventory inv ON inv.product_id = p.id
        WHERE p.id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED) AND p.deleted_at IS NULL
        FOR UPDATE
      `;
      if (!existingRows[0]) {
        throw new NotFoundException({ code: 'PRODUCT_NOT_FOUND', message: 'Product not found' });
      }
      const existing = existingRows[0];

      const nextCategoryId = patch.categoryId ?? BigInt(existing.category_id);
      const nextBrandId = patch.brandId ?? BigInt(existing.brand_id);

      await this.assertCategoryAndBrandActive(tx, nextCategoryId, nextBrandId);

      if (patch.images !== undefined) {
        for (const img of patch.images) {
          await assertStorageKeyExists(this.storage, img.storageKey);
        }
      }

      const normalizedSpecs =
        patch.specs !== undefined
          ? await this.validateAndNormalizeSpecs(tx, nextCategoryId, patch.specs)
          : undefined;

      // When changing category without replacing specs, ensure existing specs belong to the new category.
      if (patch.specs === undefined && nextCategoryId !== BigInt(existing.category_id)) {
        const [mismatch] = await tx.$queryRaw<RawCountRow[]>`
          SELECT COUNT(*) AS total
          FROM product_specs ps
          INNER JOIN spec_definitions sd ON sd.id = ps.spec_definition_id
          WHERE ps.product_id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED)
            AND sd.category_id != CAST(CAST(${nextCategoryId.toString()} AS CHAR) AS UNSIGNED)
        `;
        if (Number(mismatch?.total ?? 0) > 0) {
          throw new BadRequestException({
            code: 'INVALID_PRODUCT_SPEC',
            message: 'Existing specifications do not belong to the new category; provide updated specs',
          });
        }
      }

      const nextOriginalPrice =
        patch.originalPrice !== undefined ? patch.originalPrice : existing.original_price;

      try {
        await tx.$executeRaw`
          UPDATE products
          SET
            sku = ${patch.sku ?? existing.sku},
            slug = ${patch.slug ?? existing.slug},
            category_id = CAST(CAST(${nextCategoryId.toString()} AS CHAR) AS UNSIGNED),
            brand_id = CAST(CAST(${nextBrandId.toString()} AS CHAR) AS UNSIGNED),
            name = ${patch.name ?? existing.name},
            short_specs = ${patch.shortSpecs !== undefined ? patch.shortSpecs : existing.short_specs},
            description = ${patch.description !== undefined ? patch.description : existing.description},
            price = CAST(${patch.price ?? existing.price} AS DECIMAL(15, 0)),
            original_price = ${nextOriginalPrice !== null ? Prisma.sql`CAST(${nextOriginalPrice} AS DECIMAL(15, 0))` : Prisma.sql`NULL`},
            status = ${patch.status ?? existing.status},
            is_featured = ${(patch.isFeatured ?? Boolean(existing.is_featured)) ? 1 : 0},
            updated_at = NOW(3)
          WHERE id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
        `;
      } catch (error: unknown) {
        if (isDuplicateKeyError(error)) {
          throw new ConflictException({
            code: 'PRODUCT_SKU_OR_SLUG_EXISTS',
            message: 'Product SKU or slug already exists',
          });
        }
        throw error;
      }

      if (patch.images !== undefined) {
        await this.replaceImages(tx, idStr, patch.images, patch.mediaBaseUrl);
      }
      if (normalizedSpecs !== undefined) {
        await this.replaceSpecs(tx, idStr, normalizedSpecs);
      }

      const [updatedRow] = await tx.$queryRaw<RawProductRow[]>`
        SELECT
          CAST(p.id AS CHAR) AS id,
          p.sku, p.slug,
          CAST(p.category_id AS CHAR) AS category_id,
          CAST(p.brand_id AS CHAR) AS brand_id,
          p.name, p.short_specs, p.description,
          CAST(p.price AS CHAR) AS price,
          CAST(p.original_price AS CHAR) AS original_price,
          p.status, p.is_featured,
          COALESCE(inv.stock_quantity, 0) AS stock_quantity,
          COALESCE(inv.reserved_quantity, 0) AS reserved_quantity,
          p.created_at, p.updated_at
        FROM products p
        LEFT JOIN inventory inv ON inv.product_id = p.id
        WHERE p.id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED) AND p.deleted_at IS NULL
        LIMIT 1
      `;
      if (patch.actorId) {
        await this.auditLogsService.log(tx, {
          actorId: patch.actorId,
          action: 'PRODUCT_UPDATED',
          entityType: 'PRODUCT',
          entityId: idStr,
          beforeData: toProductAuditSnapshot(existing),
          afterData: toProductAuditSnapshot(updatedRow),
        });
      }

      const hydrated = await this.hydrateProducts(tx, [updatedRow]);
      return hydrated[0];
    });
  }

  /** Soft-deletes a non-deleted product and optionally writes a transactional audit log. */
  async softDelete(id: bigint, actorId: bigint | null = null): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const idStr = id.toString();
      const existingRows = await tx.$queryRaw<RawProductRow[]>`
        SELECT
          CAST(p.id AS CHAR) AS id,
          p.sku, p.slug,
          CAST(p.category_id AS CHAR) AS category_id,
          CAST(p.brand_id AS CHAR) AS brand_id,
          p.name, p.short_specs, p.description,
          CAST(p.price AS CHAR) AS price,
          CAST(p.original_price AS CHAR) AS original_price,
          p.status, p.is_featured,
          0 AS stock_quantity,
          0 AS reserved_quantity,
          p.created_at, p.updated_at
        FROM products p
        WHERE p.id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED) AND p.deleted_at IS NULL
        FOR UPDATE
      `;
      const existing = existingRows[0];
      if (!existing) {
        throw new NotFoundException({ code: 'PRODUCT_NOT_FOUND', message: 'Product not found' });
      }

      await tx.$executeRaw`
        UPDATE products
        SET deleted_at = NOW(3), updated_at = NOW(3)
        WHERE id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
      `;

      if (actorId) {
        await this.auditLogsService.log(tx, {
          actorId,
          action: 'PRODUCT_DELETED',
          entityType: 'PRODUCT',
          entityId: idStr,
          beforeData: toProductAuditSnapshot(existing),
          afterData: null,
        });
      }
    });
  }

  /** Locks and verifies both category and brand exist and are not soft-deleted. */
  private async assertCategoryAndBrandActive(
    tx: Prisma.TransactionClient,
    categoryId: bigint,
    brandId: bigint,
  ): Promise<void> {
    const catRows = await tx.$queryRaw<Array<{ found: number }>>`
      SELECT 1 AS found FROM categories
      WHERE id = CAST(CAST(${categoryId.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
      FOR UPDATE
    `;
    if (catRows.length === 0) {
      throw new NotFoundException({ code: 'CATEGORY_NOT_FOUND', message: 'Category not found' });
    }
    const brandRows = await tx.$queryRaw<Array<{ found: number }>>`
      SELECT 1 AS found FROM brands
      WHERE id = CAST(CAST(${brandId.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
      FOR UPDATE
    `;
    if (brandRows.length === 0) {
      throw new NotFoundException({ code: 'BRAND_NOT_FOUND', message: 'Brand not found' });
    }
  }

  /** Validates specs belong to the target category, have no duplicates, and match dataType. */
  private async validateAndNormalizeSpecs(
    tx: Prisma.TransactionClient,
    categoryId: bigint,
    specs: ProductSpecWriteInput[],
  ) {
    if (specs.length === 0) {
      return [];
    }
    const seen = new Set<string>();
    for (const s of specs) {
      const key = s.specDefinitionId.toString();
      if (seen.has(key)) {
        throw new BadRequestException({
          code: 'DUPLICATE_PRODUCT_SPEC',
          message: `Duplicate specDefinitionId "${key}" in request`,
        });
      }
      seen.add(key);
    }

    const defs = await tx.$queryRaw<RawSpecDefRow[]>`
      SELECT CAST(id AS CHAR) AS id, code, data_type, enum_options, is_filterable
      FROM spec_definitions
      WHERE category_id = CAST(CAST(${categoryId.toString()} AS CHAR) AS UNSIGNED)
    `;
    const defMap = new Map<string, SpecDefMeta>(
      defs.map((d) => [
        d.id,
        { id: d.id, code: d.code, dataType: d.data_type, enumOptions: parseEnumOptions(d.enum_options) },
      ]),
    );

    return specs.map((spec) => {
      const def = defMap.get(spec.specDefinitionId.toString());
      if (!def) {
        throw new BadRequestException({
          code: 'INVALID_PRODUCT_SPEC',
          message: `Specification definition "${spec.specDefinitionId.toString()}" does not belong to the selected category`,
        });
      }
      return validateTypedSpecValue(def, spec.value);
    });
  }

  /** Replaces product_images rows for a product. */
  private async replaceImages(
    tx: Prisma.TransactionClient,
    productIdStr: string,
    images: ProductImageWriteInput[],
    mediaBaseUrl: string,
  ): Promise<void> {
    await tx.$executeRaw`
      DELETE FROM product_images WHERE product_id = CAST(CAST(${productIdStr} AS CHAR) AS UNSIGNED)
    `;
    const base = mediaBaseUrl.replace(/\/+$/, '');
    for (const img of images) {
      await tx.$executeRaw`
        INSERT INTO product_images (
          product_id, storage_key, url_thumb, url_medium, url_large, alt_text, is_primary, sort_order, created_at, updated_at
        )
        VALUES (
          CAST(CAST(${productIdStr} AS CHAR) AS UNSIGNED),
          ${img.storageKey},
          ${`${base}/${img.storageKey}/thumb.webp`},
          ${`${base}/${img.storageKey}/medium.webp`},
          ${`${base}/${img.storageKey}/large.webp`},
          ${img.altText},
          ${img.isPrimary ? 1 : 0},
          ${img.sortOrder},
          NOW(3), NOW(3)
        )
      `;
    }
  }

  /** Replaces product_specs rows for a product. */
  private async replaceSpecs(
    tx: Prisma.TransactionClient,
    productIdStr: string,
    specs: ReturnType<typeof validateTypedSpecValue>[],
  ): Promise<void> {
    await tx.$executeRaw`
      DELETE FROM product_specs WHERE product_id = CAST(CAST(${productIdStr} AS CHAR) AS UNSIGNED)
    `;
    for (const s of specs) {
      const numSql = s.valueNumber !== null ? Prisma.sql`CAST(${s.valueNumber} AS DECIMAL(15, 4))` : Prisma.sql`NULL`;
      const boolVal = s.valueBoolean === null ? null : s.valueBoolean ? 1 : 0;
      await tx.$executeRaw`
        INSERT INTO product_specs (
          product_id, spec_definition_id, value_text, value_number, value_boolean, created_at, updated_at
        )
        VALUES (
          CAST(CAST(${productIdStr} AS CHAR) AS UNSIGNED),
          CAST(CAST(${s.specDefinitionId.toString()} AS CHAR) AS UNSIGNED),
          ${s.valueText}, ${numSql}, ${boolVal}, NOW(3), NOW(3)
        )
      `;
    }
  }

  /** Loads images and typed specs in batch for a list of product rows. */
  private async hydrateProducts(
    client: PrismaService | Prisma.TransactionClient,
    rows: RawProductRow[],
  ): Promise<HydratedProduct[]> {
    if (rows.length === 0) {
      return [];
    }
    const idSqlList = rows.map((r) => Prisma.sql`CAST(CAST(${r.id} AS CHAR) AS UNSIGNED)`);

    const [images, specs] = await Promise.all([
      client.$queryRaw<RawProductImageRow[]>`
        SELECT
          CAST(id AS CHAR) AS id,
          CAST(product_id AS CHAR) AS product_id,
          storage_key, url_thumb, url_medium, url_large, alt_text, is_primary, sort_order
        FROM product_images
        WHERE product_id IN (${Prisma.join(idSqlList)})
        ORDER BY is_primary DESC, sort_order ASC, id ASC
      `,
      client.$queryRaw<RawProductSpecRow[]>`
        SELECT
          CAST(ps.product_id AS CHAR) AS product_id,
          CAST(ps.spec_definition_id AS CHAR) AS spec_definition_id,
          sd.code, sd.label, sd.data_type, sd.unit,
          ps.value_text,
          CAST(ps.value_number AS CHAR) AS value_number,
          ps.value_boolean
        FROM product_specs ps
        INNER JOIN spec_definitions sd ON sd.id = ps.spec_definition_id
        WHERE ps.product_id IN (${Prisma.join(idSqlList)})
        ORDER BY sd.sort_order ASC, sd.id ASC
      `,
    ]);

    const imagesByProduct = new Map<string, HydratedProduct['images']>();
    for (const img of images) {
      const list = imagesByProduct.get(img.product_id) ?? [];
      list.push({
        id: img.id,
        storageKey: img.storage_key,
        urlThumb: img.url_thumb,
        urlMedium: img.url_medium,
        urlLarge: img.url_large,
        altText: img.alt_text,
        isPrimary: Boolean(img.is_primary),
        sortOrder: Number(img.sort_order),
      });
      imagesByProduct.set(img.product_id, list);
    }

    const specsByProduct = new Map<string, HydratedProduct['specs']>();
    for (const s of specs) {
      const list = specsByProduct.get(s.product_id) ?? [];
      let value: string | number | boolean | null = null;
      if (s.data_type === SpecDataType.NUMBER) {
        value = s.value_number !== null ? Number(s.value_number) : null;
      } else if (s.data_type === SpecDataType.BOOLEAN) {
        value = s.value_boolean !== null ? Boolean(s.value_boolean) : null;
      } else {
        value = s.value_text;
      }
      list.push({
        specDefinitionId: s.spec_definition_id,
        code: s.code,
        label: s.label,
        dataType: s.data_type,
        unit: s.unit,
        value,
      });
      specsByProduct.set(s.product_id, list);
    }

    return rows.map((row) => {
      const stockQuantity = Number(row.stock_quantity ?? 0);
      const reservedQuantity = Number(row.reserved_quantity ?? 0);
      const availableQuantity = Math.max(0, stockQuantity - reservedQuantity);
      return {
        id: row.id,
        sku: row.sku,
        slug: row.slug,
        categoryId: row.category_id,
        brandId: row.brand_id,
        name: row.name,
        shortSpecs: row.short_specs,
        description: row.description,
        price: row.price,
        originalPrice: row.original_price,
        status: row.status,
        isFeatured: Boolean(row.is_featured),
        stockQuantity,
        reservedQuantity,
        availableQuantity,
        inStock: availableQuantity > 0,
        images: imagesByProduct.get(row.id) ?? [],
        specs: specsByProduct.get(row.id) ?? [],
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    });
  }

  /** Builds a whitelisted ORDER BY clause with stable `p.id ASC` tie-breaker. */
  private buildOrderBy(sortBy: 'price' | 'createdAt' | 'name', sortOrder: 'asc' | 'desc'): Prisma.Sql {
    const dir = sortOrder === 'asc' ? Prisma.sql`ASC` : Prisma.sql`DESC`;
    if (sortBy === 'price') {
      return Prisma.sql`p.price ${dir}, p.id ASC`;
    }
    if (sortBy === 'name') {
      return Prisma.sql`p.name ${dir}, p.id ASC`;
    }
    return Prisma.sql`p.created_at ${dir}, p.id ASC`;
  }
}
