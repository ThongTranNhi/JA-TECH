import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ShoppingCart, Star } from 'lucide-react'
import type { Product } from '../data/products'
import { useCatalog } from '../hooks/useCatalog'
import { calcDiscountPercent, formatVnd } from '../utils/format'
import { useCart } from '../hooks/useCart'
import { ProductCutoutImage } from './ProductCutoutImage'

interface ShelfConfig {
  id: string
  title: string
  subtitle: string
  seeAllTo: string
  brands: string[]
  match: (p: Product) => boolean
}

const SHELVES: ShelfConfig[] = [
  {
    id: 'pc-gaming',
    title: 'PC Gaming bán chạy',
    subtitle: 'Cấu hình build sẵn, chiến game mượt',
    seeAllTo: '/linh-kien-pc?category=pc-gaming',
    brands: ['JATech Build', 'Cougar', 'Xigmatek', 'CyberPowerPC', 'Gigabyte'],
    match: (p) => p.category === 'pc-gaming',
  },
  {
    id: 'laptop-gaming',
    title: 'Laptop gaming bán chạy',
    subtitle: 'Cấu hình RTX mượt mà',
    seeAllTo: '/laptop-phu-kien?category=laptop&need=gaming',
    brands: ['Acer', 'ASUS', 'MSI', 'Lenovo', 'HP'],
    match: (p) => p.category === 'laptop' && p.needs.includes('gaming'),
  },
  {
    id: 'laptop-office',
    title: 'Laptop văn phòng bán chạy',
    subtitle: 'Mỏng nhẹ, pin ổn định',
    seeAllTo: '/laptop-phu-kien?category=laptop&need=student-laptop',
    brands: ['ASUS', 'Acer', 'Lenovo', 'Dell', 'HP'],
    match: (p) => p.category === 'laptop' && !p.needs.includes('gaming'),
  },
  {
    id: 'monitors',
    title: 'Màn hình bán chạy',
    subtitle: 'Tần số quét cao & chuẩn màu',
    seeAllTo: '/laptop-phu-kien?category=monitor',
    brands: ['LG', 'Samsung', 'ASUS', 'MSI', 'Acer'],
    match: (p) => p.category === 'monitor',
  },
  {
    id: 'audio-accessories',
    title: 'Tai nghe & Phụ kiện công nghệ',
    subtitle: 'Tai nghe không dây, sạc nhanh & pin dự phòng',
    seeAllTo: '/laptop-phu-kien?category=peripherals',
    brands: ['Anker-Class', 'Logitech', 'Razer', 'Master-G'],
    match: (p) =>
      p.category === 'peripherals' &&
      !/chuột/i.test(p.name) &&
      !/bàn phím|keychron|lemokey|rk87|rk g68/i.test(p.name),
  },
  {
    id: 'wearables',
    title: 'Đồng hồ & Kính thông minh',
    subtitle: 'Theo dõi sức khỏe & thiết bị đeo thông minh',
    seeAllTo: '/laptop-phu-kien?category=smartwatch',
    brands: ['Garmin', 'Huawei', 'Samsung', 'Meta', 'XREAL'],
    match: (p) => p.category === 'smartwatch' || p.category === 'smartglasses',
  },
]

