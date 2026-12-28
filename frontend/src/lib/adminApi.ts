import { apiRequest, apiRequestWithMeta, type PaginatedResponse } from './apiClient'

export type AdminOrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'DELIVERED' | 'CANCELLED'
export type ProductStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE'
export type SpecDataType = 'TEXT' | 'NUMBER' | 'BOOLEAN' | 'ENUM'
export type BannerPosition = 'HOME_HERO' | 'HOME_PROMO'
export type ManualInventoryReason = 'RESTOCK' | 'ADJUSTMENT'

export interface OverviewReportDto {
  totalProducts: number
  lowStockProducts: number
  ordersByStatus: Record<AdminOrderStatus, number>
  totalCustomers: number
}

export interface DailyRevenuePointDto {
  date: string
  revenue: string
  orderCount: number
}

export interface RevenueReportDto {
  from: string
  to: string
  totalRevenue: string
  daily: DailyRevenuePointDto[]
}

export interface AdminOrderItemDto {
  id: string
  productId: string
  productNameSnapshot: string
  productSkuSnapshot: string
  productImageSnapshot: string | null
  unitPriceSnapshot: string
  quantity: number
  lineTotal: string
}

export interface AdminOrderHistoryDto {
  id: string
  fromStatus: string | null
  toStatus: string
  changedBy: string | null
  note: string | null
  createdAt: string
}

export interface AdminOrderDto {
  id: string
  orderCode: string
  userId: string
  status: AdminOrderStatus
  paymentMethod: string
  paymentStatus: string
  subtotal: string
  shippingFee: string
  totalAmount: string
  shippingName: string
  shippingPhone: string
  shippingAddress: string
  note: string | null
  cancelledReason: string | null
  createdAt: string
  updatedAt: string
  items?: AdminOrderItemDto[]
  statusHistory?: AdminOrderHistoryDto[]
}

export interface AdminInventoryItemDto {
  productId: string
  sku: string
  name: string
  stockQuantity: number
  reservedQuantity: number
  availableQuantity: number
  lowStockThreshold: number
  updatedAt: string
}

export interface AdminInventoryLogDto {
  id: string
  inventoryId: string
  productId: string
  actorId: string | null
  changeAmount: number
  reason: string
  referenceCode: string | null
  note: string | null
  createdAt: string
}

export interface AdminProductImageDto {
  id?: string
  storageKey: string
  urlThumb?: string
  urlMedium?: string
  urlLarge?: string
  altText?: string | null
  isPrimary?: boolean
  sortOrder?: number
}

export interface AdminProductSpecDto {
  specDefinitionId: string
  label?: string
  unit?: string | null
  value: string | number | boolean
}

export interface AdminProductDto {
  id: string
  sku: string
  slug: string
  categoryId: string
  brandId: string
  name: string
  shortSpecs: string | null
  description: string | null
  price: string
  originalPrice: string | null
  status: ProductStatus
  isFeatured: boolean
  images: AdminProductImageDto[]
  specs: AdminProductSpecDto[]
  updatedAt?: string
}

export interface AdminCategoryDto {
  id: string
  slug: string
  name: string
  description: string | null
}

export interface AdminBrandDto {
  id: string
  slug?: string
  name: string
}

export interface SpecDefinitionDto {
  id: string
  categoryId: string
  code: string
  label: string
  dataType: SpecDataType
  unit: string | null
  enumOptions: string[] | null
  isFilterable: boolean
  sortOrder: number
}

export interface UploadImageResponseDto {
  storageKey: string
  urls: {
    thumb: string
    medium: string
    large: string
    banner: string
  }
}

export interface AdminBannerDto {
  id: string
  title: string
  subtitle: string | null
  storageKey: string
  imageUrl?: string
  linkUrl: string | null
  position: BannerPosition
  sortOrder: number
  isActive: boolean
  startsAt: string | null
  endsAt: string | null
}

export interface AdminRoleDto {
  id: string
  code: string
  name: string
}

export interface AdminUserDto {
  id: string
  roleId: string
  email: string
  fullName: string
  phone: string | null
  isActive: boolean
  role: AdminRoleDto
  createdAt: string
  updatedAt: string
}

