import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Check,
  ChevronDown,
  FilterX,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import {
  NEEDS,
  type NeedId,
  type Product,
} from '../data/products'
import { ProductCard } from '../components/ProductCard'
import { useCatalog } from '../hooks/useCatalog'

interface CatalogPageProps {
  mode: 'pc-parts' | 'laptop-accessories' | 'search'
}

type SortOption = 'relevant' | 'price-asc' | 'price-desc' | 'popular'
type PriceRange = 'all' | 'under-3m' | '3m-10m' | '10m-25m' | 'over-25m'

const PRICE_OPTIONS: { id: PriceRange; label: string }[] = [
  { id: 'all', label: 'Mọi mức giá' },
  { id: 'under-3m', label: 'Dưới 3 triệu' },
  { id: '3m-10m', label: '3 triệu – 10 triệu' },
  { id: '10m-25m', label: '10 triệu – 25 triệu' },
  { id: 'over-25m', label: 'Trên 25 triệu' },
]

function matchesPriceRange(price: number, range: PriceRange): boolean {
  if (range === 'under-3m') return price < 3000000
  if (range === '3m-10m') return price >= 3000000 && price <= 10000000
  if (range === '10m-25m') return price > 10000000 && price <= 25000000
  if (range === 'over-25m') return price > 25000000
  return true
}

/** Renders catalog cards in batches while filters operate on every loaded product. */
function CatalogGrid({ products }: { products: Product[] }) {
  const [visibleCount, setVisibleCount] = useState(24)

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {products.slice(0, visibleCount).map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
      {visibleCount < products.length && (
        <div className="mt-6 text-center">
          <button type="button" onClick={() => setVisibleCount((count) => count + 24)} className="rounded-lg bg-jt-navy px-5 py-2.5 text-sm font-semibold text-white">
            Xem thêm sản phẩm
          </button>
        </div>
      )}
    </>
  )
}

