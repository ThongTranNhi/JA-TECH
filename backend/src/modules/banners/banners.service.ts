import { BadGatewayException, BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BannerPosition, Prisma } from '@prisma/client';
import { buildPaginationMeta } from '../../common/dto/pagination-query.dto';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { parseBigIntId } from '../../common/utils/parse-bigint-id.util';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  MEDIA_STORAGE_DRIVER,
  MediaStorageDriver,
  MediaStorageUpstreamError,
  buildMediaObjectKey,
  isValidStorageKey,
} from '../storage/media-storage.interface';
import {
  CreateBannerDto,
  ListAdminBannersQueryDto,
  UpdateBannerDto,
} from './dto/banner-input.dto';
import { BannerResponseDto } from './dto/banner-response.dto';

interface RawBannerRow {
  id: string;
  title: string;
  subtitle: string | null;
  image_url: string;
  link_url: string | null;
  position: BannerPosition;
  sort_order: number | bigint;
  is_active: number | bigint | boolean;
  starts_at: Date | null;
  ends_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

function mapBanner(row: RawBannerRow): BannerResponseDto {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    imageUrl: row.image_url,
    linkUrl: row.link_url,
    position: row.position,
    sortOrder: Number(row.sort_order),
    isActive: Number(row.is_active) === 1 || row.is_active === true,
    startsAt: row.starts_at ? row.starts_at.toISOString() : null,
    endsAt: row.ends_at ? row.ends_at.toISOString() : null,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

function toBannerAuditSnapshot(banner: BannerResponseDto): Record<string, unknown> {
  return {
    id: banner.id,
    title: banner.title,
    subtitle: banner.subtitle,
    imageUrl: banner.imageUrl,
    linkUrl: banner.linkUrl,
    position: banner.position,
    sortOrder: banner.sortOrder,
    isActive: banner.isActive,
    startsAt: banner.startsAt,
    endsAt: banner.endsAt,
  };
}

const INTERNAL_ORIGIN = 'https://jatech.internal';
const ISO_WITH_TZ_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})$/;

/**
 * Strictly validates an ISO 8601 timestamp with explicit timezone offset (`Z` or `±HH:MM`)
 * and rejects impossible calendar dates (such as `2026-02-30T00:00:00Z`).
 */
export function parseStrictBannerTimestamp(
  raw: string | null | undefined,
  fieldName: string,
): Date | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  const trimmed = raw.trim();
  const match = ISO_WITH_TZ_REGEX.exec(trimmed);
  if (!match) {
    throw new BadRequestException({
      code: 'INVALID_BANNER_TIMESTAMP',
      message: `${fieldName} must be an ISO 8601 timestamp with an explicit timezone (Z or ±HH:MM)`,
    });
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const tz = match[8];

  // Validate calendar date independently of timezone conversion.
  const calendarCheck = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  if (
    calendarCheck.getUTCFullYear() !== year ||
    calendarCheck.getUTCMonth() !== month - 1 ||
    calendarCheck.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    throw new BadRequestException({
      code: 'INVALID_BANNER_TIMESTAMP',
      message: `${fieldName} is not a valid calendar date/time`,
    });
  }

  if (tz !== 'Z') {
    const tzHour = Number(tz.slice(1, 3));
    const tzMin = Number(tz.slice(4, 6));
    if (tzHour > 23 || tzMin > 59) {
      throw new BadRequestException({
        code: 'INVALID_BANNER_TIMESTAMP',
        message: `${fieldName} has an invalid timezone offset`,
      });
    }
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException({
      code: 'INVALID_BANNER_TIMESTAMP',
      message: `${fieldName} is not a valid timestamp`,
    });
  }
  return parsed;
}

