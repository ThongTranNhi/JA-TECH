import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUp, ChevronLeft, ChevronRight, Flame } from 'lucide-react'
import { PRODUCTS } from '../data/products'
import { ProductCard } from '../components/ProductCard'
import { ScrollReveal } from '../components/ScrollReveal'
import { useScrollState } from '../hooks/useMotion'
import { calcDiscountPercent, formatVnd } from '../utils/format'

const SHOP_ENTRIES = [
  { label: 'Laptop', img: '/images/cat-laptop.webp', to: '/laptop-phu-kien?category=laptop' },
  { label: 'Build PC', img: '/images/cat-build-pc.webp', to: '/build-pc' },
  { label: 'Màn hình', img: '/images/cat-monitor.webp', to: '/laptop-phu-kien?category=monitor' },
  { label: 'Mainboard', img: '/images/cat-mainboard.webp', to: '/linh-kien-pc?category=mainboard' },
  { label: 'CPU', img: '/images/cat-cpu.jpg', to: '/linh-kien-pc?category=cpu' },
  { label: 'VGA', img: '/images/cat-vga.webp', to: '/linh-kien-pc?category=gpu' },
  { label: 'RAM', img: '/images/ram-product.jpg', to: '/linh-kien-pc?category=ram' },
  { label: 'Ổ cứng', img: '/images/cat-ssd.webp', to: '/linh-kien-pc?category=storage' },
  { label: 'Chuột', img: '/images/cat-mouse.jpg', to: '/laptop-phu-kien?category=peripherals&q=Chuột' },
  { label: 'Bàn phím', img: '/images/cat-keyboard.webp', to: '/laptop-phu-kien?category=peripherals&q=Bàn+phím' },
  { label: 'Nguồn', img: '/images/cat-psu.jpg', to: '/linh-kien-pc?category=psu-case-cooling&q=Nguồn' },
  { label: 'Case', img: '/images/cat-case.jpg', to: '/linh-kien-pc?category=psu-case-cooling&q=Case' },
  { label: 'Tản nhiệt', img: '/images/cat-build-pc.webp', to: '/linh-kien-pc?category=psu-case-cooling&q=Tản' },
  { label: 'Đồng hồ', img: '/images/cat-watch.jpg', to: '/laptop-phu-kien?category=smartwatch' },
  { label: 'Kính thông minh', img: '/images/cat-glasses.webp', to: '/laptop-phu-kien?category=smartglasses' },
]

const NEED_GROUPS = [
  {
    title: 'Build PC gaming',
    desc: 'Chọn CPU, VGA và nguồn phù hợp độ phân giải Full HD hoặc 2K.',
    img: '/images/build-pc-showcase.jpg',
    to: '/linh-kien-pc?need=gaming',
  },
  {
    title: 'Laptop học tập và làm việc',
    desc: 'Máy mỏng nhẹ, thời lượng pin ổn định cho sinh viên và văn phòng.',
    img: '/images/laptop-studio.jpg',
    to: '/laptop-phu-kien?need=student-laptop',
  },
  {
    title: 'Nâng cấp PC',
    desc: 'Thêm RAM DDR5, SSD NVMe hoặc thay card đồ họa cho dàn máy sẵn có.',
    img: '/images/pc-components.jpg',
    to: '/linh-kien-pc?need=pc-upgrade',
  },
  {
    title: 'Setup làm việc từ xa',
    desc: 'Màn hình QHD USB-C, bàn phím êm, chuột công thái học và kính âm thanh.',
    img: '/images/hero-workspace.jpg',
    to: '/laptop-phu-kien?need=remote-work',
  },
]

