import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Check,
  ChevronDown,
  ChevronUp,
  FilterX,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import {
  CATEGORIES,
  NEEDS,
  PRODUCTS,
  type CategoryId,
  type NeedId,
} from '../data/products'
import { buildCatalogGuide } from '../data/catalogGuides'
import { useCatalog } from '../hooks/useCatalog'
import { ProductCard } from '../components/ProductCard'

interface CatalogPageProps {
  mode: 'pc-parts' | 'laptop-accessories' | 'search'
}

type SortOption = 'relevant' | 'price-asc' | 'price-desc' | 'popular'

const CATEGORY_SPEC_PRIORITY: Record<string, string[]> = {
  laptop: ['CPU', 'GPU', 'RAM', 'SSD', 'Màn hình', 'Trọng lượng'],
  cpu: ['Socket', 'Số nhân / luồng', 'Số nhân', 'Xung nhịp', 'TDP', 'Bộ nhớ đệm'],
  gpu: ['VRAM', 'Bộ nhớ', 'Nguồn đề xuất', 'Khuyến nghị nguồn', 'Cổng xuất hình'],
  mainboard: ['Socket', 'Chipset', 'Chuẩn RAM', 'RAM', 'Kích thước', 'Form'],
  ram: ['Chuẩn RAM', 'Chuẩn', 'Dung lượng', 'Bus', 'Tốc độ'],
  storage: ['Dung lượng', 'Chuẩn', 'Chuẩn giao tiếp', 'Form', 'Tốc độ đọc'],
  'psu-case-cooling': ['Công suất', 'Chuẩn hiệu suất', 'Chuẩn', 'Loại tản', 'Hỗ trợ Mainboard'],
  monitor: ['Kích thước', 'Độ phân giải', 'Tần số quét', 'Tấm nền'],
  peripherals: ['Kết nối', 'Cảm biến', 'DPI', 'Layout', 'Switch'],
  'pc-gaming': ['CPU', 'GPU', 'RAM', 'SSD'],
  smartwatch: ['Màn hình', 'Thời lượng pin', 'Pin', 'Kháng nước', 'Kết nối'],
  smartglasses: ['Hiển thị', 'Âm thanh', 'Kết nối', 'Trọng lượng'],
}

const CATEGORY_KEYWORD_PLACEHOLDER: Record<string, string> = {
  laptop: 'VD: RTX 4060, Core i7, 16GB, OLED...',
  cpu: 'VD: LGA1700, AM5, X3D, 65W...',
  gpu: 'VD: RTX 4070, 12GB, DLSS 3...',
  mainboard: 'VD: B760, Z790, AM5, WiFi...',
  ram: 'VD: DDR5, 6000MHz, 32GB, RGB...',
  storage: 'VD: NVMe, Gen4, 1TB, 2TB...',
  'psu-case-cooling': 'VD: 750W, 80 Plus Gold, AIO 360...',
  monitor: 'VD: 27 inch, 180Hz, IPS, OLED...',
  peripherals: 'VD: Wireless, Hotswap, 8K, Silent...',
  'pc-gaming': 'VD: RTX 4060, Ryzen 5, 16GB...',
  smartwatch: 'VD: AMOLED, GPS, 5ATM...',
  smartglasses: 'VD: Micro-OLED, AI, Bluetooth...',
}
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

const PAGE_SIZE = 25

function getPageNumbers(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const pages: (number | 'ellipsis')[] = [1]
  if (current > 3) pages.push('ellipsis')
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let i = start; i <= end; i += 1) {
    pages.push(i)
  }
  if (current < total - 2) pages.push('ellipsis')
  pages.push(total)
  return pages
}