/** Validates linkUrl: allows only same-origin internal path starting with `/` or `http:`/`https:` URL. */
export function validateBannerLinkUrl(raw: string | null | undefined): string | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.includes('\\')) {
      throw new BadRequestException({
        code: 'INVALID_BANNER_LINK_URL',
        message: 'linkUrl must be a same-origin internal path or an http/https URL',
      });
    }
    try {
      const resolved = new URL(trimmed, INTERNAL_ORIGIN);
      if (resolved.origin !== INTERNAL_ORIGIN) {
        throw new BadRequestException({
          code: 'INVALID_BANNER_LINK_URL',
          message: 'linkUrl must be a same-origin internal path or an http/https URL',
        });
      }
      return trimmed;
    } catch {
      throw new BadRequestException({
        code: 'INVALID_BANNER_LINK_URL',
        message: 'linkUrl must be a same-origin internal path or an http/https URL',
      });
    }
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed;
    }
  } catch {
    // Fall through to exception.
  }
  throw new BadRequestException({
    code: 'INVALID_BANNER_LINK_URL',
    message: 'linkUrl must be a same-origin internal path or an http/https URL',
  });
}

/** Validates that startsAt < endsAt when both timestamps are defined. */
export function validateBannerWindow(startsAt: Date | null, endsAt: Date | null): void {
  if (startsAt && endsAt && startsAt.getTime() >= endsAt.getTime()) {
    throw new BadRequestException({
      code: 'INVALID_BANNER_WINDOW',
      message: 'startsAt must be strictly earlier than endsAt',
    });
  }
}