export interface AuditLogDto {
  id: string
  actorId: string | null
  action: string
  entityType: string
  entityId: string | null
  oldValues: unknown
  newValues: unknown
  createdAt: string
}

function qs(params: Record<string, string | number | boolean | undefined | null>): string {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      sp.set(k, String(v))
    }
  }
  const str = sp.toString()
  return str ? `?${str}` : ''
}

export const adminApi = {
  // Reports
  getOverview: () => apiRequest<OverviewReportDto>('/admin/reports/overview', { auth: true }),
  getRevenue: (from: string, to: string) =>
    apiRequest<RevenueReportDto>(`/admin/reports/revenue${qs({ from, to })}`, { auth: true }),

  // Orders
  listOrders: (params: { page?: number; pageSize?: number; status?: string }) =>
    apiRequestWithMeta<AdminOrderDto[]>(`/admin/orders${qs(params)}`, { auth: true }),
  getOrder: (orderCode: string) =>
    apiRequest<AdminOrderDto>(`/admin/orders/${encodeURIComponent(orderCode)}`, { auth: true }),
  transitionOrderStatus: (orderCode: string, body: { status: AdminOrderStatus; note?: string }) =>
    apiRequest<AdminOrderDto>(`/admin/orders/${encodeURIComponent(orderCode)}/status`, {
      method: 'PATCH',
      auth: true,
      body,
    }),

  // Inventory
  listInventory: (params: { page?: number; pageSize?: number; lowStock?: boolean }) =>
    apiRequestWithMeta<AdminInventoryItemDto[]>(`/admin/inventory${qs(params)}`, { auth: true }),
  listInventoryLogs: (productId: string, page = 1, pageSize = 20) =>
    apiRequestWithMeta<AdminInventoryLogDto[]>(
      `/admin/inventory/${encodeURIComponent(productId)}/logs${qs({ page, pageSize })}`,
      { auth: true },
    ),
  adjustInventory: (
    productId: string,
    body: { changeAmount: number; reason: ManualInventoryReason; note?: string },
  ) =>
    apiRequest<AdminInventoryItemDto>(`/admin/inventory/${encodeURIComponent(productId)}/adjust`, {
      method: 'PATCH',
      auth: true,
      body,
    }),

  // Products
  listProducts: (params: {
    page?: number
    pageSize?: number
    q?: string
    categoryId?: string
    brandId?: string
    status?: string
  }) => apiRequestWithMeta<AdminProductDto[]>(`/admin/products${qs(params)}`, { auth: true }),
  getProduct: (id: string) =>
    apiRequest<AdminProductDto>(`/admin/products/${encodeURIComponent(id)}`, { auth: true }),
  createProduct: (body: {
    sku: string
    slug: string
    categoryId: string
    brandId: string
    name: string
    shortSpecs?: string | null
    description?: string | null
    price: string
    originalPrice?: string | null
    status?: ProductStatus
    isFeatured?: boolean
    initialStock?: number
    images?: { storageKey: string; altText?: string | null; isPrimary?: boolean; sortOrder?: number }[]
    specs?: { specDefinitionId: string; value: string | number | boolean }[]
  }) =>
    apiRequest<AdminProductDto>('/admin/products', { method: 'POST', auth: true, body }),
  updateProduct: (
    id: string,
    body: Partial<{
      sku: string
      slug: string
      categoryId: string
      brandId: string
      name: string
      shortSpecs: string | null
      description: string | null
      price: string
      originalPrice: string | null
      status: ProductStatus
      isFeatured: boolean
      images: { storageKey: string; altText?: string | null; isPrimary?: boolean; sortOrder?: number }[]
      specs: { specDefinitionId: string; value: string | number | boolean }[]
    }>,
  ) =>
    apiRequest<AdminProductDto>(`/admin/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      auth: true,
      body,
    }),
  deleteProduct: (id: string) =>
    apiRequest<null>(`/admin/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    }),

  // Categories & Brands (public GET, admin write)
  listCategories: (pageSize = 100): Promise<PaginatedResponse<AdminCategoryDto[]>> =>
    apiRequestWithMeta<AdminCategoryDto[]>(`/categories${qs({ page: 1, pageSize })}`),
  createCategory: (body: { slug: string; name: string; description?: string | null }) =>
    apiRequest<AdminCategoryDto>('/admin/categories', { method: 'POST', auth: true, body }),
  updateCategory: (id: string, body: Partial<{ slug: string; name: string; description: string | null }>) =>
    apiRequest<AdminCategoryDto>(`/admin/categories/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      auth: true,
      body,
    }),
  deleteCategory: (id: string) =>
    apiRequest<null>(`/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true }),

  listBrands: (pageSize = 100): Promise<PaginatedResponse<AdminBrandDto[]>> =>
    apiRequestWithMeta<AdminBrandDto[]>(`/brands${qs({ page: 1, pageSize })}`),
  createBrand: (body: { slug?: string; name: string }) =>
    apiRequest<AdminBrandDto>('/admin/brands', { method: 'POST', auth: true, body }),
  updateBrand: (id: string, body: Partial<{ slug: string; name: string }>) =>
    apiRequest<AdminBrandDto>(`/admin/brands/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      auth: true,
      body,
    }),
  deleteBrand: (id: string) =>
    apiRequest<null>(`/admin/brands/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true }),

  // Spec definitions
  listSpecDefinitions: (categoryId?: string) =>
    apiRequestWithMeta<SpecDefinitionDto[]>(
      `/admin/spec-definitions${qs({ categoryId, page: 1, pageSize: 100 })}`,
      { auth: true },
    ),
  createSpecDefinition: (body: {
    categoryId: string
    code: string
    label: string
    dataType: SpecDataType
    unit?: string | null
    enumOptions?: string[] | null
    isFilterable?: boolean
    sortOrder?: number
  }) =>
    apiRequest<SpecDefinitionDto>('/admin/spec-definitions', { method: 'POST', auth: true, body }),
  deleteSpecDefinition: (id: string) =>
    apiRequest<null>(`/admin/spec-definitions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    }),

  // Uploads & Banners
  uploadImage: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return apiRequest<UploadImageResponseDto>('/admin/uploads/images', {
      method: 'POST',
      auth: true,
      body: formData,
    })
  },
  listBanners: (params: { page?: number; pageSize?: number; position?: BannerPosition }) =>
    apiRequestWithMeta<AdminBannerDto[]>(`/admin/banners${qs(params)}`, { auth: true }),
  createBanner: (body: {
    title: string
    subtitle?: string | null
    storageKey: string
    linkUrl?: string | null
    position: BannerPosition
    sortOrder?: number
    isActive?: boolean
    startsAt?: string | null
    endsAt?: string | null
  }) => apiRequest<AdminBannerDto>('/admin/banners', { method: 'POST', auth: true, body }),
  updateBanner: (
    id: string,
    body: Partial<{
      title: string
      subtitle: string | null
      storageKey: string
      linkUrl: string | null
      position: BannerPosition
      sortOrder: number
      isActive: boolean
      startsAt: string | null
      endsAt: string | null
    }>,
  ) =>
    apiRequest<AdminBannerDto>(`/admin/banners/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      auth: true,
      body,
    }),
  deleteBanner: (id: string) =>
    apiRequest<null>(`/admin/banners/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true }),

  // Users, Roles, Audit (ADMIN only)
  listUsers: (page = 1, pageSize = 20) =>
    apiRequestWithMeta<AdminUserDto[]>(`/admin/users${qs({ page, pageSize })}`, { auth: true }),
  updateUserStatus: (id: string, isActive: boolean) =>
    apiRequest<AdminUserDto>(`/admin/users/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      auth: true,
      body: { isActive },
    }),
  updateUserRole: (id: string, roleId: string) =>
    apiRequest<AdminUserDto>(`/admin/users/${encodeURIComponent(id)}/role`, {
      method: 'PATCH',
      auth: true,
      body: { roleId },
    }),
  listRoles: () => apiRequest<AdminRoleDto[]>('/admin/roles', { auth: true }),
  listAuditLogs: (params: {
    page?: number
    pageSize?: number
    actorId?: string
    action?: string
    entityType?: string
    entityId?: string
  }) => apiRequestWithMeta<AuditLogDto[]>(`/admin/audit-logs${qs(params)}`, { auth: true }),
}
