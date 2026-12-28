import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { activeCampaigns } from '../data/adminOperations'
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Info,
  Search,
  Tag,
  X,
} from 'lucide-react'
import {
  PROMOTION_GROUPS,
  PROMOTIONS,
  type PromotionGroupId,
  type PromotionItem,
} from '../data/promotions'
import { useCatalog } from '../hooks/useCatalog'
import { CatalogStatus } from '../components/CatalogStatus'
import { ProductCard } from '../components/ProductCard'

const ITEMS_PER_PAGE = 9

function getBadgeClasses(badge: PromotionItem['badge']): string {
  switch (badge) {
    case 'Giảm giá':
      return 'bg-jt-navy text-white'
    case 'Quà tặng':
      return 'bg-jt-burgundy text-white'
    case 'Combo ưu đãi':
      return 'bg-jt-terracotta text-white'
    case 'HSSV':
      return 'bg-jt-sand text-black'
  }
}

export function DealsPage() {
  const { snapshot: { products }, status } = useCatalog()
  const [promotions] = useState(() => [...activeCampaigns(), ...PROMOTIONS])
  const [searchParams, setSearchParams] = useSearchParams()
  const gridTopRef = useRef<HTMLDivElement>(null)

  const initialGroup = (searchParams.get('group') as PromotionGroupId | null) ?? 'all'
  const validInitialGroup = PROMOTION_GROUPS.some((g) => g.id === initialGroup)
    ? initialGroup
    : 'all'

  const [selectedGroup, setSelectedGroup] = useState<PromotionGroupId>(validInitialGroup)
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '')
  const [currentPage, setCurrentPage] = useState(
    Math.max(1, Number(searchParams.get('page')) || 1)
  )

  const activePromotionId = searchParams.get('promotion')
  const activePromotion = useMemo(
    () => promotions.find((item) => item.id === activePromotionId) ?? null,
    [activePromotionId, promotions]
  )

  useEffect(() => {
    if (!activePromotion) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        const next = new URLSearchParams(searchParams)
        next.delete('promotion')
        setSearchParams(next, { replace: true })
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activePromotion, searchParams, setSearchParams])

  const groupCounts = useMemo(() => {
    const counts: Record<PromotionGroupId, number> = {
      all: promotions.length,
      laptop: 0,
      'pc-gaming': 0,
      monitor: 0,
      components: 0,
      gear: 0,
      smart: 0,
    }
    for (const promo of promotions) {
      counts[promo.group] += 1
    }
    return counts
  }, [promotions])

  const filteredPromotions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return promotions.filter((promo) => {
      if (selectedGroup !== 'all' && promo.group !== selectedGroup) {
        return false
      }
      if (!query) return true
      return (
        promo.title.toLowerCase().includes(query) ||
        promo.summary.toLowerCase().includes(query) ||
        promo.groupLabel.toLowerCase().includes(query) ||
        promo.highlight.toLowerCase().includes(query) ||
        promo.badge.toLowerCase().includes(query)
      )
    })
  }, [selectedGroup, searchQuery, promotions])

  const totalPages = Math.max(1, Math.ceil(filteredPromotions.length / ITEMS_PER_PAGE))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedPromotions = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE
    return filteredPromotions.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredPromotions, safePage])

  const matchingProducts = useMemo(() => {
    if (!activePromotion) return []
    const inCategories = products.filter((product) =>
      activePromotion.matchCategories.includes(product.category)
    )
    const discountedFirst = [...inCategories].sort((a, b) => {
      const aDisc = a.originalPrice && a.originalPrice > a.price ? 1 : 0
      const bDisc = b.originalPrice && b.originalPrice > b.price ? 1 : 0
      return bDisc - aDisc
    })
    return discountedFirst.slice(0, 4)
  }, [activePromotion, products])

  const handleGroupChange = (groupId: PromotionGroupId) => {
    setSelectedGroup(groupId)
    setCurrentPage(1)
    const next = new URLSearchParams(searchParams)
    if (groupId === 'all') {
      next.delete('group')
    } else {
      next.set('group', groupId)
    }
    next.delete('page')
    setSearchParams(next, { replace: true })
  }

  const handleSearchChange = (value: string) => {
    setSearchQuery(value)
    setCurrentPage(1)
  }

  const handlePageChange = (page: number) => {
    const clamped = Math.max(1, Math.min(page, totalPages))
    setCurrentPage(clamped)
    const next = new URLSearchParams(searchParams)
    if (clamped === 1) {
      next.delete('page')
    } else {
      next.set('page', String(clamped))
    }
    setSearchParams(next, { replace: true })
    gridTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const openPromotion = (id: string) => {
    const next = new URLSearchParams(searchParams)
    next.set('promotion', id)
    setSearchParams(next)
  }

  const closePromotion = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('promotion')
    setSearchParams(next)
  }

  const resetFilters = () => {
    setSelectedGroup('all')
    setSearchQuery('')
    setCurrentPage(1)
    setSearchParams({}, { replace: true })
  }

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* Header & Breadcrumb */}
        <div className="border-b border-jt-slate/25 pb-6">
          <nav aria-label="Breadcrumb" className="text-xs text-jt-slate">
            <Link to="/" className="hover:text-black">
              Trang chủ
            </Link>
            <span className="mx-2">/</span>
            <span className="font-medium text-black">Khuyến mãi</span>
          </nav>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-black sm:text-3xl">
                Chương trình khuyến mãi JATech
              </h1>
              <p className="mt-1 text-sm text-jt-slate">
                Tổng hợp {promotions.length} chương trình ưu đãi cho Laptop, PC Gaming, Màn hình,
                Linh kiện PC, Gaming Gear và Thiết bị thông minh.
              </p>
            </div>
            <Link
              to="/build-pc"
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl bg-jt-burgundy px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-jt-terracotta sm:self-auto"
            >
              Build PC theo ngân sách
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-jt-slate/30 bg-jt-sand/25 p-3.5 text-xs leading-relaxed text-black">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-jt-navy" aria-hidden="true" />
            <p>
              <strong>Nội dung minh họa:</strong> Các chương trình khuyến mãi, mức giảm giá và
              thời hạn hiển thị bên dưới là dữ liệu mẫu phục vụ giao diện JATech.
            </p>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div ref={gridTopRef} className="mt-6 space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-jt-slate"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Tìm kiếm ưu đãi (Laptop, RTX, Màn hình, Chuột...)"
                aria-label="Tìm kiếm chương trình khuyến mãi"
                className="w-full rounded-xl border border-jt-slate/35 bg-white py-2.5 pl-10 pr-9 text-sm text-black placeholder:text-jt-slate/80 focus:border-jt-navy focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-jt-slate hover:bg-jt-slate/10 hover:text-black"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <p className="text-xs font-medium text-jt-slate">
              Hiển thị <span className="font-bold text-black">{filteredPromotions.length}</span>{' '}
              chương trình phù hợp
              {totalPages > 1 && (
                <span>
                  {' '}
                  • Trang <span className="font-bold text-black">{safePage}</span>/{totalPages}
                </span>
              )}
            </p>
          </div>

          {/* Category Filter Tabs */}
          <div
            role="tablist"
            aria-label="Lọc khuyến mãi theo nhóm sản phẩm"
            className="flex flex-wrap items-center gap-2"
          >
            {PROMOTION_GROUPS.map((group) => {
              const isActive = selectedGroup === group.id
              return (
                <button
                  key={group.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleGroupChange(group.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-jt-burgundy text-white'
                      : 'border border-jt-slate/30 bg-white text-black hover:border-jt-terracotta hover:text-jt-burgundy'
                  }`}
                >
                  <span>{group.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                      isActive ? 'bg-white/20 text-white' : 'bg-jt-slate/10 text-jt-slate'
                    }`}
                  >
                    {groupCounts[group.id]}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Promotions Grid */}
        {paginatedPromotions.length > 0 ? (
          <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {paginatedPromotions.map((promo) => (
              <article
                key={promo.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-jt-slate/25 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-jt-terracotta hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => openPromotion(promo.id)}
                  className="relative aspect-video w-full overflow-hidden bg-jt-slate-tint text-left"
                >
                  <img
                    src={promo.image}
                    alt={promo.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide shadow-sm ${getBadgeClasses(
                        promo.badge
                      )}`}
                    >
                      {promo.badge}
                    </span>
                    <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-black shadow-sm">
                      {promo.groupLabel}
                    </span>
                  </div>
                </button>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-jt-burgundy-pastel px-2.5 py-0.5 text-[11px] font-bold text-jt-burgundy">
                      <Tag className="h-3 w-3" aria-hidden="true" />
                      {promo.highlight}
                    </span>
                  </div>

                  <h2 className="mt-2.5 line-clamp-2 font-display text-base font-bold leading-snug text-black transition-colors group-hover:text-jt-navy">
                    <button
                      type="button"
                      onClick={() => openPromotion(promo.id)}
                      className="text-left"
                    >
                      {promo.title}
                    </button>
                  </h2>

                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-jt-slate">
                    {promo.summary}
                  </p>

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-jt-slate/15 pt-3.5 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-jt-slate">
                      <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {promo.period}
                    </span>
                    <button
                      type="button"
                      onClick={() => openPromotion(promo.id)}
                      className="inline-flex shrink-0 items-center gap-1 font-semibold text-jt-burgundy transition-colors hover:text-jt-terracotta"
                    >
                      Chi tiết
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-2xl border border-dashed border-jt-slate/35 bg-jt-slate-tint/40 px-6 py-12 text-center">
            <p className="font-display text-base font-bold text-black">
              Không tìm thấy chương trình khuyến mãi phù hợp
            </p>
            <p className="mt-1 text-sm text-jt-slate">
              Hãy thử từ khóa khác hoặc chuyển về bộ lọc Tất cả để xem toàn bộ ưu đãi hiện có.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-jt-burgundy px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-jt-terracotta"
            >
              Xem tất cả khuyến mãi
            </button>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <nav
            aria-label="Phân trang khuyến mãi"
            className="mt-10 flex flex-wrap items-center justify-center gap-2"
          >
            <button
              type="button"
              onClick={() => handlePageChange(safePage - 1)}
              disabled={safePage <= 1}
              className="inline-flex items-center gap-1 rounded-xl border border-jt-slate/30 bg-white px-3.5 py-2 text-xs font-semibold text-black transition-colors hover:border-jt-navy disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Trước
            </button>

            {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => {
              const isCurrent = page === safePage
              return (
                <button
                  key={page}
                  type="button"
                  onClick={() => handlePageChange(page)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`h-9 min-w-9 rounded-xl border px-3 text-xs font-bold tabular-nums transition-colors ${
                    isCurrent
                      ? 'border-jt-burgundy bg-jt-burgundy text-white'
                      : 'border-jt-slate/30 bg-white text-black hover:border-jt-navy'
                  }`}
                >
                  {page}
                </button>
              )
            })}

            <button
              type="button"
              onClick={() => handlePageChange(safePage + 1)}
              disabled={safePage >= totalPages}
              className="inline-flex items-center gap-1 rounded-xl border border-jt-slate/30 bg-white px-3.5 py-2 text-xs font-semibold text-black transition-colors hover:border-jt-navy disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sau
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </nav>
        )}
      </div>

      {/* Promotion Detail Modal */}
      {activePromotion && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="promo-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          onClick={closePromotion}
        >
          <div
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/7] w-full overflow-hidden bg-jt-slate-tint">
              <img
                src={activePromotion.image}
                alt={activePromotion.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={closePromotion}
                aria-label="Đóng chi tiết khuyến mãi"
                className="absolute right-3 top-3 rounded-full bg-white/95 p-2 text-black shadow-md transition-colors hover:bg-jt-burgundy hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-bold ${getBadgeClasses(
                    activePromotion.badge
                  )}`}
                >
                  {activePromotion.badge}
                </span>
                <span className="rounded-full bg-jt-burgundy-pastel px-2.5 py-1 text-xs font-bold text-jt-burgundy">
                  {activePromotion.highlight}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-jt-slate">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  {activePromotion.period}
                </span>
              </div>

              <h2
                id="promo-modal-title"
                className="mt-3 font-display text-xl font-extrabold text-black sm:text-2xl"
              >
                {activePromotion.title}
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-jt-slate">
                {activePromotion.summary}
              </p>

              <ul className="mt-4 space-y-1.5 rounded-xl border border-jt-slate/20 bg-jt-sand/20 p-4 text-xs leading-relaxed text-black">
                {activePromotion.highlights.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-jt-burgundy" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>

              {status !== 'ready' && <CatalogStatus />}
              {matchingProducts.length > 0 && (
                <div className="mt-6">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold uppercase tracking-wide text-black">
                      Sản phẩm nổi bật thuộc nhóm ưu đãi
                    </h3>
                    <Link
                      to={activePromotion.targetRoute}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-jt-burgundy hover:underline"
                    >
                      {activePromotion.targetLabel}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {matchingProducts.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-jt-slate/20 pt-4">
                <button
                  type="button"
                  onClick={closePromotion}
                  className="rounded-xl border border-jt-slate/35 px-4 py-2 text-xs font-semibold text-black hover:border-black"
                >
                  Đóng
                </button>
                <Link
                  to={activePromotion.targetRoute}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-jt-burgundy px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-jt-terracotta"
                >
                  {activePromotion.targetLabel}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