/** Business and persistence logic for public/admin banners (CP-13). */
@Injectable()
export class BannersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly auditLogsService: AuditLogsService,
    @Inject(MEDIA_STORAGE_DRIVER) private readonly storage: MediaStorageDriver,
  ) {}

  /** Returns active banners visible at current time within [startsAt, endsAt). */
  async listPublic(position?: BannerPosition): Promise<BannerResponseDto[]> {
    const posFilter = position ? Prisma.sql`AND position = ${position}` : Prisma.empty;
    const now = new Date();

    const rows = await this.prisma.$queryRaw<RawBannerRow[]>`
      SELECT
        CAST(id AS CHAR) AS id,
        title,
        subtitle,
        image_url,
        link_url,
        position,
        sort_order,
        is_active,
        starts_at,
        ends_at,
        created_at,
        updated_at
      FROM banners
      WHERE is_active = 1
        AND (starts_at IS NULL OR starts_at <= ${now})
        AND (ends_at IS NULL OR ends_at > ${now})
        ${posFilter}
      ORDER BY sort_order ASC, id ASC
    `;

    return rows.map(mapBanner);
  }

  /** Returns paginated list of all banners for admin management. */
  async listAdmin(query: ListAdminBannersQueryDto): Promise<PaginatedResult<BannerResponseDto[]>> {
    const skip = (query.page - 1) * query.pageSize;
    const posFilter = query.position ? Prisma.sql`WHERE position = ${query.position}` : Prisma.empty;

    const [rows, countRows] = await Promise.all([
      this.prisma.$queryRaw<RawBannerRow[]>`
        SELECT
          CAST(id AS CHAR) AS id,
          title,
          subtitle,
          image_url,
          link_url,
          position,
          sort_order,
          is_active,
          starts_at,
          ends_at,
          created_at,
          updated_at
        FROM banners
        ${posFilter}
        ORDER BY sort_order ASC, id ASC
        LIMIT ${query.pageSize} OFFSET ${skip}
      `,
      this.prisma.$queryRaw<Array<{ total: bigint | number | string }>>`
        SELECT COUNT(*) AS total
        FROM banners
        ${posFilter}
      `,
    ]);

    return {
      data: rows.map(mapBanner),
      meta: buildPaginationMeta(query.page, query.pageSize, Number(countRows[0]?.total ?? 0)),
    };
  }

  /** Creates a banner after verifying banner.webp exists in local upload storage. */
  async create(actorIdRaw: string, dto: CreateBannerDto): Promise<BannerResponseDto> {
    const actorId = parseBigIntId(actorIdRaw, 'actorId');
    const imageUrl = await this.resolveAndVerifyBannerImageUrl(dto.storageKey);
    const linkUrl = validateBannerLinkUrl(dto.linkUrl);
    const startsAt = parseStrictBannerTimestamp(dto.startsAt, 'startsAt');
    const endsAt = parseStrictBannerTimestamp(dto.endsAt, 'endsAt');
    validateBannerWindow(startsAt, endsAt);

    const position = dto.position ?? BannerPosition.HOME_HERO;
    const sortOrder = dto.sortOrder ?? 0;
    const isActive = dto.isActive ?? true;
    const subtitle = dto.subtitle && dto.subtitle.length > 0 ? dto.subtitle : null;

    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        INSERT INTO banners (
          title,
          subtitle,
          image_url,
          link_url,
          position,
          sort_order,
          is_active,
          starts_at,
          ends_at,
          created_at,
          updated_at
        ) VALUES (
          ${dto.title},
          ${subtitle},
          ${imageUrl},
          ${linkUrl},
          ${position},
          ${sortOrder},
          ${isActive ? 1 : 0},
          ${startsAt},
          ${endsAt},
          CURRENT_TIMESTAMP(3),
          CURRENT_TIMESTAMP(3)
        )
      `;

      const insertedRows = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT CAST(LAST_INSERT_ID() AS CHAR) AS id
      `;
      const created = await this.findById(tx, insertedRows[0].id);
      if (!created) {
        throw new Error('Failed to load newly created banner');
      }

      await this.auditLogsService.log(tx, {
        actorId,
        action: 'BANNER_CREATED',
        entityType: 'BANNER',
        entityId: created.id,
        beforeData: null,
        afterData: toBannerAuditSnapshot(created),
      });

      return created;
    });
  }

  /** Updates a banner and validates the merged [startsAt, endsAt) window atomically. */
  async update(actorIdRaw: string, idRaw: string, dto: UpdateBannerDto): Promise<BannerResponseDto> {
    const actorId = parseBigIntId(actorIdRaw, 'actorId');
    const id = parseBigIntId(idRaw, 'id');
    const idStr = id.toString();

    const nextImageUrl =
      dto.storageKey !== undefined ? await this.resolveAndVerifyBannerImageUrl(dto.storageKey) : undefined;
    const nextLinkUrl = dto.linkUrl !== undefined ? validateBannerLinkUrl(dto.linkUrl) : undefined;

    const parsedStartsAt =
      dto.startsAt !== undefined ? parseStrictBannerTimestamp(dto.startsAt, 'startsAt') : undefined;
    const parsedEndsAt =
      dto.endsAt !== undefined ? parseStrictBannerTimestamp(dto.endsAt, 'endsAt') : undefined;

    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<RawBannerRow[]>`
        SELECT
          CAST(id AS CHAR) AS id,
          title,
          subtitle,
          image_url,
          link_url,
          position,
          sort_order,
          is_active,
          starts_at,
          ends_at,
          created_at,
          updated_at
        FROM banners
        WHERE id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED)
        FOR UPDATE
      `;
      const existingRow = locked[0];
      if (!existingRow) {
        throw new NotFoundException({ code: 'BANNER_NOT_FOUND', message: 'Banner not found' });
      }
      const before = mapBanner(existingRow);

      const mergedStartsAt = parsedStartsAt !== undefined ? parsedStartsAt : existingRow.starts_at;
      const mergedEndsAt = parsedEndsAt !== undefined ? parsedEndsAt : existingRow.ends_at;
      validateBannerWindow(mergedStartsAt, mergedEndsAt);

      const title = dto.title ?? existingRow.title;
      const subtitle =
        dto.subtitle !== undefined
          ? dto.subtitle && dto.subtitle.length > 0
            ? dto.subtitle
            : null
          : existingRow.subtitle;
      const imageUrl = nextImageUrl ?? existingRow.image_url;
      const linkUrl = nextLinkUrl !== undefined ? nextLinkUrl : existingRow.link_url;
      const position = dto.position ?? existingRow.position;
      const sortOrder = dto.sortOrder ?? Number(existingRow.sort_order);
      const isActive =
        dto.isActive !== undefined
          ? dto.isActive
          : Number(existingRow.is_active) === 1 || existingRow.is_active === true;

      await tx.$executeRaw`
        UPDATE banners
        SET title = ${title},
            subtitle = ${subtitle},
            image_url = ${imageUrl},
            link_url = ${linkUrl},
            position = ${position},
            sort_order = ${sortOrder},
            is_active = ${isActive ? 1 : 0},
            starts_at = ${mergedStartsAt},
            ends_at = ${mergedEndsAt},
            updated_at = CURRENT_TIMESTAMP(3)
        WHERE id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED)
      `;

      const after = (await this.findById(tx, idStr))!;

      await this.auditLogsService.log(tx, {
        actorId,
        action: 'BANNER_UPDATED',
        entityType: 'BANNER',
        entityId: idStr,
        beforeData: toBannerAuditSnapshot(before),
        afterData: toBannerAuditSnapshot(after),
      });

      return after;
    });
  }

  /** Deletes a banner record while keeping the shared WebP file on disk. */
  async remove(actorIdRaw: string, idRaw: string): Promise<void> {
    const actorId = parseBigIntId(actorIdRaw, 'actorId');
    const id = parseBigIntId(idRaw, 'id');
    const idStr = id.toString();

    await this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<RawBannerRow[]>`
        SELECT
          CAST(id AS CHAR) AS id,
          title,
          subtitle,
          image_url,
          link_url,
          position,
          sort_order,
          is_active,
          starts_at,
          ends_at,
          created_at,
          updated_at
        FROM banners
        WHERE id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED)
        FOR UPDATE
      `;
      const existingRow = locked[0];
      if (!existingRow) {
        throw new NotFoundException({ code: 'BANNER_NOT_FOUND', message: 'Banner not found' });
      }
      const before = mapBanner(existingRow);

      await tx.$executeRaw`
        DELETE FROM banners
        WHERE id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED)
      `;

      await this.auditLogsService.log(tx, {
        actorId,
        action: 'BANNER_DELETED',
        entityType: 'BANNER',
        entityId: idStr,
        beforeData: toBannerAuditSnapshot(before),
        afterData: null,
      });
    });
  }

  private async findById(
    db: Prisma.TransactionClient | PrismaService,
    idStr: string,
  ): Promise<BannerResponseDto | null> {
    const rows = await db.$queryRaw<RawBannerRow[]>`
      SELECT
        CAST(id AS CHAR) AS id,
        title,
        subtitle,
        image_url,
        link_url,
        position,
        sort_order,
        is_active,
        starts_at,
        ends_at,
        created_at,
        updated_at
      FROM banners
      WHERE id = CAST(CAST(${idStr} AS CHAR) AS UNSIGNED)
      LIMIT 1
    `;
    return rows[0] ? mapBanner(rows[0]) : null;
  }

  private async resolveAndVerifyBannerImageUrl(storageKey: string): Promise<string> {
    if (!isValidStorageKey(storageKey)) {
      throw new BadRequestException({
        code: 'INVALID_IMAGE_STORAGE_KEY',
        message: `Invalid storageKey "${storageKey}"`,
      });
    }

    const objectKey = buildMediaObjectKey(storageKey, 'banner');
    let found: boolean;
    try {
      found = await this.storage.exists(objectKey);
    } catch (error) {
      if (error instanceof MediaStorageUpstreamError) {
        throw new BadGatewayException({
          code: 'MEDIA_STORAGE_UNAVAILABLE',
          message: 'Unable to verify banner image in media storage',
        });
      }
      throw error;
    }

    if (!found) {
      throw new BadRequestException({
        code: 'IMAGE_STORAGE_KEY_NOT_FOUND',
        message: `Uploaded banner image "${storageKey}/banner.webp" does not exist`,
      });
    }

    const mediaBaseUrl = (
      this.configService.get<string>('mediaBaseUrl') ?? 'http://localhost:4000/media'
    ).replace(/\/+$/, '');
    return `${mediaBaseUrl}/${storageKey}/banner.webp`;
  }
}
