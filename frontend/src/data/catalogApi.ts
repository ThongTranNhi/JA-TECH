import { CATEGORIES, PRODUCTS, type CategoryId, type CategoryMeta, type Product } from './products'

interface ApiCategory {
  id: string
  slug: string
  name: string
  description: string | null
}

interface ApiBrand {
  id: string
  name: string
}

interface ApiProduct {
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
  inStock: boolean
  images: { urlMedium: string; urlLarge: string; isPrimary: boolean }[]
  specs: { label: string; unit: string | null; value: string | number | boolean | null }[]
}

interface CatalogPage<T> {
  success: boolean
  data: T[]
  meta: { page: number; total: number; totalPages: number }
}

export interface CatalogSnapshot {
  products: Product[]
  categories: CategoryMeta[]
}

const apiBase = (import.meta.env.VITE_API_BASE_URL?.trim() || '/api/v1').replace(/\/+$/, '')
const demoBySku = new Map(PRODUCTS.map((product) => [product.id, product]))
const categoryLayout = new Map(CATEGORIES.map((category) => [category.id, category]))

/** Reads each page of a public collection and checks that the returned snapshot is complete. */
async function fetchCollection<T extends { id: string }>(resource: string, signal: AbortSignal): Promise<T[]> {
  const records = new Map<string, T>()
  for (let page = 1; ; page++) {
    const response = await fetch(`${apiBase}/${resource}?page=${page}&pageSize=100`, { signal })
    if (!response.ok) throw new Error(`${resource} returned HTTP ${response.status}`)

    const result = (await response.json()) as CatalogPage<T>
    if (!result.success || !Array.isArray(result.data) || result.meta?.page !== page ||
        !Number.isSafeInteger(result.meta.totalPages) || result.meta.totalPages < 0 ||
        !Number.isSafeInteger(result.meta.total) || result.meta.total < 0) {
      throw new Error(`Invalid catalog response for ${resource}`)
    }

    for (const record of result.data) records.set(record.id, record)
    if (page >= result.meta.totalPages) {
      if (records.size !== result.meta.total) throw new Error(`Catalog changed while reading ${resource}`)
      return [...records.values()]
    }
  }
}

/** Converts the API's integer VND representation without accepting missing or invalid prices. */
function parsePrice(value: string): number {
  const amount = Number(value)
  if (typeof value !== 'string' || !/^\d+$/.test(value) || !Number.isSafeInteger(amount)) {
    throw new Error('Invalid VND price')
  }
  return amount
}

/** Maps public category, brand, product, and media fields into the existing storefront layout. */
export async function loadCatalog(signal: AbortSignal): Promise<CatalogSnapshot> {
  const [apiCategories, apiBrands, apiProducts] = await Promise.all([
    fetchCollection<ApiCategory>('categories', signal),
    fetchCollection<ApiBrand>('brands', signal),
    fetchCollection<ApiProduct>('products', signal),
  ])

  const categoriesById = new Map(apiCategories.map((category) => {
    const layout = categoryLayout.get(category.slug as CategoryId)
    const entry: CategoryMeta = {
      id: category.slug as CategoryId,
      name: category.name,
      shortName: category.name,
      group: layout?.group ?? 'pc-parts',
      description: category.description ?? layout?.description ?? '',
      route: layout?.route ?? `/tim-kiem?category=${encodeURIComponent(category.slug)}`,
    }
    return [category.id, entry] as const
  }))
  const brands = new Map(apiBrands.map((brand) => [brand.id, brand.name]))

  const products = apiProducts.map((product): Product => {
    const category = categoriesById.get(product.categoryId)
    const brand = brands.get(product.brandId)
    if (!category || !brand) throw new Error(`Missing taxonomy for ${product.slug}`)

    const demo = demoBySku.get(product.sku)
    const price = parsePrice(product.price)
    const originalPrice = product.originalPrice === null ? undefined : parsePrice(product.originalPrice)
    const image = product.images.find((item) => item.isPrimary) ?? product.images[0]
    const specs = Object.fromEntries(product.specs.flatMap(({ label, unit, value }) =>
      value === null ? [] : [[label, unit ? `${value} ${unit}` : String(value)]],
    ))
    const tags: Product['tags'] = demo?.tags.filter((tag) => tag !== 'deal') ?? []
    if (originalPrice !== undefined && originalPrice > price) tags.push('deal')

    return {
      id: product.sku,
      dbId: product.id,
      slug: product.slug,
      name: product.name,
      brand,
      category: category.id,
      categoryName: category.name,
      categoryGroup: category.group,
      needs: demo?.needs ?? [],
      shortSpec: product.shortSpecs ?? '',
      specs: product.specs.length ? specs : demo?.specs ?? {},
      price,
      originalPrice,
      rating: demo?.rating ?? 0,
      reviewCount: demo?.reviewCount ?? 0,
      stockStatus: product.inStock ? 'Còn hàng' : 'Hết hàng',
      tags,
      dealCampaign: demo?.dealCampaign,
      dealExpiry: demo?.dealExpiry,
      image: image?.urlMedium ?? '',
      imageLarge: image?.urlLarge,
      description: product.description ?? '',
      warrantyPlaceholder: demo?.warrantyPlaceholder ?? 'Liên hệ cửa hàng để biết chính sách bảo hành.',
    }
  })

  return { products, categories: [...categoriesById.values()] }
}