export function HomePage() {
  const [activeTab, setActiveTab] = useState<'bestseller' | 'new' | 'deal'>('bestseller')
  const { pastHero } = useScrollState(24)

  const heroFrameRef = useRef<HTMLElement>(null)
  const heroBgRef = useRef<HTMLDivElement>(null)
  const section1Ref = useRef<HTMLElement>(null)
  const dealsCarouselRef = useRef<HTMLDivElement>(null)
  const carouselRef = useRef<HTMLDivElement>(null)

  const displayedProducts = PRODUCTS.filter((p) => p.tags.includes(activeTab)).slice(0, 12)

  const dealProducts = PRODUCTS.filter(
    (p) => p.originalPrice !== undefined && p.originalPrice > p.price,
  ).slice(0, 8)

  const getDealThumb = (deal: (typeof PRODUCTS)[number]) => {
    const lowerName = deal.name.toLowerCase()
    switch (deal.category) {
      case 'laptop':
        return '/images/cat-laptop.webp'
      case 'cpu':
        return '/images/cat-cpu.jpg'
      case 'gpu':
        return '/images/cat-vga.webp'
      case 'monitor':
        return '/images/cat-monitor.webp'
      case 'mainboard':
        return '/images/cat-mainboard.webp'
      case 'ram':
        return '/images/ram-product.jpg'
      case 'storage':
        return '/images/cat-ssd.webp'
      case 'psu-case-cooling':
        return lowerName.includes('nguồn') ? '/images/cat-psu.jpg' : '/images/cat-case.jpg'
      case 'peripherals':
        return lowerName.includes('chuột') ? '/images/cat-mouse.jpg' : '/images/cat-keyboard.webp'
      case 'smartwatch':
        return '/images/cat-watch.jpg'
      case 'smartglasses':
        return '/images/cat-glasses.webp'
      default:
        return deal.image
    }
  }

  const scrollDeals = (direction: 'left' | 'right') => {
    const el = dealsCarouselRef.current
    if (!el) return
    const step = Math.max(280, Math.round(el.clientWidth * 0.75))
    el.scrollBy({ left: direction === 'left' ? -step : step, behavior: 'smooth' })
  }

  // Smooth GPU-composited clip-path + transform with rAF lerp so mouse-wheel steps glide smoothly
  useEffect(() => {
    const frameEl = heroFrameRef.current
    const bgEl = heroBgRef.current
    if (!frameEl || !bgEl) return

    let maxInsetPx = 48
    const measureTargetInset = () => {
      const rect = section1Ref.current?.getBoundingClientRect()
      maxInsetPx = rect
        ? Math.max(0, rect.left)
        : window.innerWidth >= 1024
          ? 48
          : window.innerWidth >= 640
            ? 28
            : 14
    }

    let targetY = window.scrollY
    let currentY = window.scrollY
    let rafId = 0

    const renderFrame = () => {
      const diff = targetY - currentY
      if (Math.abs(diff) < 0.3) {
        currentY = targetY
        rafId = 0
      } else {
        currentY += diff * 0.18
        rafId = window.requestAnimationFrame(renderFrame)
      }

      const progress = Math.min(1, Math.max(0, currentY / 420))
      const insetPx = (progress * maxInsetPx).toFixed(2)
      const parallaxY = Math.min(28, Math.max(0, currentY * 0.08)).toFixed(2)

      frameEl.style.clipPath = `inset(0px ${insetPx}px 0px ${insetPx}px)`
      bgEl.style.transform = `translate3d(0, ${parallaxY}px, 0) scale(1.04)`
    }

    const onScroll = () => {
      targetY = window.scrollY
      if (!rafId) {
        rafId = window.requestAnimationFrame(renderFrame)
      }
    }

    const onResize = () => {
      measureTargetInset()
      targetY = window.scrollY
      currentY = targetY
      if (!rafId) {
        rafId = window.requestAnimationFrame(renderFrame)
      }
    }

    measureTargetInset()
    renderFrame()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  function scrollCarousel(direction: 'prev' | 'next') {
    const el = carouselRef.current
    if (!el) return
    const step = Math.max(300, el.clientWidth * 0.75)
    el.scrollBy({
      left: direction === 'next' ? step : -step,
      behavior: 'smooth',
    })
  }

  function scrollToTop() {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  return (
    <div className="bg-white">
      {/* 1. HEADER & HERO (Samsung) */}
      <section
        ref={heroFrameRef}
        className="relative flex min-h-[100dvh] w-full items-center overflow-hidden bg-[#1b2b3c] text-white will-change-[clip-path]"
      >
        <div
          ref={heroBgRef}
          aria-hidden="true"
          className="absolute inset-0 will-change-transform"
        >
          <img
            src="/images/hero-jatech-campaign.png"
            alt=""
            className="h-full w-full object-cover object-[72%_center] sm:object-[62%_center]"
          />
        </div>

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-transparent"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 pt-28 pb-16 sm:px-10 lg:px-16 lg:pt-32">
          <div className="max-w-xl">
            <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.1]">
              Build sức mạnh theo cách của bạn
            </h1>
            <p className="mt-4 text-base leading-relaxed text-white/90 sm:text-lg">
              Linh kiện PC, laptop và thiết bị thông minh phù hợp với học tập, công việc và giải trí.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#kham-pha-ngay"
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#ead8b1]/85 bg-transparent px-7 py-2.5 text-sm font-semibold text-[#ead8b1] transition-colors hover:bg-[#ead8b1] hover:text-[#2b5278]"
              >
                Khám phá sản phẩm
              </a>
              <Link
                to="/build-pc"
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#a52e45] px-7 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#8c2438]"
              >
                Build PC
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. LỐI VÀO DANH MỤC (Amazon + Best Buy circular row) */}
      <div
        id="kham-pha-ngay"
        className="mx-auto mt-8 max-w-[1440px] scroll-mt-24 px-3.5 sm:px-7 lg:px-12"
      >
        <section
          ref={section1Ref}
          className="border-b border-slate-200 pb-10"
          aria-labelledby="heading-shop-entries"
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="heading-shop-entries"
              className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
            >
              Khám phá danh mục
            </h2>
            <Link
              to="/linh-kien-pc"
              className="text-xs font-semibold text-[#2b5278] hover:text-[#a52e45] hover:underline sm:text-sm"
            >
              Xem tất cả sản phẩm
            </Link>
          </div>

          <div className="mt-6 flex gap-3 overflow-x-auto pb-2 lg:justify-between">
            {SHOP_ENTRIES.map((entry) => (
              <Link
                key={entry.label}
                to={entry.to}
                className="group flex w-20 shrink-0 flex-col items-center gap-2 text-center lg:w-auto lg:flex-1"
              >
                <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl bg-white transition-transform duration-200 group-hover:-translate-y-0.5 sm:h-[72px] sm:w-[72px]">
                  <img
                    src={entry.img}
                    alt={entry.label}
                    loading="lazy"
                    className="h-full w-full object-contain mix-blend-multiply brightness-105 contrast-105 saturate-125"
                  />
                </span>
                <span className="line-clamp-2 text-xs font-semibold leading-snug text-[#2b5278] transition-colors group-hover:text-[#a52e45]">
                  {entry.label}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 3. KHU ƯU ĐÃI NỔI BẬT */}
        <section className="mt-12" aria-labelledby="heading-notable-deals">
          <ScrollReveal>
            <div className="relative overflow-hidden rounded-2xl bg-[#a52e45] p-4 shadow-sm sm:p-6">
              {/* Thanh tiêu đề ưu đãi */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#ead8b1] px-2.5 py-1 text-xs font-extrabold uppercase tracking-wide text-[#2b5278]">
                    <Flame className="h-3.5 w-3.5 text-[#a52e45]" aria-hidden="true" />
                    Ưu đãi nổi bật
                  </span>
                  <h2
                    id="heading-notable-deals"
                    className="font-display text-lg font-extrabold uppercase tracking-tight text-white sm:text-xl"
                  >
                    Săn deal công nghệ — Tiết kiệm rõ ràng mỗi ngày
                  </h2>
                </div>

                <Link
                  to="/uu-dai"
                  className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-[#ead8b1] transition-colors hover:text-white sm:text-sm"
                >
                  Xem tất cả ưu đãi
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              {/* Dải thẻ sản phẩm ưu đãi */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => scrollDeals('left')}
                  aria-label="Xem ưu đãi trước"
                  className="hidden lg:flex absolute -left-3 top-1/2 z-10 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-md transition hover:bg-[#ead8b1] hover:text-[#2b5278]"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>

                <div
                  ref={dealsCarouselRef}
                  className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 scrollbar-none sm:gap-3.5"
                >
                  {dealProducts.map((deal) => {
                    const discount = calcDiscountPercent(deal.price, deal.originalPrice)
                    const savings =
                      deal.originalPrice && deal.originalPrice > deal.price
                        ? deal.originalPrice - deal.price
                        : 0
                    const thumb = getDealThumb(deal)

                    return (
                      <Link
                        key={deal.id}
                        to={`/san-pham/${deal.id}`}
                        className="group flex w-[210px] shrink-0 snap-start flex-col justify-between rounded-xl bg-white p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg sm:w-[235px]"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            {discount !== null ? (
                              <span className="inline-block rounded bg-[#a52e45] px-2 py-0.5 text-[11px] font-extrabold text-white tabular-nums">
                                -{discount}%
                              </span>
                            ) : (
                              <span />
                            )}
                            <span className="text-[11px] font-semibold text-[#61787b]">
                              {deal.brand}
                            </span>
                          </div>

                          <div className="mt-2 flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-lg bg-white p-2">
                            <img
                              src={thumb}
                              alt={deal.name}
                              loading="lazy"
                              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>

                          <h3 className="mt-2.5 line-clamp-2 font-display text-sm font-bold leading-snug text-slate-900 group-hover:text-[#2b5278]">
                            {deal.name}
                          </h3>
                          <p className="mt-1 line-clamp-1 text-[11px] text-[#61787b]">
                            {deal.shortSpec}
                          </p>
                        </div>

                        <div className="mt-3 border-t border-slate-100 pt-2.5">
                          <div className="flex items-baseline gap-2">
                            <span className="text-base font-extrabold text-[#a52e45] tabular-nums">
                              {formatVnd(deal.price)}
                            </span>
                            {deal.originalPrice && (
                              <span className="text-xs text-slate-400 line-through tabular-nums">
                                {formatVnd(deal.originalPrice)}
                              </span>
                            )}
                          </div>
                          {savings > 0 && (
                            <p className="mt-1 text-[11px] font-semibold text-[#2b5278] tabular-nums">
                              Tiết kiệm {formatVnd(savings)}
                            </p>
                          )}
                        </div>
                      </Link>
                    )
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => scrollDeals('right')}
                  aria-label="Xem thêm ưu đãi"
                  className="hidden lg:flex absolute -right-3 top-1/2 z-10 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-md transition hover:bg-[#ead8b1] hover:text-[#2b5278]"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* 4. KHÁM PHÁ SẢN PHẨM THEO NHU CẦU (2x2 ảnh bối cảnh) */}
        <section className="mt-14" aria-labelledby="heading-choose-by-need">
          <ScrollReveal>
            <div className="flex items-baseline justify-between gap-4">
              <h2
                id="heading-choose-by-need"
                className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
              >
                Chọn theo nhu cầu
              </h2>
              <Link
                to="/ho-tro"
                className="text-xs font-semibold text-[#2b5278] hover:text-[#a52e45] hover:underline sm:text-sm"
              >
                Tư vấn chọn máy
              </Link>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {NEED_GROUPS.map((group) => (
                <Link
                  key={group.title}
                  to={group.to}
                  className="group grid overflow-hidden rounded-xl border border-[#61787b]/30 bg-[#ead8b1]/15 transition-colors hover:border-[#2b5278] sm:grid-cols-12"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-slate-200 sm:col-span-5 sm:aspect-auto">
                    <img
                      src={group.img}
                      alt={group.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-col justify-center p-5 sm:col-span-7">
                    <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-[#2b5278]">
                      {group.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {group.desc}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#a52e45]">
                      Khám phá ngay
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </ScrollReveal>
        </section>
      </div>

      {/* 5. SẢN PHẨM ĐƯỢC QUAN TÂM (Amazon/Best Buy thực dụng) */}
      <section
        className="mt-14 border-y border-[#61787b]/25 bg-[#ead8b1]/15"
        aria-labelledby="heading-featured-products"
      >
        <div className="mx-auto max-w-[1440px] px-3.5 py-12 sm:px-7 lg:px-12">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="flex flex-wrap items-center gap-4">
              <h2
                id="heading-featured-products"
                className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
              >
                Sản phẩm được quan tâm
              </h2>
              <div role="tablist" aria-label="Nhóm sản phẩm" className="flex gap-1.5">
                {[
                  { id: 'bestseller' as const, label: 'Bán chạy' },
                  { id: 'new' as const, label: 'Hàng mới' },
                  { id: 'deal' as const, label: 'Đang ưu đãi' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                      activeTab === tab.id
                        ? 'bg-[#2b5278] text-white'
                        : 'bg-white text-slate-700 hover:bg-slate-200/60'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollCarousel('prev')}
                aria-label="Sản phẩm trước"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel('next')}
                aria-label="Sản phẩm tiếp theo"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={carouselRef}
            className="mt-6 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-3"
          >
            {displayedProducts.map((product) => (
              <div
                key={product.id}
                className="w-[270px] shrink-0 snap-start sm:w-[290px] lg:w-[300px]"
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Ghi chú demo: Giá bán, đánh giá và tình trạng hàng trên trang là dữ liệu mẫu. Hiệu ứng chuyển động tôn trọng cài đặt giảm chuyển động của thiết bị.
          </p>
        </div>
      </section>

      {/* 6. MỘT SECTION KỂ CHUYỆN SẢN PHẨM (Apple/Samsung editorial) */}
      <div className="mx-auto mt-14 max-w-[1440px] px-3.5 sm:px-7 lg:px-12">
        <ScrollReveal>
          <section
            className="relative flex min-h-[440px] items-center overflow-hidden rounded-2xl bg-[#1b2b3c] text-white lg:min-h-[520px]"
            aria-labelledby="heading-editorial-story"
          >
            <img
              src="/images/hero-workspace.jpg"
              alt="Góc làm việc từ xa đồng bộ với màn hình QHD và PC"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-transparent"
            />
            <div className="relative z-10 max-w-lg px-6 py-14 sm:px-10 lg:px-14">
              <h2
                id="heading-editorial-story"
                className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:leading-[1.15]"
              >
                Một góc làm việc gọn gàng cho cả ngày tập trung.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-white/85">
                Kết hợp màn hình QHD USB-C, bàn phím cơ gõ êm và chuột công thái học cho không gian làm việc từ xa.
              </p>
              <div className="mt-7">
                <Link
                  to="/laptop-phu-kien?need=remote-work"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-7 py-2.5 text-sm font-bold text-[#2b5278] transition-colors hover:bg-slate-100"
                >
                  Xem thiết bị làm việc từ xa
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>
        </ScrollReveal>
      </div>

      {/* 7. BUILD PC VÀ HỖ TRỢ THEO BEST BUY */}
      <section className="bg-white" aria-labelledby="heading-build-pc-home">
        <div className="mx-auto max-w-[1440px] px-3.5 py-14 sm:px-7 lg:px-12">
          <ScrollReveal>
            <div className="grid items-center overflow-hidden rounded-2xl bg-[#2b5278] text-white lg:grid-cols-12">
              <div className="p-7 sm:p-10 lg:col-span-6">
                <h2
                  id="heading-build-pc-home"
                  className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl"
                >
                  Tự Build PC theo nhu cầu &amp; ngân sách
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base">
                  Chọn nhanh cấu hình gợi ý cho học tập, gaming hoặc sáng tạo nội dung, hoặc tự
                  phối từng linh kiện với công cụ kiểm tra tương thích socket, RAM và công suất nguồn.
                </p>
                <div className="mt-6">
                  <Link
                    to="/build-pc"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#a52e45] px-7 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#8c2438]"
                  >
                    Bắt đầu Build PC
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
              <div className="lg:col-span-6">
                <img
                  src="/images/build-pc-showcase.jpg"
                  alt="Bộ PC lắp ráp tại JATech"
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            </div>
          </ScrollReveal>

          {/* Hàng hỗ trợ ngắn */}
          <div className="mt-10 grid gap-6 border-t border-slate-200 pt-8 md:grid-cols-3">
            <Link to="/ho-tro" className="group block">
              <h3 className="font-display text-sm font-bold text-slate-900 group-hover:text-[#a52e45]">
                Tư vấn cấu hình
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Gợi ý laptop và bộ PC theo mục đích học tập, văn phòng, IT hoặc làm việc từ xa.
              </p>
            </Link>
            <Link to="/build-pc" className="group block">
              <h3 className="font-display text-sm font-bold text-slate-900 group-hover:text-[#a52e45]">
                Kiểm tra tương thích
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Đối chiếu socket CPU/Mainboard, chuẩn RAM và công suất nguồn ngay trong công cụ Build PC.
              </p>
            </Link>
            <Link to="/ho-tro" className="group block">
              <h3 className="font-display text-sm font-bold text-slate-900 group-hover:text-[#a52e45]">
                Giao hàng và bảo hành
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Xem thông tin dự kiến và câu hỏi thường gặp về quy trình hỗ trợ sau mua.
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* Nút lên đầu trang khi cuộn */}
      {pastHero && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Lên đầu trang"
          className="fixed bottom-6 right-6 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#2b5278]/90 text-white shadow-md backdrop-blur-xs transition-colors hover:bg-[#a52e45]"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}
    </div>
  )
}
