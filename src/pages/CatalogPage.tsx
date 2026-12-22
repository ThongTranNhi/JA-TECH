import { useMemo, useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { FilterX, SlidersHorizontal, Search } from 'lucide-react'
import {
  CATEGORIES,
  NEEDS,
  PRODUCTS,
  type CategoryId,
  type NeedId,
} from '../data/products'
import { ProductCard } from '../components/ProductCard'

interface CatalogPageProps {
  mode: 'pc-parts' | 'laptop-accessories' | 'search'
}

type SortOption = 'relevant' | 'price-asc' | 'price-desc' | 'popular'
type PriceRange = 'all' | 'under-3m' | '3m-10m' | '10m-25m' | 'over-25m'

export function CatalogPage({ mode }: CatalogPageProps) {
  const [searchParams, setSearchParams] = useSearchParams()

  const initialCat = (searchParams.get('category') as CategoryId | null) ?? 'all'
  const initialNeed = (searchParams.get('need') as NeedId | null) ?? 'all'
  const initialGroup = searchParams.get('group')
  const initialQuery = searchParams.get('q') ?? ''

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCat)
  const [selectedNeed, setSelectedNeed] = useState<string>(initialNeed)
  const [selectedBrand, setSelectedBrand] = useState<string>('all')
  const [priceRange, setPriceRange] = useState<PriceRange>('all')
  const [specKeyword, setSpecKeyword] = useState<string>(initialQuery)
  const [sortBy, setSortBy] = useState<SortOption>('relevant')

  useEffect(() => {
    setSelectedCategory((searchParams.get('category') as CategoryId | null) ?? 'all')
    setSelectedNeed((searchParams.get('need') as NeedId | null) ?? 'all')
    setSpecKeyword(searchParams.get('q') ?? '')
  }, [searchParams])

  const baseProducts = useMemo(() => {
    if (mode === 'pc-parts') {
      return PRODUCTS.filter((p) => p.categoryGroup === 'pc-parts')
    }
    if (mode === 'laptop-accessories') {
      if (initialGroup === 'smart-devices') {
        return PRODUCTS.filter((p) => p.categoryGroup === 'smart-devices')
      }
      return PRODUCTS.filter(
        (p) =>
          p.categoryGroup === 'laptop-accessories' ||
          p.categoryGroup === 'smart-devices'
      )
    }
    return PRODUCTS
  }, [mode, initialGroup])

  const availableCategories = useMemo(() => {
    const ids = new Set(baseProducts.map((p) => p.category))
    return CATEGORIES.filter((c) => ids.has(c.id))
  }, [baseProducts])

  const availableBrands = useMemo(() => {
    return Array.from(new Set(baseProducts.map((p) => p.brand))).sort()
  }, [baseProducts])

  const filteredProducts = useMemo(() => {
    const kw = specKeyword.trim().toLowerCase()
    const list = baseProducts.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false
      if (selectedNeed !== 'all' && !p.needs.includes(selectedNeed as NeedId)) return false
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false

      if (priceRange === 'under-3m' && p.price >= 3000000) return false
      if (priceRange === '3m-10m' && (p.price < 3000000 || p.price > 10000000)) return false
      if (priceRange === '10m-25m' && (p.price <= 10000000 || p.price > 25000000)) return false
      if (priceRange === 'over-25m' && p.price <= 25000000) return false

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

  function resetFilters() {
    setSelectedCategory('all')
    setSelectedNeed('all')
    setSelectedBrand('all')
    setPriceRange('all')
    setSpecKeyword('')
    setSortBy('relevant')
    setSearchParams({})
  }

  const pageTitle =
    mode === 'pc-parts'
      ? 'Danh mục Linh kiện PC'
      : mode === 'laptop-accessories'
        ? initialGroup === 'smart-devices'
          ? 'Thiết bị thông minh (Đồng hồ & Kính mắt)'
          : 'Laptop, Phụ kiện & Thiết bị thông minh'
        : 'Kết quả tìm kiếm sản phẩm'

  const pageSubtitle =
    mode === 'pc-parts'
      ? 'Lọc theo loại linh kiện, thương hiệu, mức giá mẫu và thông số (CPU, GPU, DDR5, LGA1700, AM5...).'
      : mode === 'laptop-accessories'
        ? 'Lọc theo nhu cầu học tập/làm việc từ xa, thương hiệu, mức giá mẫu và thông số kỹ thuật.'
        : 'Tìm kiếm trên toàn bộ danh mục sản phẩm mẫu tại JATech.'

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
          <Link to="/" className="hover:text-[#a52e45]">
            Trang chủ
          </Link>
          <span className="mx-2">/</span>
          <span className="font-medium text-slate-800">{pageTitle}</span>
        </nav>
        <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {pageTitle}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{pageSubtitle}</p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Sidebar Filters */}
        <aside className="lg:col-span-3" aria-label="Bộ lọc sản phẩm">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 font-display text-base font-bold text-slate-900">
                <SlidersHorizontal className="h-4 w-4 text-[#a52e45]" aria-hidden="true" />
                Bộ lọc
              </h2>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#a52e45] hover:underline"
              >
                <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
                Đặt lại
              </button>
            </div>

            {/* Thông số / từ khóa */}
            <div>
              <label htmlFor="filter-spec" className="block text-xs font-semibold text-slate-700">
                Lọc theo thông số / từ khóa
              </label>
              <div className="relative mt-1.5">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
                <input
                  id="filter-spec"
                  type="text"
                  value={specKeyword}
                  onChange={(e) => setSpecKeyword(e.target.value)}
                  placeholder="VD: DDR5, AM5, OLED, 1TB..."
                  className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#a52e45] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Danh mục */}
            <div>
              <label htmlFor="filter-category" className="block text-xs font-semibold text-slate-700">
                Loại sản phẩm
              </label>
              <select
                id="filter-category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-800 focus:border-[#a52e45] focus:outline-none"
              >
                <option value="all">Tất cả loại</option>
                {availableCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortName}
                  </option>
                ))}
              </select>
            </div>

            {/* Nhu cầu */}
            <div>
              <label htmlFor="filter-need" className="block text-xs font-semibold text-slate-700">
                Nhu cầu sử dụng
              </label>
              <select
                id="filter-need"
                value={selectedNeed}
                onChange={(e) => setSelectedNeed(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-800 focus:border-[#a52e45] focus:outline-none"
              >
                <option value="all">Tất cả nhu cầu</option>
                {NEEDS.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Thương hiệu */}
            <div>
              <label htmlFor="filter-brand" className="block text-xs font-semibold text-slate-700">
                Thương hiệu
              </label>
              <select
                id="filter-brand"
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-800 focus:border-[#a52e45] focus:outline-none"
              >
                <option value="all">Tất cả thương hiệu</option>
                {availableBrands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            {/* Mức giá mẫu */}
            <div>
              <label htmlFor="filter-price" className="block text-xs font-semibold text-slate-700">
                Mức giá (Mẫu)
              </label>
              <select
                id="filter-price"
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value as PriceRange)}
                className="mt-1.5 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-800 focus:border-[#a52e45] focus:outline-none"
              >
                <option value="all">Mọi mức giá</option>
                <option value="under-3m">Dưới 3 triệu</option>
                <option value="3m-10m">3 triệu – 10 triệu</option>
                <option value="10m-25m">10 triệu – 25 triệu</option>
                <option value="over-25m">Trên 25 triệu</option>
              </select>
            </div>
          </div>
        </aside>

        {/* Product Results */}
        <div className="lg:col-span-9">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-sm text-slate-700">
              Hiển thị <span className="font-bold text-slate-900 tabular-nums">{filteredProducts.length}</span> sản phẩm mẫu
            </p>
            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs font-medium text-slate-600">
                Sắp xếp:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#a52e45] focus:outline-none"
              >
                <option value="relevant">Liên quan</option>
                <option value="popular">Độ phổ biến</option>
                <option value="price-asc">Giá thấp đến cao</option>
                <option value="price-desc">Giá cao đến thấp</option>
              </select>
            </div>
          </div>

          {filteredProducts.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
              <p className="font-display text-lg font-bold text-slate-900">
                Không có sản phẩm mẫu phù hợp
              </p>
              <p className="mt-1.5 text-sm text-slate-600">
                Thử thay đổi từ khóa thông số, mức giá hoặc đặt lại bộ lọc để xem các sản phẩm khác.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#a52e45] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#8c2438]"
              >
                <FilterX className="h-4 w-4" aria-hidden="true" />
                Xóa bộ lọc
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