function ProductShelfRow({ shelf }: { shelf: ShelfConfig }) {
  const { addItem } = useCart()
  const { snapshot: { products } } = useCatalog()
  const [activeBrand, setActiveBrand] = useState<string>('all')
  const trackRef = useRef<HTMLDivElement>(null)
  const [canScroll, setCanScroll] = useState(false)

  const baseItems = products.filter(shelf.match)
  const items = activeBrand === 'all' ? baseItems : baseItems.filter((p) => p.brand === activeBrand)

  const updateScrollButtons = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    setCanScroll(el.scrollWidth > el.clientWidth + 4)
  }, [])

  useEffect(() => {
    const el = trackRef.current
    if (!el) return
    el.scrollTo({ left: 0 })
    updateScrollButtons()
  }, [activeBrand, items.length, updateScrollButtons])

  useEffect(() => {
    window.addEventListener('resize', updateScrollButtons)
    return () => window.removeEventListener('resize', updateScrollButtons)
  }, [updateScrollButtons])

  if (baseItems.length === 0) return null

  function handleSlide(direction: -1 | 1) {
    const el = trackRef.current
    if (!el) return
    const maxScroll = el.scrollWidth - el.clientWidth
    if (maxScroll <= 4) return

    if (direction === -1 && el.scrollLeft <= 4) {
      el.scrollTo({ left: maxScroll, behavior: 'smooth' })
      return
    }
    if (direction === 1 && el.scrollLeft >= maxScroll - 4) {
      el.scrollTo({ left: 0, behavior: 'smooth' })
      return
    }

    const step = Math.max(el.clientWidth * 0.8, 280)
    el.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  function handleQuickAdd(e: React.MouseEvent, p: Product) {
    e.preventDefault()
    e.stopPropagation()
    const defaultVariant = p.variants?.[0]
    addItem({
      key: defaultVariant ? `${p.id}::${defaultVariant.id}` : p.id,
      productId: p.id,
      name: p.name,
      variantLabel: defaultVariant?.label,
      price: p.price + (defaultVariant?.priceDelta ?? 0),
      image: p.image,
      href: `/san-pham/${p.slug}`,
    })
  }

  return (
    <div className="rounded-2xl border border-jt-slate/20 bg-white p-4 shadow-xs sm:p-5">
      {/* Shelf header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-jt-slate/15 pb-3.5">
        <div className="flex flex-wrap items-baseline gap-3">
          <h2 className="font-display text-lg font-extrabold tracking-tight text-black sm:text-xl">
            {shelf.title}
          </h2>
          <span className="hidden text-xs font-medium text-jt-slate sm:inline">
            • {shelf.subtitle}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setActiveBrand('all')}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
              activeBrand === 'all'
                ? 'bg-jt-burgundy text-white'
                : 'text-black hover:bg-jt-sand-pastel/60'
            }`}
          >
            Tất cả
          </button>
          {shelf.brands.map((brand) => {
            const hasBrand = baseItems.some((p) => p.brand === brand)
            if (!hasBrand) return null
            const active = activeBrand === brand
            return (
              <button
                key={brand}
                type="button"
                onClick={() => setActiveBrand(active ? 'all' : brand)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold uppercase transition-colors ${
                  active
                    ? 'bg-jt-burgundy text-white'
                    : 'text-black hover:bg-jt-sand-pastel/60'
                }`}
              >
                {brand}
              </button>
            )
          })}
          <Link
            to={shelf.seeAllTo}
            className="ml-1 inline-flex items-center gap-0.5 text-xs font-bold text-jt-navy hover:text-jt-burgundy"
          >
            Xem tất cả
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Horizontal product carousel with left/right arrow buttons */}
      <div className="relative mt-4 md:px-12">
        <button
          type="button"
          onClick={() => handleSlide(-1)}
          disabled={!canScroll}
          aria-label={`Xem sản phẩm trước trong ${shelf.title}`}
          className="hidden md:flex absolute left-0 top-1/2 z-20 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-jt-slate/30 bg-white text-black shadow-md transition-all hover:border-jt-burgundy hover:bg-jt-burgundy hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <div
          ref={trackRef}
          onScroll={updateScrollButtons}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {items.map((p) => {
            const discount = calcDiscountPercent(p.price, p.originalPrice)
            const specList = Object.entries(p.specs).slice(0, 3)

            return (
              <Link
                key={p.id}
                to={`/san-pham/${p.slug}`}
                className="group flex w-[calc((100%-12px)/2)] shrink-0 snap-start flex-col justify-between rounded-xl border border-jt-slate/20 bg-white p-3 transition-colors duration-150 hover:border-jt-terracotta hover:shadow-sm sm:w-[calc((100%-24px)/3)] lg:w-[calc((100%-48px)/5)]"
              >
              <div>
                <div className="group/product relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-transparent p-2 [perspective:900px]">
                  {discount !== null && (
                    <span className="pointer-events-none absolute left-1 top-1 z-10 rounded bg-jt-burgundy px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
                      -{discount}%
                    </span>
                  )}
                  <ProductCutoutImage
                    src={p.image}
                    alt={p.name}
                    className="h-full w-full object-contain drop-shadow-[0_12px_8px_rgba(43,82,120,0.2)] [transform:rotateY(-5deg)_rotateX(2deg)_translateZ(10px)] transition-[transform,filter] duration-500 ease-out group-hover/product:[transform:rotateY(0deg)_rotateX(0deg)_translateZ(20px)_scale(1.06)] group-hover/product:drop-shadow-[0_18px_12px_rgba(43,82,120,0.3)] motion-reduce:transform-none motion-reduce:transition-none"
                  />
                </div>

                <h3 className="mt-2.5 line-clamp-2 min-h-[2.4rem] font-display text-[13px] font-bold leading-snug text-black group-hover:text-jt-burgundy">
                  {p.name}
                </h3>

                <div className="mt-2 rounded-lg bg-jt-slate/10 p-2 text-[11px] leading-snug text-jt-slate">
                  {specList.length > 0 ? (
                    <div className="flex flex-wrap gap-x-2 gap-y-1">
                      {specList.map(([k, v]) => (
                        <span key={k} className="truncate">
                          <strong className="font-semibold text-black">{k}:</strong> {v}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="line-clamp-2">{p.shortSpec}</p>
                  )}
                </div>
              </div>

              <div className="mt-3 pt-2">
                {p.originalPrice && p.originalPrice > p.price && (
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="text-jt-slate/75 line-through tabular-nums">
                      {formatVnd(p.originalPrice)}
                    </span>
                    {discount !== null && (
                      <span className="rounded border border-jt-burgundy/30 bg-jt-burgundy-pastel px-1 py-0.2 font-bold text-jt-burgundy tabular-nums">
                        -{discount}%
                      </span>
                    )}
                  </div>
                )}
                <p className="mt-0.5 text-base font-extrabold text-jt-burgundy tabular-nums">
                  {formatVnd(p.price)}
                </p>

                <div className="mt-2 flex items-center justify-between gap-2 border-t border-jt-slate/10 pt-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-jt-slate tabular-nums">
                    <Star className="h-3 w-3 fill-jt-terracotta text-jt-terracotta" aria-hidden="true" />
                    {p.rating.toFixed(1)} ({p.reviewCount})
                  </span>
                  <button
                    type="button"
                    onClick={(e) => handleQuickAdd(e, p)}
                    aria-label={`Thêm ${p.name} vào giỏ`}
                    className="inline-flex items-center gap-1 rounded-md bg-jt-burgundy px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-jt-burgundy"
                  >
                    <ShoppingCart className="h-3 w-3" aria-hidden="true" />
                    Thêm
                  </button>
                </div>
              </div>
              </Link>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => handleSlide(1)}
          disabled={!canScroll}
          aria-label={`Xem sản phẩm tiếp theo trong ${shelf.title}`}
          className="hidden md:flex absolute right-0 top-1/2 z-20 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-jt-slate/30 bg-white text-black shadow-md transition-all hover:border-jt-burgundy hover:bg-jt-burgundy hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export default function ProductShelves() {
  return (
    <section className="bg-jt-slate-tint/60 py-10 sm:py-14" aria-label="Danh sách sản phẩm theo nhóm">
      <div className="mx-auto max-w-[1440px] space-y-6 px-3.5 sm:px-7 lg:px-12">
        {SHELVES.map((shelf) => (
          <ProductShelfRow key={shelf.id} shelf={shelf} />
        ))}
      </div>
    </section>
  )
}
