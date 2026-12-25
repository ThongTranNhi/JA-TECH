import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { isDuplicateKeyError } from '../../common/utils/prisma-error.util';
import { PrismaService } from '../../prisma/prisma.service';

/** Safe database projection shape for Brand records. */
export interface BrandEntity {
  id: bigint;
  slug: string;
  name: string;
  logoUrl: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface RawBrandRow {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  is_active: number | boolean;
  created_at: Date;
  updated_at: Date;
}

interface RawCountRow {
  total: bigint | number | string;
}

/** Maps a raw MySQL brand row (with CAST(id AS CHAR)) to BrandEntity. */
function mapRawBrandRow(row: RawBrandRow): BrandEntity {
  return {
    id: BigInt(row.id),
    slug: row.slug,
    name: row.name,
    logoUrl: row.logo_url,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Data access layer for brands using CAST(... AS CHAR) / CAST(CAST(? AS CHAR) AS UNSIGNED). */
@Injectable()
export class BrandsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Lists paginated active, non-deleted brands. */
  async findVisiblePaginated(skip: number, take: number): Promise<{ items: BrandEntity[]; total: number }> {
    const [rows, countRows] = await this.prisma.$transaction([
      this.prisma.$queryRaw<RawBrandRow[]>`
        SELECT CAST(id AS CHAR) AS id, slug, name, logo_url, is_active, created_at, updated_at
        FROM brands
        WHERE is_active = 1 AND deleted_at IS NULL
        ORDER BY name ASC, id ASC
        LIMIT ${take} OFFSET ${skip}
      `,
      this.prisma.$queryRaw<RawCountRow[]>`
        SELECT COUNT(*) AS total FROM brands WHERE is_active = 1 AND deleted_at IS NULL
      `,
    ]);
    return { items: rows.map(mapRawBrandRow), total: Number(countRows[0]?.total ?? 0) };
  }

  /** Finds a visible (active and non-deleted) brand by slug. */
  async findVisibleBySlug(slug: string): Promise<BrandEntity | null> {
    const rows = await this.prisma.$queryRaw<RawBrandRow[]>`
      SELECT CAST(id AS CHAR) AS id, slug, name, logo_url, is_active, created_at, updated_at
      FROM brands
      WHERE slug = ${slug} AND is_active = 1 AND deleted_at IS NULL
      LIMIT 1
    `;
    return rows[0] ? mapRawBrandRow(rows[0]) : null;
  }

  /** Creates a brand after enforcing slug uniqueness across all rows (including soft-deleted). */
  async createBrand(input: {
    slug: string;
    name: string;
    logoUrl: string | null;
    isActive: boolean;
  }): Promise<BrandEntity> {
    return this.prisma.$transaction(async (tx) => {
      const dup = await tx.$queryRaw<Array<{ found: number }>>`
        SELECT 1 AS found FROM brands WHERE slug = ${input.slug} LIMIT 1
      `;
      if (dup.length > 0) {
        throw new ConflictException({ code: 'BRAND_SLUG_EXISTS', message: 'Brand slug already exists' });
      }
      try {
        await tx.$executeRaw`
          INSERT INTO brands (slug, name, logo_url, is_active, created_at, updated_at)
          VALUES (${input.slug}, ${input.name}, ${input.logoUrl}, ${input.isActive ? 1 : 0}, NOW(3), NOW(3))
        `;
      } catch (error: unknown) {
        if (isDuplicateKeyError(error)) {
          throw new ConflictException({ code: 'BRAND_SLUG_EXISTS', message: 'Brand slug already exists' });
        }
        throw error;
      }
      const created = await tx.$queryRaw<RawBrandRow[]>`
        SELECT CAST(id AS CHAR) AS id, slug, name, logo_url, is_active, created_at, updated_at
        FROM brands
        WHERE slug = ${input.slug}
        LIMIT 1
      `;
      return mapRawBrandRow(created[0]);
    });
  }

  /** Updates a non-deleted brand after validating slug uniqueness. */
  async updateBrand(
    id: bigint,
    patch: { slug?: string; name?: string; logoUrl?: string | null; isActive?: boolean },
  ): Promise<BrandEntity> {
    return this.prisma.$transaction(async (tx) => {
      const existingRows = await tx.$queryRaw<RawBrandRow[]>`
        SELECT CAST(id AS CHAR) AS id, slug, name, logo_url, is_active, created_at, updated_at
        FROM brands
        WHERE id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
        FOR UPDATE
      `;
      if (!existingRows[0]) {
        throw new NotFoundException({ code: 'BRAND_NOT_FOUND', message: 'Brand not found' });
      }
      const existing = mapRawBrandRow(existingRows[0]);

      if (patch.slug !== undefined && patch.slug !== existing.slug) {
        const dup = await tx.$queryRaw<Array<{ found: number }>>`
          SELECT 1 AS found FROM brands WHERE slug = ${patch.slug} LIMIT 1
        `;
        if (dup.length > 0) {
          throw new ConflictException({ code: 'BRAND_SLUG_EXISTS', message: 'Brand slug already exists' });
        }
      }

      const nextSlug = patch.slug ?? existing.slug;
      const nextName = patch.name ?? existing.name;
      const nextLogo = patch.logoUrl !== undefined ? patch.logoUrl : existing.logoUrl;
      const nextActive = patch.isActive ?? existing.isActive;

      try {
        await tx.$executeRaw`
          UPDATE brands
          SET slug = ${nextSlug}, name = ${nextName}, logo_url = ${nextLogo}, is_active = ${nextActive ? 1 : 0}, updated_at = NOW(3)
          WHERE id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
        `;
      } catch (error: unknown) {
        if (isDuplicateKeyError(error)) {
          throw new ConflictException({ code: 'BRAND_SLUG_EXISTS', message: 'Brand slug already exists' });
        }
        throw error;
      }

      const updatedRows = await tx.$queryRaw<RawBrandRow[]>`
        SELECT CAST(id AS CHAR) AS id, slug, name, logo_url, is_active, created_at, updated_at
        FROM brands
        WHERE id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
        LIMIT 1
      `;
      return mapRawBrandRow(updatedRows[0]);
    });
  }

  /** Soft-deletes a brand when no non-deleted products depend on it. */
  async softDelete(id: bigint): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.$queryRaw<Array<{ found: number }>>`
        SELECT 1 AS found
        FROM brands
        WHERE id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
        FOR UPDATE
      `;
      if (existing.length === 0) {
        throw new NotFoundException({ code: 'BRAND_NOT_FOUND', message: 'Brand not found' });
      }

      const [productCount] = await tx.$queryRaw<RawCountRow[]>`
        SELECT COUNT(*) AS total
        FROM products
        WHERE brand_id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
      `;
      if (Number(productCount?.total ?? 0) > 0) {
        throw new ConflictException({
          code: 'BRAND_HAS_DEPENDENCIES',
          message: 'Brand cannot be deleted while it has dependent products',
        });
      }

      await tx.$executeRaw`
        UPDATE brands
        SET deleted_at = NOW(3), updated_at = NOW(3)
        WHERE id = CAST(CAST(${id.toString()} AS CHAR) AS UNSIGNED) AND deleted_at IS NULL
      `;
    });
  }
}