export function CatalogPage({ mode }: CatalogPageProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const { snapshot: { products, categories } } = useCatalog()

  const initialCat = searchParams.get('category') ?? 'all'
  const initialNeed = (searchParams.get('need') as NeedId | null) ?? 'all'
  const initialGroup = searchParams.get('group')
  const initialQuery = searchParams.get('q') ?? ''

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCat)
  const [selectedNeed, setSelectedNeed] = useState<string>(initialNeed)
  const [selectedBrand, setSelectedBrand] = useState<string>('all')
  const [priceRange, setPriceRange] = useState<PriceRange>('all')
  const [specKeyword, setSpecKeyword] = useState<string>(initialQuery)
  const [sortBy, setSortBy] = useState<SortOption>('relevant')
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const [openGroups, setOpenGroups] = useState({
    keyword: true,
    category: true,
    brand: true,
    need: true,
    price: true,
  })

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') ?? 'all')
    setSelectedNeed((searchParams.get('need') as NeedId | null) ?? 'all')
    setSpecKeyword(searchParams.get('q') ?? '')
  }, [searchParams])

  useEffect(() => {
    if (!mobileFiltersOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileFiltersOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileFiltersOpen])

  const baseProducts = useMemo(() => {
    if (mode === 'pc-parts') {
      return products.filter((p) => p.categoryGroup === 'pc-parts')
    }
    if (mode === 'laptop-accessories') {
      if (initialGroup === 'smart-devices') {
        return products.filter((p) => p.categoryGroup === 'smart-devices')
      }
      return products.filter(
        (p) =>
          p.categoryGroup === 'laptop-accessories' ||
          p.categoryGroup === 'smart-devices'
      )
    }
    return products
  }, [mode, initialGroup, products])

  const availableCategories = useMemo(() => {
    const ids = new Set(baseProducts.map((p) => p.category))
    return categories.filter((c) => ids.has(c.id))
  }, [baseProducts, categories])

  const categoryScopedProducts = useMemo(() => {
    if (selectedCategory === 'all') return baseProducts
    return baseProducts.filter((p) => p.category === selectedCategory)
  }, [baseProducts, selectedCategory])

  const availableBrands = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of categoryScopedProducts) {
      counts.set(p.brand, (counts.get(p.brand) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([brand, count]) => ({ brand, count }))
  }, [categoryScopedProducts])

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of baseProducts) {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1)
    }
    return counts
  }, [baseProducts])

  const needCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of categoryScopedProducts) {
      for (const n of p.needs) {
        counts.set(n, (counts.get(n) ?? 0) + 1)
      }
    }
    return counts
  }, [categoryScopedProducts])

  const priceCounts = useMemo(() => {
    const counts = new Map<PriceRange, number>()
    for (const opt of PRICE_OPTIONS) {
      counts.set(
        opt.id,
        categoryScopedProducts.filter((p) => matchesPriceRange(p.price, opt.id)).length
      )
    }
    return counts
  }, [categoryScopedProducts])

  // Chip lọc nhanh cho CPU (lấy trực tiếp từ Socket trong specs hiện có)
  const cpuSocketChips = useMemo(() => {
    if (selectedCategory !== 'cpu') return []
    const sockets = new Set<string>()
    for (const p of baseProducts) {
      if (p.category === 'cpu' && p.specs.Socket) {
        sockets.add(p.specs.Socket)
      }
    }
    return Array.from(sockets)
  }, [baseProducts, selectedCategory])

  const filteredProducts = useMemo(() => {
    const kw = specKeyword.trim().toLowerCase()
    const list = baseProducts.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false
      if (selectedNeed !== 'all' && !p.needs.includes(selectedNeed as NeedId)) return false
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false
      if (!matchesPriceRange(p.price, priceRange)) return false

      if (kw) {
        const specValues = Object.values(p.specs).join(' ').toLowerCase()
        const match =
          p.name.toLowerCase().includes(kw) ||
          p.brand.toLowerCase().includes(kw) ||
          p.shortSpec.toLowerCase().includes(kw) ||
          specValues.includes(kw)
        if (!match) return false
      }

      return true
    })

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price)
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price)
    }
    if (sortBy === 'popular') {
      return [...list].sort((a, b) => b.reviewCount - a.reviewCount)
    }
    return list
  }, [baseProducts, selectedCategory, selectedNeed, selectedBrand, priceRange, specKeyword, sortBy])

  function syncUrlParams(next: { category?: string; need?: string; q?: string }) {
    const params = new URLSearchParams(searchParams)
    if (next.category !== undefined) {
      if (next.category === 'all') params.delete('category')
      else params.set('category', next.category)
    }
    if (next.need !== undefined) {
      if (next.need === 'all') params.delete('need')
      else params.set('need', next.need)
    }
    if (next.q !== undefined) {
      if (!next.q.trim()) params.delete('q')
      else params.set('q', next.q.trim())
    }
    setSearchParams(params, { replace: true })
  }

  function handleCategoryChange(nextCategory: string) {
    setSelectedCategory(nextCategory)
    setSelectedBrand('all')
    syncUrlParams({ category: nextCategory })
  }

  function handleNeedChange(nextNeed: string) {
    setSelectedNeed(nextNeed)
    syncUrlParams({ need: nextNeed })
  }

  function handleKeywordChange(value: string) {
    setSpecKeyword(value)
    syncUrlParams({ q: value })
  }

  function resetFilters() {
    setSelectedCategory('all')
    setSelectedNeed('all')
    setSelectedBrand('all')
    setPriceRange('all')
    setSpecKeyword('')
    setSortBy('relevant')
    setSearchParams({}, { replace: true })
  }

  function toggleGroup(key: keyof typeof openGroups) {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const activeCategoryMeta =
    selectedCategory !== 'all'
      ? categories.find((c) => c.id === selectedCategory)
      : undefined

  const baseGroupTitle =
    mode === 'pc-parts'
      ? 'Linh kiện PC'
      : mode === 'laptop-accessories'
        ? initialGroup === 'smart-devices'
          ? 'Thiết bị thông minh'
          : 'Laptop & Phụ kiện'
        : 'Tìm kiếm sản phẩm'

  const pageTitle = activeCategoryMeta ? activeCategoryMeta.name : baseGroupTitle

  const pageSubtitle = activeCategoryMeta
    ? activeCategoryMeta.description
    : mode === 'pc-parts'
      ? 'Lọc theo loại linh kiện, thương hiệu, mức giá mẫu và thông số (CPU, GPU, DDR5, LGA1700, AM5...).'
      : mode === 'laptop-accessories'
        ? 'Lọc theo nhu cầu học tập/làm việc từ xa, thương hiệu, mức giá mẫu và thông số kỹ thuật.'
        : 'Tìm kiếm trên toàn bộ danh mục sản phẩm mẫu tại JATech.'

  const activeFilterCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (selectedNeed !== 'all' ? 1 : 0) +
    (selectedBrand !== 'all' ? 1 : 0) +
    (priceRange !== 'all' ? 1 : 0) +
    (specKeyword.trim() ? 1 : 0)

  const activeChips: { key: string; label: string; onClear: () => void }[] = []
  if (activeCategoryMeta) {
    activeChips.push({
      key: 'category',
      label: `Danh mục: ${activeCategoryMeta.shortName}`,
      onClear: () => handleCategoryChange('all'),
    })
  }
  if (selectedBrand !== 'all') {
    activeChips.push({
      key: 'brand',
      label: `Hãng: ${selectedBrand}`,
      onClear: () => setSelectedBrand('all'),
    })
  }
  if (selectedNeed !== 'all') {
    const needMeta = NEEDS.find((n) => n.id === selectedNeed)
    activeChips.push({
      key: 'need',
      label: `Nhu cầu: ${needMeta?.title ?? selectedNeed}`,
      onClear: () => handleNeedChange('all'),
    })
  }
  if (priceRange !== 'all') {
    const priceMeta = PRICE_OPTIONS.find((p) => p.id === priceRange)
    activeChips.push({
      key: 'price',
      label: `Giá: ${priceMeta?.label ?? priceRange}`,
      onClear: () => setPriceRange('all'),
    })
  }
  if (specKeyword.trim()) {
    activeChips.push({
      key: 'keyword',
      label: `Từ khóa: "${specKeyword.trim()}"`,
      onClear: () => handleKeywordChange(''),
    })
  }

  const filterSidebarContent = (
    <div className="divide-y divide-jt-slate/35">
      {/* Từ khóa / thông số */}
      <div className="py-3.5 first:pt-0">
        <button
          type="button"
          aria-expanded={openGroups.keyword}
          onClick={() => toggleGroup('keyword')}
          className="flex w-full items-center justify-between text-left text-sm font-bold text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-navy"
        >
          <span>Từ khóa &amp; thông số</span>
          <ChevronDown
            className={`h-4 w-4 text-jt-slate transition-transform motion-reduce:transition-none ${openGroups.keyword ? 'rotate-180' : ''
              }`}
            aria-hidden="true"
          />
        </button>
        {openGroups.keyword && (
          <div className="mt-3">
            <label htmlFor="filter-spec" className="sr-only">
              Lọc theo thông số hoặc từ khóa
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-jt-slate/70"
                aria-hidden="true"
              />
              <input
                id="filter-spec"
                type="text"
                value={specKeyword}
                onChange={(e) => handleKeywordChange(e.target.value)}
                placeholder="VD: LGA1700, AM5, DDR5..."
                className="h-9 w-full rounded-lg border border-jt-slate/35 bg-white pl-9 pr-8 text-xs text-black placeholder:text-jt-slate/70 focus:border-jt-navy focus:bg-white focus:outline-none"
              />
              {specKeyword && (
                <button
                  type="button"
                  onClick={() => handleKeywordChange('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2 top-2 rounded p-0.5 text-jt-slate/70 hover:text-black"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Loại sản phẩm */}
      <div className="py-3.5">
        <button
          type="button"
          aria-expanded={openGroups.category}
          onClick={() => toggleGroup('category')}
          className="flex w-full items-center justify-between text-left text-sm font-bold text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-navy"
        >
          <span>Loại sản phẩm</span>
          <ChevronDown
            className={`h-4 w-4 text-jt-slate transition-transform motion-reduce:transition-none ${openGroups.category ? 'rotate-180' : ''
              }`}
            aria-hidden="true"
          />
        </button>
        {openGroups.category && (
          <div className="mt-2.5 space-y-1.5" role="radiogroup" aria-label="Loại sản phẩm">
            <button
              type="button"
              role="radio"
              aria-checked={selectedCategory === 'all'}
              onClick={() => handleCategoryChange('all')}
              className="flex w-full items-center justify-between rounded-md px-1 py-1 text-left text-xs transition-colors hover:bg-jt-sand/15 focus-visible:outline-2 focus-visible:outline-jt-navy"
            >
              <span className="flex items-center gap-2 font-medium text-black">
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${selectedCategory === 'all'
                    ? 'border-jt-burgundy bg-jt-burgundy text-white'
                    : 'border-jt-slate/35 bg-white'
                    }`}
                >
                  {selectedCategory === 'all' && <Check className="h-3 w-3 stroke-[3]" />}
                </span>
                Tất cả loại
              </span>
              <span className="text-[11px] text-jt-slate/70 tabular-nums">{baseProducts.length}</span>
            </button>
            {availableCategories.map((c) => {
              const checked = selectedCategory === c.id
              const count = categoryCounts.get(c.id) ?? 0
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  onClick={() => handleCategoryChange(c.id)}
                  className="flex w-full items-center justify-between rounded-md px-1 py-1 text-left text-xs transition-colors hover:bg-jt-sand/15 focus-visible:outline-2 focus-visible:outline-jt-navy"
                >
                  <span className="flex items-center gap-2 font-medium text-black">
                    <span
                      aria-hidden="true"
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${checked
                        ? 'border-jt-burgundy bg-jt-burgundy text-white'
                        : 'border-jt-slate/35 bg-white'
                        }`}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span className="truncate">{c.shortName}</span>
                  </span>
                  <span className="text-[11px] text-jt-slate/70 tabular-nums">{count}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Thương hiệu */}
      <div className="py-3.5">
        <button
          type="button"
          aria-expanded={openGroups.brand}
          onClick={() => toggleGroup('brand')}
          className="flex w-full items-center justify-between text-left text-sm font-bold text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-navy"
        >
          <span>Thương hiệu</span>
          <ChevronDown
            className={`h-4 w-4 text-jt-slate transition-transform motion-reduce:transition-none ${openGroups.brand ? 'rotate-180' : ''
              }`}
            aria-hidden="true"
          />
        </button>
        {openGroups.brand && (
          <div className="mt-2.5 max-h-56 space-y-1.5 overflow-y-auto pr-1" role="radiogroup" aria-label="Thương hiệu">
            <button
              type="button"
              role="radio"
              aria-checked={selectedBrand === 'all'}
              onClick={() => setSelectedBrand('all')}
              className="flex w-full items-center justify-between rounded-md px-1 py-1 text-left text-xs transition-colors hover:bg-jt-sand/15 focus-visible:outline-2 focus-visible:outline-jt-navy"
            >
              <span className="flex items-center gap-2 font-medium text-black">
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${selectedBrand === 'all'
                    ? 'border-jt-burgundy bg-jt-burgundy text-white'
                    : 'border-jt-slate/35 bg-white'
                    }`}
                >
                  {selectedBrand === 'all' && <Check className="h-3 w-3 stroke-[3]" />}
                </span>
                Tất cả hãng
              </span>
              <span className="text-[11px] text-jt-slate/70 tabular-nums">
                {categoryScopedProducts.length}
              </span>
            </button>
            {availableBrands.map(({ brand, count }) => {
              const checked = selectedBrand === brand
              return (
                <button
                  key={brand}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  onClick={() => setSelectedBrand(brand)}
                  className="flex w-full items-center justify-between rounded-md px-1 py-1 text-left text-xs transition-colors hover:bg-jt-sand/15 focus-visible:outline-2 focus-visible:outline-jt-navy"
                >
                  <span className="flex items-center gap-2 font-medium text-black">
                    <span
                      aria-hidden="true"
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${checked
                        ? 'border-jt-burgundy bg-jt-burgundy text-white'
                        : 'border-jt-slate/35 bg-white'
                        }`}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span className="truncate">{brand}</span>
                  </span>
                  <span className="text-[11px] text-jt-slate/70 tabular-nums">{count}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Khoảng giá (Mẫu) */}
      <div className="py-3.5">
        <button
          type="button"
          aria-expanded={openGroups.price}
          onClick={() => toggleGroup('price')}
          className="flex w-full items-center justify-between text-left text-sm font-bold text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-navy"
        >
          <span>Khoảng giá (Mẫu)</span>
          <ChevronDown
            className={`h-4 w-4 text-jt-slate transition-transform motion-reduce:transition-none ${openGroups.price ? 'rotate-180' : ''
              }`}
            aria-hidden="true"
          />
        </button>
        {openGroups.price && (
          <div className="mt-2.5 space-y-1.5" role="radiogroup" aria-label="Khoảng giá">
            {PRICE_OPTIONS.map((opt) => {
              const checked = priceRange === opt.id
              const count = priceCounts.get(opt.id) ?? 0
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  onClick={() => setPriceRange(opt.id)}
                  className="flex w-full items-center justify-between rounded-md px-1 py-1 text-left text-xs transition-colors hover:bg-jt-sand/15 focus-visible:outline-2 focus-visible:outline-jt-navy"
                >
                  <span className="flex items-center gap-2 font-medium text-black">
                    <span
                      aria-hidden="true"
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${checked
                        ? 'border-jt-burgundy bg-jt-burgundy text-white'
                        : 'border-jt-slate/35 bg-white'
                        }`}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    {opt.label}
                  </span>
                  <span className="text-[11px] text-jt-slate/70 tabular-nums">{count}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Nhu cầu sử dụng */}
      <div className="py-3.5 last:pb-0">
        <button
          type="button"
          aria-expanded={openGroups.need}
          onClick={() => toggleGroup('need')}
          className="flex w-full items-center justify-between text-left text-sm font-bold text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-navy"
        >
          <span>Nhu cầu sử dụng</span>
          <ChevronDown
            className={`h-4 w-4 text-jt-slate transition-transform motion-reduce:transition-none ${openGroups.need ? 'rotate-180' : ''
              }`}
            aria-hidden="true"
          />
        </button>
        {openGroups.need && (
          <div className="mt-2.5 space-y-1.5" role="radiogroup" aria-label="Nhu cầu sử dụng">
            <button
              type="button"
              role="radio"
              aria-checked={selectedNeed === 'all'}
              onClick={() => handleNeedChange('all')}
              className="flex w-full items-center justify-between rounded-md px-1 py-1 text-left text-xs transition-colors hover:bg-jt-sand/15 focus-visible:outline-2 focus-visible:outline-jt-navy"
            >
              <span className="flex items-center gap-2 font-medium text-black">
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${selectedNeed === 'all'
                    ? 'border-jt-burgundy bg-jt-burgundy text-white'
                    : 'border-jt-slate/35 bg-white'
                    }`}
                >
                  {selectedNeed === 'all' && <Check className="h-3 w-3 stroke-[3]" />}
                </span>
                Tất cả nhu cầu
              </span>
            </button>
            {NEEDS.map((n) => {
              const checked = selectedNeed === n.id
              const count = needCounts.get(n.id) ?? 0
              return (
                <button
                  key={n.id}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  onClick={() => handleNeedChange(n.id)}
                  className="flex w-full items-center justify-between rounded-md px-1 py-1 text-left text-xs transition-colors hover:bg-jt-sand/15 focus-visible:outline-2 focus-visible:outline-jt-navy"
                >
                  <span className="flex items-center gap-2 font-medium text-black">
                    <span
                      aria-hidden="true"
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${checked
                        ? 'border-jt-burgundy bg-jt-burgundy text-white'
                        : 'border-jt-slate/35 bg-white'
                        }`}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span className="truncate">{n.title}</span>
                  </span>
                  <span className="text-[11px] text-jt-slate/70 tabular-nums">{count}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
      {/* 1. Phần đầu danh mục */}
      <div className="border-b border-jt-slate/25 pb-5">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-jt-slate">
          <Link to="/" className="hover:text-black">
            Trang chủ
          </Link>
          <span aria-hidden="true">/</span>
          {activeCategoryMeta ? (
            <>
              <button
                type="button"
                onClick={() => handleCategoryChange('all')}
                className="hover:text-black"
              >
                {baseGroupTitle}
              </button>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-black">{activeCategoryMeta.shortName}</span>
            </>
          ) : (
            <span className="font-semibold text-black">{baseGroupTitle}</span>
          )}
        </nav>

        <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-black sm:text-3xl">
          {pageTitle}
        </h1>
        <p className="mt-1 text-sm text-jt-slate">{pageSubtitle}</p>

        {/* Dải chip liên kết nhanh */}
        <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Chọn nhanh danh mục">
          <button
            type="button"
            onClick={() => handleCategoryChange('all')}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-navy ${selectedCategory === 'all'
              ? 'border-jt-burgundy bg-jt-burgundy text-white'
              : 'border-jt-slate/25 bg-white text-black hover:border-jt-terracotta hover:text-black'
              }`}
          >
            Tất cả ({baseProducts.length})
          </button>
          {availableCategories.map((c) => {
            const active = selectedCategory === c.id
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleCategoryChange(c.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-navy ${active
                  ? 'border-jt-burgundy bg-jt-burgundy text-white'
                  : 'border-jt-slate/25 bg-white text-black hover:border-jt-terracotta hover:text-black'
                  }`}
              >
                {c.shortName} ({categoryCounts.get(c.id) ?? 0})
              </button>
            )
          })}
        </div>

        {/* Chip lọc nhanh riêng cho CPU (Hãng + Socket từ dữ liệu hiện có) */}
        {selectedCategory === 'cpu' && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5" aria-label="Lọc nhanh CPU theo hãng và socket">
            <span className="mr-1 text-xs font-medium text-jt-slate">Lọc nhanh CPU:</span>
            {availableBrands.map(({ brand }) => (
              <button
                key={brand}
                type="button"
                onClick={() => setSelectedBrand(selectedBrand === brand ? 'all' : brand)}
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${selectedBrand === brand
                  ? 'border-jt-burgundy bg-jt-burgundy text-white'
                  : 'border-jt-slate/25 bg-jt-sand/15 text-black hover:border-jt-burgundy hover:text-black'
                  }`}
              >
                {brand}
              </button>
            ))}
            {cpuSocketChips.map((socket) => {
              const active = specKeyword.trim().toLowerCase() === socket.toLowerCase()
              return (
                <button
                  key={socket}
                  type="button"
                  onClick={() => handleKeywordChange(active ? '' : socket)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${active
                    ? 'border-jt-burgundy bg-jt-burgundy text-white'
                    : 'border-jt-slate/25 bg-jt-sand/15 text-black hover:border-jt-burgundy hover:text-black'
                    }`}
                >
                  Socket {socket}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* 2. Panel bộ lọc bên trái (Desktop) */}
        <aside className="hidden lg:col-span-3 lg:block" aria-label="Bộ lọc tìm kiếm">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto overflow-hidden rounded-xl border border-jt-sand bg-jt-sand-pastel">
            <div className="flex items-center justify-between border-b border-jt-sand bg-jt-sand-soft px-4 py-3 text-black">
              <h2 className="inline-flex items-center gap-2 font-display text-sm font-bold text-black">
                <SlidersHorizontal className="h-4 w-4 text-black" aria-hidden="true" />
                Bộ lọc tìm kiếm
              </h2>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-black hover:underline"
                >
                  <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
                  Xóa tất cả
                </button>
              )}
            </div>

            <div className="px-4 py-1">{filterSidebarContent}</div>
          </div>
        </aside>

        {/* 3. Thanh kết quả & Lưới sản phẩm bên phải */}
        <div className="lg:col-span-9">
          <div className="mb-4 rounded-xl border border-jt-sand bg-jt-sand-pastel px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-jt-slate/35 bg-jt-sand/15 px-3 py-1.5 text-xs font-semibold text-black hover:border-jt-navy lg:hidden"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-black" aria-hidden="true" />
                  Bộ lọc
                  {activeFilterCount > 0 && (
                    <span className="rounded-full bg-jt-burgundy px-1.5 py-0.2 text-[10px] font-bold text-white tabular-nums">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
                <p className="text-sm text-black">
                  Hiển thị{' '}
                  <span className="font-bold text-black tabular-nums">
                    {filteredProducts.length}
                  </span>{' '}
                  sản phẩm mẫu
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="sort-select" className="text-xs font-medium text-jt-slate">
                  Sắp xếp:
                </label>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="h-9 rounded-lg border border-jt-slate/35 bg-white px-2.5 text-xs font-medium text-black focus:border-jt-navy focus:outline-none"
                >
                  <option value="relevant">Liên quan</option>
                  <option value="popular">Độ phổ biến</option>
                  <option value="price-asc">Giá thấp đến cao</option>
                  <option value="price-desc">Giá cao đến thấp</option>
                </select>
              </div>
            </div>

            {activeChips.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-jt-slate/10 pt-2.5">
                <span className="text-[11px] font-medium text-jt-slate">Đang lọc:</span>
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.onClear}
                    className="inline-flex items-center gap-1 rounded-full border border-jt-navy/30 bg-jt-navy/5 px-2.5 py-0.5 text-xs font-medium text-black hover:bg-jt-navy/10"
                  >
                    <span>{chip.label}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={resetFilters}
                  className="ml-1 text-xs font-semibold text-black hover:underline"
                >
                  Xóa tất cả
                </button>
              </div>
            )}
          </div>

          {filteredProducts.length > 0 ? (
            <CatalogGrid
              key={JSON.stringify([mode, initialGroup, selectedCategory, selectedNeed, selectedBrand, priceRange, specKeyword, sortBy])}
              products={filteredProducts}
            />
          ) : (
            <div className="rounded-2xl border border-jt-slate/25 bg-white px-6 py-14 text-center">
              <p className="font-display text-lg font-bold text-black">
                Không có sản phẩm mẫu phù hợp
              </p>
              <p className="mt-1.5 text-sm text-jt-slate">
                Thử thay đổi từ khóa thông số, mức giá hoặc đặt lại bộ lọc để xem các sản phẩm khác.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-jt-burgundy px-5 py-2.5 text-sm font-semibold text-white hover:bg-jt-terracotta"
              >
                <FilterX className="h-4 w-4" aria-hidden="true" />
                Xóa bộ lọc
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Bộ lọc sản phẩm"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileFiltersOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-full max-w-xs flex-col bg-jt-sand-pastel shadow-xl">
            <div className="flex items-center justify-between border-b border-jt-sand bg-jt-sand-soft px-4 py-3.5">
              <h2 className="inline-flex items-center gap-2 font-display text-base font-bold text-black">
                <SlidersHorizontal className="h-4 w-4 text-black" aria-hidden="true" />
                Bộ lọc tìm kiếm
              </h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Đóng bộ lọc"
                className="rounded-lg p-1.5 text-jt-slate hover:bg-jt-slate/10 hover:text-black"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-2">{filterSidebarContent}</div>

            <div className="flex items-center gap-2 border-t border-jt-slate/25 px-4 py-3">
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-jt-slate/35 px-4 text-xs font-semibold text-black hover:bg-jt-sand/15"
              >
                Đặt lại
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-jt-burgundy px-4 text-xs font-semibold text-white hover:bg-jt-terracotta"
              >
                Xem {filteredProducts.length} kết quả
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