export function CatalogPage({ mode }: CatalogPageProps) {
  const { snapshot: { products: apiProducts } } = useCatalog()
  const catalogProducts = apiProducts.length > 0 ? apiProducts : PRODUCTS
  const [searchParams, setSearchParams] = useSearchParams()

  const initialCat = (searchParams.get('category') as CategoryId | null) ?? 'all'
  const initialNeed = (searchParams.get('need') as NeedId | null) ?? 'all'
  const initialGroup = searchParams.get('group')
  const initialQuery = searchParams.get('q') ?? ''

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCat)
  const [selectedNeed, setSelectedNeed] = useState<string>(initialNeed)
  const [selectedBrand, setSelectedBrand] = useState<string>('all')
  const [priceRange, setPriceRange] = useState<PriceRange>('all')
  const [customPrice, setCustomPrice] = useState<[number, number] | null>(null)
  const [selectedSpecs, setSelectedSpecs] = useState<Record<string, string>>({})
  const [expandedLists, setExpandedLists] = useState<Record<string, boolean>>({})
  const [specKeyword, setSpecKeyword] = useState<string>(initialQuery)
  const [sortBy, setSortBy] = useState<SortOption>('relevant')
  const [currentPage, setCurrentPage] = useState<number>(1)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [guideExpanded, setGuideExpanded] = useState(false)
  const guideSectionRef = useRef<HTMLElement>(null)

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    keyword: true,
    category: true,
    brand: true,
    need: true,
    price: true,
  })

  useEffect(() => {
    setSelectedCategory((searchParams.get('category') as CategoryId | null) ?? 'all')
    setSelectedNeed((searchParams.get('need') as NeedId | null) ?? 'all')
    setSpecKeyword(searchParams.get('q') ?? '')
    setCurrentPage(1)
    setGuideExpanded(false)
  }, [searchParams])

  useEffect(() => {
    const onResetPage = () => {
      setCurrentPage(1)
      setGuideExpanded(false)
    }
    window.addEventListener('jatech:reset-page', onResetPage)
    return () => window.removeEventListener('jatech:reset-page', onResetPage)
  }, [])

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
      return catalogProducts.filter((p) => p.categoryGroup === 'pc-parts')
    }
    if (mode === 'laptop-accessories') {
      if (initialGroup === 'smart-devices') {
        return catalogProducts.filter((p) => p.categoryGroup === 'smart-devices')
      }
      return catalogProducts.filter(
        (p) =>
          p.categoryGroup === 'laptop-accessories' ||
          p.categoryGroup === 'smart-devices'
      )
    }
    return catalogProducts
  }, [catalogProducts, mode, initialGroup])

  const categoryScopedProducts = useMemo(() => {
    const kw = specKeyword.trim().toLowerCase()
    return baseProducts.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false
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
  }, [baseProducts, selectedCategory, specKeyword])

  const availableBrands = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of categoryScopedProducts) {
      counts.set(p.brand, (counts.get(p.brand) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([brand, count]) => ({ brand, count }))
  }, [categoryScopedProducts])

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

  const priceBounds = useMemo(() => {
    if (categoryScopedProducts.length === 0) return { min: 0, max: 100000000 }
    let min = Infinity
    let max = 0
    for (const p of categoryScopedProducts) {
      if (p.price < min) min = p.price
      if (p.price > max) max = p.price
    }
    const minStep = Math.floor(min / 100000) * 100000
    const maxStep = Math.ceil(max / 100000) * 100000
    return { min: minStep, max: Math.max(maxStep, minStep + 100000) }
  }, [categoryScopedProducts])

  const activeMinPrice = customPrice ? customPrice[0] : priceBounds.min
  const activeMaxPrice = customPrice ? customPrice[1] : priceBounds.max

  // Nhóm lọc thông số kỹ thuật động theo dữ liệu thực tế và ưu tiên theo từng loại sản phẩm
  const dynamicSpecGroups = useMemo(() => {
    const keyMap = new Map<string, Map<string, number>>()
    for (const p of categoryScopedProducts) {
      for (const [rawKey, rawVal] of Object.entries(p.specs)) {
        const key = rawKey.trim()
        const val = rawVal.trim()
        if (!key || !val) continue
        if (!keyMap.has(key)) keyMap.set(key, new Map())
        const valMap = keyMap.get(key)!
        valMap.set(val, (valMap.get(val) ?? 0) + 1)
      }
    }

    const priorityList =
      selectedCategory !== 'all' ? (CATEGORY_SPEC_PRIORITY[selectedCategory] ?? []) : []

    return Array.from(keyMap.entries())
      .map(([key, valMap]) => {
        const total = Array.from(valMap.values()).reduce((a, b) => a + b, 0)
        const options = Array.from(valMap.entries())
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .map(([value, count]) => ({ value, count }))
        const prioIdx = priorityList.findIndex((p) => p.toLowerCase() === key.toLowerCase())
        return { key, total, options, prioIdx }
      })
      .filter((g) => g.options.length >= 2 && g.options.length <= 24 && g.total >= 2)
      .sort((a, b) => {
        if (a.prioIdx !== -1 && b.prioIdx !== -1) return a.prioIdx - b.prioIdx
        if (a.prioIdx !== -1) return -1
        if (b.prioIdx !== -1) return 1
        return b.total - a.total
      })
      .slice(0, 5)
  }, [categoryScopedProducts, selectedCategory])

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
    const activeSpecEntries = Object.entries(selectedSpecs).filter(([, v]) => v && v !== 'all')
    const list = baseProducts.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false
      if (selectedNeed !== 'all' && !p.needs.includes(selectedNeed as NeedId)) return false
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false
      if (customPrice) {
        if (p.price < customPrice[0] || p.price > customPrice[1]) return false
      } else if (!matchesPriceRange(p.price, priceRange)) {
        return false
      }

      for (const [specKey, specVal] of activeSpecEntries) {
        if (p.specs[specKey]?.trim() !== specVal) return false
      }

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
  }, [
    baseProducts,
    selectedCategory,
    selectedNeed,
    selectedBrand,
    priceRange,
    customPrice,
    selectedSpecs,
    specKeyword,
    sortBy,
  ])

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
    setSelectedSpecs({})
    setCustomPrice(null)
    setCurrentPage(1)
    setGuideExpanded(false)
    syncUrlParams({ category: nextCategory })
  }

  function handleNeedChange(nextNeed: string) {
    setSelectedNeed(nextNeed)
    setCurrentPage(1)
    syncUrlParams({ need: nextNeed })
  }

  function handleKeywordChange(value: string) {
    setSpecKeyword(value)
    setCurrentPage(1)
    setGuideExpanded(false)
    syncUrlParams({ q: value })
  }

  function resetFilters() {
    setSelectedCategory('all')
    setSelectedNeed('all')
    setSelectedBrand('all')
    setPriceRange('all')
    setCustomPrice(null)
    setSelectedSpecs({})
    setSpecKeyword('')
    setSortBy('relevant')
    setCurrentPage(1)
    setSearchParams({}, { replace: true })
  }

  function toggleGroup(key: string) {
    setOpenGroups((prev) => ({ ...prev, [key]: !(prev[key] ?? true) }))
  }

  const activeCategoryMeta =
    selectedCategory !== 'all'
      ? CATEGORIES.find((c) => c.id === selectedCategory)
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

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredProducts.slice(start, start + PAGE_SIZE)
  }, [filteredProducts, safePage])

  function handlePageChange(page: number) {
    const next = Math.max(1, Math.min(totalPages, page))
    setCurrentPage(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const guideContent = useMemo(
    () =>
      buildCatalogGuide({
        categoryId: selectedCategory,
        keyword: specKeyword,
        pageTitle,
        matchingProducts: filteredProducts,
      }),
    [selectedCategory, specKeyword, pageTitle, filteredProducts],
  )

  const pageSubtitle = activeCategoryMeta
    ? activeCategoryMeta.description
    : mode === 'pc-parts'
      ? 'Lọc theo loại linh kiện, thương hiệu, mức giá mẫu và thông số (CPU, GPU, DDR5, LGA1700, AM5...).'
      : mode === 'laptop-accessories'
        ? 'Lọc theo nhu cầu học tập/làm việc từ xa, thương hiệu, mức giá mẫu và thông số kỹ thuật.'
        : 'Tìm kiếm trên toàn bộ danh mục sản phẩm mẫu tại JATech.'

  const activeSpecCount = Object.values(selectedSpecs).filter((v) => v && v !== 'all').length

  const activeFilterCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (selectedNeed !== 'all' ? 1 : 0) +
    (selectedBrand !== 'all' ? 1 : 0) +
    (priceRange !== 'all' || customPrice !== null ? 1 : 0) +
    activeSpecCount +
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
  if (customPrice) {
    activeChips.push({
      key: 'custom-price',
      label: `Giá: ${(customPrice[0] / 1000).toLocaleString('vi-VN')}.000đ – ${(customPrice[1] / 1000).toLocaleString('vi-VN')}.000đ`,
      onClear: () => setCustomPrice(null),
    })
  } else if (priceRange !== 'all') {
    const priceMeta = PRICE_OPTIONS.find((p) => p.id === priceRange)
    activeChips.push({
      key: 'price',
      label: `Giá: ${priceMeta?.label ?? priceRange}`,
      onClear: () => setPriceRange('all'),
    })
  }
  for (const [specKey, specVal] of Object.entries(selectedSpecs)) {
    if (!specVal || specVal === 'all') continue
    activeChips.push({
      key: `spec-${specKey}`,
      label: `${specKey}: ${specVal}`,
      onClear: () =>
        setSelectedSpecs((prev) => {
          const next = { ...prev }
          delete next[specKey]
          return next
        }),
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
    <div className="divide-y divide-jt-slate/15">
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
                placeholder={
                  (selectedCategory !== 'all' && CATEGORY_KEYWORD_PLACEHOLDER[selectedCategory]) ||
                  'VD: RTX 4060, LGA1700, AM5, DDR5...'
                }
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

      {/* Khoảng giá (Mẫu + Nhập/kéo khoảng giá) */}
      <div className="py-3.5">
        <button
          type="button"
          aria-expanded={openGroups.price}
          onClick={() => toggleGroup('price')}
          className="flex w-full items-center justify-between text-left text-sm font-bold text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-navy"
        >
          <span>Khoảng giá</span>
          <ChevronDown
            className={`h-4 w-4 text-jt-slate transition-transform motion-reduce:transition-none ${openGroups.price ? 'rotate-180' : ''
              }`}
            aria-hidden="true"
          />
        </button>
        {openGroups.price && (
          <div className="mt-2.5">
            <div className="space-y-1.5" role="radiogroup" aria-label="Khoảng giá">
              {PRICE_OPTIONS.map((opt) => {
                const checked = !customPrice && priceRange === opt.id
                const count = priceCounts.get(opt.id) ?? 0
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    onClick={() => {
                      setCustomPrice(null)
                      setPriceRange(opt.id)
                    }}
                    className="flex w-full items-center justify-between rounded-md px-1 py-1 text-left text-xs transition-colors hover:bg-jt-slate/10 focus-visible:outline-2 focus-visible:outline-jt-navy"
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

            <p className="mt-3 text-[11px] font-medium text-jt-slate">
              Hoặc nhập khoảng giá phù hợp với bạn:
            </p>
            <div className="mt-2 flex items-center gap-1.5">
              <label className="flex h-8 flex-1 items-center rounded-md border border-jt-slate/30 bg-white px-2 focus-within:border-jt-navy">
                <input
                  type="number"
                  min={Math.round(priceBounds.min / 1000)}
                  max={Math.round(activeMaxPrice / 1000)}
                  step={100}
                  value={Math.round(activeMinPrice / 1000)}
                  onChange={(e) => {
                    const val = Math.max(priceBounds.min, (Number(e.target.value) || 0) * 1000)
                    setPriceRange('all')
                    setCustomPrice([Math.min(val, activeMaxPrice), activeMaxPrice])
                  }}
                  aria-label="Giá tối thiểu (nghìn đồng)"
                  className="w-full min-w-0 bg-transparent text-right text-xs font-medium text-black outline-none tabular-nums"
                />
                <span className="ml-0.5 shrink-0 text-[11px] text-jt-slate">.000đ</span>
              </label>
              <span className="text-xs font-semibold text-jt-slate">~</span>
              <label className="flex h-8 flex-1 items-center rounded-md border border-jt-slate/30 bg-white px-2 focus-within:border-jt-navy">
                <input
                  type="number"
                  min={Math.round(activeMinPrice / 1000)}
                  max={Math.round(priceBounds.max / 1000)}
                  step={100}
                  value={Math.round(activeMaxPrice / 1000)}
                  onChange={(e) => {
                    const val = Math.min(priceBounds.max, (Number(e.target.value) || 0) * 1000)
                    setPriceRange('all')
                    setCustomPrice([activeMinPrice, Math.max(val, activeMinPrice)])
                  }}
                  aria-label="Giá tối đa (nghìn đồng)"
                  className="w-full min-w-0 bg-transparent text-right text-xs font-medium text-black outline-none tabular-nums"
                />
                <span className="ml-0.5 shrink-0 text-[11px] text-jt-slate">.000đ</span>
              </label>
            </div>
            <div className="relative mt-2.5 h-5" aria-label="Thanh chọn khoảng giá">
              <div className="absolute left-0 right-0 top-[9px] h-1 rounded-full bg-jt-slate/20" />
              <div
                className="absolute top-[9px] h-1 rounded-full bg-jt-burgundy"
                style={{
                  left: `${((activeMinPrice - priceBounds.min) / (priceBounds.max - priceBounds.min)) * 100}%`,
                  right: `${100 - ((activeMaxPrice - priceBounds.min) / (priceBounds.max - priceBounds.min)) * 100}%`,
                }}
              />
              <input
                aria-label="Giá từ"
                type="range"
                min={priceBounds.min}
                max={priceBounds.max}
                step={100000}
                value={activeMinPrice}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  setPriceRange('all')
                  setCustomPrice([Math.min(v, activeMaxPrice - 100000), activeMaxPrice])
                }}
                className="pointer-events-none absolute inset-0 h-5 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-jt-burgundy [&::-webkit-slider-thumb]:bg-white"
              />
              <input
                aria-label="Giá đến"
                type="range"
                min={priceBounds.min}
                max={priceBounds.max}
                step={100000}
                value={activeMaxPrice}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  setPriceRange('all')
                  setCustomPrice([activeMinPrice, Math.max(v, activeMinPrice + 100000)])
                }}
                className="pointer-events-none absolute inset-0 h-5 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-jt-burgundy [&::-webkit-slider-thumb]:bg-white"
              />
            </div>
          </div>
        )}
      </div>

      {/* Bộ lọc thông số kỹ thuật động theo danh mục */}
      {dynamicSpecGroups.map((group) => {
        const isOpen = openGroups[`spec:${group.key}`] ?? true
        const isExpanded = expandedLists[`spec:${group.key}`] ?? false
        const visibleOptions = isExpanded ? group.options : group.options.slice(0, 6)
        const selectedVal = selectedSpecs[group.key] ?? 'all'

        return (
          <div key={group.key} className="py-3.5">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => toggleGroup(`spec:${group.key}`)}
              className="flex w-full items-center justify-between text-left text-sm font-bold text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-navy"
            >
              <span>{group.key}</span>
              <ChevronDown
                className={`h-4 w-4 text-jt-slate transition-transform motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''
                  }`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div className="mt-2.5 space-y-1.5" role="radiogroup" aria-label={group.key}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedVal === 'all'}
                  onClick={() =>
                    setSelectedSpecs((prev) => {
                      const next = { ...prev }
                      delete next[group.key]
                      return next
                    })
                  }
                  className="flex w-full items-center justify-between rounded-md px-1 py-1 text-left text-xs transition-colors hover:bg-jt-slate/10 focus-visible:outline-2 focus-visible:outline-jt-navy"
                >
                  <span className="flex items-center gap-2 font-medium text-black">
                    <span
                      aria-hidden="true"
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${selectedVal === 'all'
                        ? 'border-jt-burgundy bg-jt-burgundy text-white'
                        : 'border-jt-slate/35 bg-white'
                        }`}
                    >
                      {selectedVal === 'all' && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    Tất cả
                  </span>
                </button>
                {visibleOptions.map(({ value, count }) => {
                  const checked = selectedVal === value
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={checked}
                      onClick={() =>
                        setSelectedSpecs((prev) => ({
                          ...prev,
                          [group.key]: checked ? 'all' : value,
                        }))
                      }
                      className="flex w-full items-center justify-between gap-2 rounded-md px-1 py-1 text-left text-xs transition-colors hover:bg-jt-slate/10 focus-visible:outline-2 focus-visible:outline-jt-navy"
                    >
                      <span className="flex min-w-0 items-center gap-2 font-medium text-black">
                        <span
                          aria-hidden="true"
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${checked
                            ? 'border-jt-burgundy bg-jt-burgundy text-white'
                            : 'border-jt-slate/35 bg-white'
                            }`}
                        >
                          {checked && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <span className="truncate">{value}</span>
                      </span>
                      <span className="shrink-0 text-[11px] text-jt-slate/70 tabular-nums">{count}</span>
                    </button>
                  )
                })}
                {group.options.length > 6 && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedLists((prev) => ({
                        ...prev,
                        [`spec:${group.key}`]: !isExpanded,
                      }))
                    }
                    className="mt-1 px-1 text-xs font-semibold text-jt-navy hover:text-jt-burgundy"
                  >
                    {isExpanded ? 'Thu gọn' : `Xem thêm (${group.options.length - 6})`}
                  </button>
                )}
              </div>
            )}
          </div>
        )
      })}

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
            {NEEDS.filter((n) => (needCounts.get(n.id) ?? 0) > 0).map((n) => {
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
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto overflow-hidden rounded-xl border border-jt-slate/20 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-jt-slate/15 bg-white px-4 py-3 text-black">
              <h2 className="inline-flex items-center gap-2 font-display text-sm font-bold text-black">
                <SlidersHorizontal className="h-4 w-4 text-black" aria-hidden="true" />
                Bộ lọc tìm kiếm
              </h2>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-jt-burgundy hover:underline"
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
          <div className="mb-4 rounded-xl border border-jt-slate/20 bg-white px-4 py-3 shadow-xs">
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
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
                {paginatedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {totalPages > 1 && (
                <nav
                  aria-label="Phân trang sản phẩm"
                  className="mt-7 flex flex-wrap items-center justify-center gap-1.5"
                >
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => handlePageChange(safePage - 1)}
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-jt-slate/25 bg-white px-3.5 text-xs font-semibold text-black transition-colors hover:border-jt-burgundy hover:text-jt-burgundy disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Trước
                  </button>

                  {getPageNumbers(safePage, totalPages).map((item, idx) =>
                    item === 'ellipsis' ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="inline-flex h-9 w-8 items-center justify-center text-xs font-semibold text-jt-slate"
                      >
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handlePageChange(item)}
                        aria-current={safePage === item ? 'page' : undefined}
                        className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2.5 text-xs font-bold tabular-nums transition-colors ${
                          safePage === item
                            ? 'border-jt-burgundy bg-jt-burgundy-pastel/60 text-jt-burgundy'
                            : 'border-jt-slate/25 bg-white text-black hover:border-jt-burgundy hover:text-jt-burgundy'
                        }`}
                      >
                        {item}
                      </button>
                    ),
                  )}

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => handlePageChange(safePage + 1)}
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-jt-slate/25 bg-white px-3.5 text-xs font-semibold text-black transition-colors hover:border-jt-burgundy hover:text-jt-burgundy disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Sau
                  </button>
                </nav>
              )}
            </>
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

      {/* 4. Thông tin về sản phẩm & hướng dẫn chọn mua (chỉ hiển thị ở trang 1) */}
      {safePage === 1 && (
        <section
          ref={guideSectionRef}
          className="mt-10 scroll-mt-28 rounded-xl border border-jt-slate/20 bg-white p-5 shadow-xs sm:p-8"
          aria-labelledby="heading-catalog-guide"
        >
        <div className={`relative ${guideExpanded ? '' : 'max-h-[260px] overflow-hidden'}`}>
          <h2
            id="heading-catalog-guide"
            className="font-display text-xl font-extrabold tracking-tight text-black sm:text-2xl"
          >
            {guideContent.title}
          </h2>

          <div className="mt-4 space-y-3">
            {guideContent.blocks.map((block, idx) => {
              if (block.kind === 'h2') {
                return (
                  <h3 key={idx} className="pt-3 font-display text-base font-bold text-black sm:text-lg">
                    {block.text}
                  </h3>
                )
              }
              if (block.kind === 'h3') {
                return (
                  <h4 key={idx} className="pt-1.5 text-sm font-bold text-black">
                    {block.text}
                  </h4>
                )
              }
              if (block.kind === 'li') {
                return (
                  <div key={idx} className="flex items-start gap-2.5 pl-2 text-sm leading-relaxed text-black/85">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-jt-burgundy" aria-hidden="true" />
                    <p>{block.text}</p>
                  </div>
                )
              }
              if (block.kind === 'img' && block.image) {
                return (
                  <figure
                    key={idx}
                    className="my-4 overflow-hidden rounded-xl border border-jt-slate/15 bg-jt-slate-tint/35 p-3"
                  >
                    <img
                      src={block.image.src}
                      alt={block.image.alt}
                      loading="lazy"
                      className="mx-auto max-h-72 w-full rounded-lg object-contain"
                    />
                    {block.image.caption && (
                      <figcaption className="mt-2 text-center text-xs font-medium text-jt-slate">
                        {block.image.caption}
                      </figcaption>
                    )}
                  </figure>
                )
              }
              return (
                <p key={idx} className="text-sm leading-relaxed text-black/85">
                  {block.text}
                </p>
              )
            })}
          </div>

          {!guideExpanded && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white via-white/90 to-transparent"
            />
          )}
        </div>

        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => {
              if (guideExpanded) {
                setGuideExpanded(false)
                guideSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              } else {
                setGuideExpanded(true)
              }
            }}
            aria-expanded={guideExpanded}
            className="inline-flex items-center gap-1.5 rounded-lg border border-jt-slate/30 bg-white px-5 py-2 text-xs font-semibold text-black shadow-2xs transition-colors hover:border-jt-burgundy hover:text-jt-burgundy"
          >
            {guideExpanded ? (
              <>
                Thu gọn
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              </>
            ) : (
              <>
                Xem thêm
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </section>
      )}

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
