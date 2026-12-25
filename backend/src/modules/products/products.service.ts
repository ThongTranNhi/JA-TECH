import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ProductStatus } from '@prisma/client';
import { buildPaginationMeta } from '../../common/dto/pagination-query.dto';
import { PaginatedResult } from '../../common/interfaces/api-response.interface';
import { parseBigIntId } from '../../common/utils/parse-bigint-id.util';
import { CreateProductDto } from './dto/create-product.dto';
import { ListAdminProductsQueryDto, ListProductsQueryDto } from './dto/list-products-query.dto';
import { ProductResponseDto } from './dto/product-response.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { HydratedProduct, ProductsRepository } from './products.repository';

/** Business logic service for public catalog queries and admin product management. */
@Injectable()
export class ProductsService {
  constructor(
    private readonly productsRepository: ProductsRepository,
    private readonly configService: ConfigService,
  ) {}

  /** Queries visible public products with search, price/stock/spec filters, and stable pagination. */
  async listPublic(
    query: ListProductsQueryDto,
    specFilters: Record<string, string>,
  ): Promise<PaginatedResult<ProductResponseDto[]>> {
    if (query.minPrice !== undefined && query.maxPrice !== undefined && BigInt(query.minPrice) > BigInt(query.maxPrice)) {
      throw new BadRequestException({
        code: 'INVALID_PRICE_RANGE',
        message: 'minPrice must not exceed maxPrice',
      });
    }

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;

    const { items, total } = await this.productsRepository.findPublicPaginated({
      q: query.q?.trim() || undefined,
      categoryId: query.categoryId !== undefined ? parseBigIntId(query.categoryId, 'categoryId') : undefined,
      categorySlug: query.categorySlug?.trim() || undefined,
      brandId: query.brandId !== undefined ? parseBigIntId(query.brandId, 'brandId') : undefined,
      brandSlug: query.brandSlug?.trim() || undefined,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      inStock: query.inStock === undefined ? undefined : query.inStock === 'true',
      sortBy: query.sortBy ?? 'createdAt',
      sortOrder: query.sortOrder ?? 'desc',
      specFilters,
      skip,
      take: pageSize,
    });

    return { data: items, meta: buildPaginationMeta(page, pageSize, total) };
  }

  /** Returns a single visible public product by slug or throws 404 PRODUCT_NOT_FOUND. */
  async getPublicBySlug(slug: string): Promise<ProductResponseDto> {
    const product = await this.productsRepository.findPublicBySlug(slug);
    if (!product) {
      throw new NotFoundException({ code: 'PRODUCT_NOT_FOUND', message: 'Product not found' });
    }
    return product;
  }

  /** Lists paginated non-deleted products for STAFF/ADMIN. */
  async listAdmin(query: ListAdminProductsQueryDto): Promise<PaginatedResult<ProductResponseDto[]>> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;

    const { items, total } = await this.productsRepository.findAdminPaginated({
      q: query.q?.trim() || undefined,
      categoryId: query.categoryId !== undefined ? parseBigIntId(query.categoryId, 'categoryId') : undefined,
      brandId: query.brandId !== undefined ? parseBigIntId(query.brandId, 'brandId') : undefined,
      status: query.status,
      skip,
      take: pageSize,
    });
    return { data: items, meta: buildPaginationMeta(page, pageSize, total) };
  }

  /** Returns a non-deleted product by decimal string ID for STAFF/ADMIN. */
  async getAdminById(id: string): Promise<HydratedProduct> {
    const productId = parseBigIntId(id, 'productId');
    const product = await this.productsRepository.findAdminById(productId);
    if (!product) {
      throw new NotFoundException({ code: 'PRODUCT_NOT_FOUND', message: 'Product not found' });
    }
    return product;
  }

  /** Creates a product along with images, specs, initial stock, and audit log in one transaction. */
  async create(dto: CreateProductDto, actorIdRaw?: string): Promise<ProductResponseDto> {
    const categoryId = parseBigIntId(dto.categoryId, 'categoryId');
    const brandId = parseBigIntId(dto.brandId, 'brandId');
    const actorId = actorIdRaw ? parseBigIntId(actorIdRaw, 'actorId') : null;
    const uploadDir = this.configService.get<string>('uploadDir') ?? './storage/uploads';
    const mediaBaseUrl = this.configService.get<string>('mediaBaseUrl') ?? 'http://localhost:4000/media';

    return this.productsRepository.createProduct({
      sku: dto.sku.trim(),
      slug: dto.slug.trim(),
      categoryId,
      brandId,
      name: dto.name.trim(),
      shortSpecs: dto.shortSpecs ?? null,
      description: dto.description ?? null,
      price: dto.price,
      originalPrice: dto.originalPrice ?? null,
      status: dto.status ?? ProductStatus.DRAFT,
      isFeatured: dto.isFeatured ?? false,
      initialStock: dto.initialStock ?? 0,
      images: (dto.images ?? []).map((img) => ({
        storageKey: img.storageKey,
        altText: img.altText ?? null,
        isPrimary: img.isPrimary ?? false,
        sortOrder: img.sortOrder ?? 0,
      })),
      specs: (dto.specs ?? []).map((s) => ({
        specDefinitionId: parseBigIntId(s.specDefinitionId, 'specDefinitionId'),
        value: s.value,
      })),
      uploadDir,
      mediaBaseUrl,
      actorId,
    });
  }

  /** Updates a product (replacing images/specs atomically when supplied) and writes an audit log. */
  async update(id: string, dto: UpdateProductDto, actorIdRaw?: string): Promise<ProductResponseDto> {
    const productId = parseBigIntId(id, 'productId');
    const actorId = actorIdRaw ? parseBigIntId(actorIdRaw, 'actorId') : null;
    const uploadDir = this.configService.get<string>('uploadDir') ?? './storage/uploads';
    const mediaBaseUrl = this.configService.get<string>('mediaBaseUrl') ?? 'http://localhost:4000/media';

    return this.productsRepository.updateProduct(productId, {
      sku: dto.sku?.trim(),
      slug: dto.slug?.trim(),
      categoryId: dto.categoryId !== undefined ? parseBigIntId(dto.categoryId, 'categoryId') : undefined,
      brandId: dto.brandId !== undefined ? parseBigIntId(dto.brandId, 'brandId') : undefined,
      name: dto.name?.trim(),
      shortSpecs: dto.shortSpecs,
      description: dto.description,
      price: dto.price,
      originalPrice: dto.originalPrice,
      status: dto.status,
      isFeatured: dto.isFeatured,
      images: dto.images?.map((img) => ({
        storageKey: img.storageKey,
        altText: img.altText ?? null,
        isPrimary: img.isPrimary ?? false,
        sortOrder: img.sortOrder ?? 0,
      })),
      specs: dto.specs?.map((s) => ({
        specDefinitionId: parseBigIntId(s.specDefinitionId, 'specDefinitionId'),
        value: s.value,
      })),
      uploadDir,
      mediaBaseUrl,
      actorId,
    });
  }

  /** Soft-deletes a product by decimal string ID and writes an audit log. */
  async remove(id: string, actorIdRaw?: string): Promise<void> {
    const productId = parseBigIntId(id, 'productId');
    const actorId = actorIdRaw ? parseBigIntId(actorIdRaw, 'actorId') : null;
    await this.productsRepository.softDelete(productId, actorId);
  }
}
