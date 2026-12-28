import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUp, ChevronLeft, ChevronRight, Flame } from 'lucide-react'
import { CatalogStatus } from '../components/CatalogStatus'
import { ProductCard } from '../components/ProductCard'
import { ScrollReveal } from '../components/ScrollReveal'
import { useScrollState } from '../hooks/useMotion'
import { useCatalog } from '../hooks/useCatalog'
import { calcDiscountPercent, formatVnd } from '../utils/format'

const SHOP_ENTRIES = [
  { label: 'Laptop', img: '/images/cat-laptop.webp', to: '/laptop-phu-kien?category=laptop', tileBg: 'bg-jt-navy-pastel' },
  { label: 'PC Gaming', img: '/images/products/pc-gaming/pc-cyberpower-rtx.png', to: '/linh-kien-pc?category=pc-gaming', tileBg: 'bg-jt-burgundy-pastel' },
  { label: 'Build PC', img: '/images/cat-build-pc.webp', to: '/build-pc', tileBg: 'bg-jt-burgundy-pastel' },
  { label: 'Màn hình', img: '/images/cat-monitor.webp', to: '/laptop-phu-kien?category=monitor', tileBg: 'bg-jt-sand-pastel' },
  { label: 'Mainboard', img: '/images/cat-mainboard.webp', to: '/linh-kien-pc?category=mainboard', tileBg: 'bg-jt-slate-pastel' },
  { label: 'CPU', img: '/images/cat-cpu.jpg', to: '/linh-kien-pc?category=cpu', tileBg: 'bg-jt-slate-pastel' },
  { label: 'VGA', img: '/images/cat-vga.webp', to: '/linh-kien-pc?category=gpu', tileBg: 'bg-jt-slate-pastel' },
  { label: 'RAM', img: '/images/ram-product.jpg', to: '/linh-kien-pc?category=ram', tileBg: 'bg-jt-slate-pastel' },
  { label: 'Ổ cứng', img: '/images/cat-ssd.webp', to: '/linh-kien-pc?category=storage', tileBg: 'bg-jt-slate-pastel' },
  { label: 'Chuột', img: '/images/cat-mouse.jpg', to: '/laptop-phu-kien?category=peripherals&q=Chuột', tileBg: 'bg-jt-sand-pastel' },
  { label: 'Bàn phím', img: '/images/cat-keyboard.webp', to: '/laptop-phu-kien?category=peripherals&q=Bàn+phím', tileBg: 'bg-jt-sand-pastel' },
  { label: 'Nguồn', img: '/images/cat-psu.jpg', to: '/linh-kien-pc?category=psu-case-cooling&q=Nguồn', tileBg: 'bg-jt-slate-pastel' },
  { label: 'Case', img: '/images/cat-case.jpg', to: '/linh-kien-pc?category=psu-case-cooling&q=Case', tileBg: 'bg-jt-slate-pastel' },
  { label: 'Tản nhiệt', img: '/images/cat-build-pc.webp', to: '/linh-kien-pc?category=psu-case-cooling&q=Tản', tileBg: 'bg-jt-slate-pastel' },
  { label: 'Đồng hồ', img: '/images/cat-watch.jpg', to: '/laptop-phu-kien?category=smartwatch', tileBg: 'bg-jt-terracotta-pastel' },
  { label: 'Kính thông minh', img: '/images/cat-glasses.webp', to: '/laptop-phu-kien?category=smartglasses', tileBg: 'bg-jt-terracotta-pastel' },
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
  const { snapshot: { products }, status } = useCatalog()
  const { pastHero } = useScrollState(24)

  const heroFrameRef = useRef<HTMLElement>(null)
  const heroBgRef = useRef<HTMLDivElement>(null)
  const section1Ref = useRef<HTMLElement>(null)
  const pcGamingEntryRef = useRef<HTMLAnchorElement>(null)
  const watchEntryRef = useRef<HTMLAnchorElement>(null)
  const dealsCarouselRef = useRef<HTMLDivElement>(null)
  const carouselRef = useRef<HTMLDivElement>(null)

  const displayedProducts = products.filter((p) => p.tags.includes(activeTab)).slice(0, 12)

  const dealProducts = products.filter((p) => p.originalPrice !== undefined && p.originalPrice > p.price).slice(0, 10)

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

    let maxLeftInsetPx = 48
    let maxRightInsetPx = 48
    let isMobile = window.innerWidth < 768

    const measureTargetInset = () => {
      isMobile = window.innerWidth < 768
      const viewportWidth = document.documentElement.clientWidth
      const leftCardRect = pcGamingEntryRef.current?.getBoundingClientRect()
      const rightCardRect = watchEntryRef.current?.getBoundingClientRect()
      const sectionRect = section1Ref.current?.getBoundingClientRect()

      if (
        !isMobile &&
        window.innerWidth >= 1024 &&
        leftCardRect &&
        rightCardRect &&
        rightCardRect.right > leftCardRect.left
      ) {
        maxLeftInsetPx = Math.max(0, leftCardRect.left)
        maxRightInsetPx = Math.max(0, viewportWidth - rightCardRect.right)
      } else if (sectionRect) {
        maxLeftInsetPx = Math.max(0, sectionRect.left)
        maxRightInsetPx = Math.max(0, viewportWidth - sectionRect.right)
      } else {
        const fallback = window.innerWidth >= 640 ? 28 : 14
        maxLeftInsetPx = fallback
        maxRightInsetPx = fallback
      }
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

      const progress = Math.min(1, Math.max(0, currentY / 450))
      const leftInset = progress * maxLeftInsetPx
      const rightInset = progress * maxRightInsetPx
      const parallaxY = isMobile ? '0.00' : Math.min(26, Math.max(0, currentY * 0.06)).toFixed(2)
      const scale = isMobile ? '1' : '1.03'

      frameEl.style.clipPath = `inset(0px ${rightInset.toFixed(2)}px 0px ${leftInset.toFixed(2)}px)`
      bgEl.style.transform = `translate3d(0, ${parallaxY}px, 0) scale(${scale})`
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
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' && section1Ref.current
        ? new ResizeObserver(() => {
            measureTargetInset()
            renderFrame()
          })
        : null
    if (resizeObserver && section1Ref.current) {
      resizeObserver.observe(section1Ref.current)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      resizeObserver?.disconnect()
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
        className="relative flex min-h-[100dvh] w-full items-center overflow-hidden bg-jt-navy text-white will-change-[clip-path]"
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

        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 pt-28 pb-16 sm:px-12 lg:pl-44 lg:pr-16 lg:pt-32">
          <div className="max-w-md lg:max-w-lg">
            <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.1]">
              Build sức mạnh theo cách của bạn
            </h1>
            <p className="mt-4 text-base leading-relaxed text-white/90 sm:text-lg">
              Linh kiện PC, laptop và thiết bị thông minh phù hợp với học tập, công việc và giải trí.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#kham-pha-ngay"
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-jt-sand/85 bg-transparent px-7 py-2.5 text-sm font-semibold text-jt-sand transition-colors hover:bg-jt-sand hover:text-black"
              >
                Khám phá sản phẩm
              </a>
              <Link
                to="/build-pc"
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-jt-burgundy px-7 py-2.5 text-sm font-bold text-white transition-colors hover:bg-jt-terracotta"
              >
                Build PC
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Lối vào danh mục */}
      <div
        id="kham-pha-ngay"
        className="mx-auto mt-6 max-w-[1440px] scroll-mt-24 px-3.5 sm:mt-8 sm:px-7 lg:px-12"
      >
        {/* 6 nhóm mua sắm chính */}
        <section
          ref={section1Ref}
          className="mt-10 border-b border-jt-slate/25 pb-10"
          aria-labelledby="heading-shop-entries"
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="heading-shop-entries"
              className="font-display text-xl font-bold tracking-tight text-black sm:text-2xl"
            >
              Khám phá danh mục
            </h2>
            <Link
              to="/tim-kiem"
              className="text-xs font-semibold text-black hover:text-black hover:underline sm:text-sm"
            >
              Xem tất cả sản phẩm
            </Link>
          </div>

          <div className="mt-6 flex gap-3 overflow-x-auto pb-2 lg:justify-between">
            {SHOP_ENTRIES.map((entry) => (
              <Link
                key={entry.label}
                ref={
                  entry.label === 'PC Gaming'
                    ? pcGamingEntryRef
                    : entry.label === 'Đồng hồ'
                      ? watchEntryRef
                      : undefined
                }
                to={entry.to}
                className="group flex w-20 shrink-0 flex-col items-center gap-2 text-center lg:w-auto lg:flex-1"
              >
                <span className={`flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-jt-slate/15 p-1.5 transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none sm:h-[72px] sm:w-[72px] ${entry.tileBg}`}>
                  <img
                    src={entry.img}
                    alt={entry.label}
                    loading="lazy"
                    className="h-full w-full object-contain mix-blend-multiply brightness-105 contrast-105 saturate-110"
                  />
                </span>
                <span className="line-clamp-2 text-xs font-semibold leading-snug text-black transition-colors group-hover:text-black">
                  {entry.label}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 3. KHU ƯU ĐÃI CÔNG NGHỆ */}
        <section className="mt-14" aria-labelledby="heading-notable-deals">
          <ScrollReveal>
            <div className="overflow-hidden rounded-2xl border-t-4 border-jt-terracotta bg-jt-burgundy p-4 shadow-sm sm:p-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-stretch lg:gap-6">
                {/* Banner ưu đãi chính bên trái (25–30% trên desktop, đưa lên trên ở tablet/mobile) */}
                <div className="flex flex-col justify-between gap-5 lg:w-[27%] lg:min-w-[260px] lg:max-w-[330px] lg:shrink-0 lg:py-2">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-jt-sand px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-black">
                      <Flame className="h-3.5 w-3.5 text-black" aria-hidden="true" />
                      Dữ liệu ưu đãi mẫu
                    </span>
                    <h2
                      id="heading-notable-deals"
                      className="mt-3 font-display text-2xl font-extrabold tracking-tight text-jt-sand sm:text-3xl"
                    >
                      Ưu đãi công nghệ
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-white/90">
                      Tổng hợp linh kiện PC, laptop và màn hình đang có mức tiết kiệm rõ ràng trong danh mục demo của JATech.
                    </p>
                  </div>

                  <div>
                    <Link
                      to="/uu-dai"
                      className="inline-flex items-center gap-2 rounded-xl bg-jt-sand px-4 py-2.5 text-sm font-bold text-black transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
                    >
                      Xem tất cả ưu đãi
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                {/* Carousel sản phẩm bên phải trên nền sáng */}
                <div className="relative min-w-0 flex-1 rounded-xl bg-white/90 p-3 sm:p-4">
                  <button
                    type="button"
                    onClick={() => scrollDeals('left')}
                    aria-label="Xem ưu đãi trước"
                    className="hidden md:flex absolute left-2 top-1/2 z-10 h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-jt-sand/40 bg-jt-navy text-white shadow-sm transition-colors hover:bg-jt-terracotta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-navy motion-reduce:transition-none"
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

                      return (
                        <Link
                          key={deal.id}
                          to={`/san-pham/${deal.slug}`}
                          className="group flex w-[62%] shrink-0 snap-start flex-col justify-between rounded-xl border border-jt-sand bg-jt-sand-pastel p-3.5 shadow-xs transition-colors duration-[180ms] hover:border-jt-terracotta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-navy motion-reduce:transition-none sm:w-[235px] lg:w-[232px] xl:w-[242px]"
                        >
                          <div>
                            <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-lg bg-white p-2">
                              {discount !== null && (
                                <span className="pointer-events-none absolute left-1.5 top-1.5 z-10 rounded bg-jt-navy px-2 py-0.5 text-[11px] font-extrabold text-white tabular-nums">
                                  -{discount}%
                                </span>
                              )}
                              <img
                                src={deal.image || undefined}
                                alt={deal.name}
                                loading="lazy"
                                className="h-full w-full object-contain transition-transform duration-[180ms] group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                              />
                            </div>

                            <h3 className="mt-2.5 line-clamp-2 font-display text-sm font-bold leading-snug text-black group-hover:text-black">
                              {deal.name}
                            </h3>
                            <p className="mt-1 line-clamp-1 text-xs text-jt-slate">
                              {deal.shortSpec}
                            </p>
                          </div>

                          <div className="mt-3 border-t border-jt-slate/10 pt-2.5">
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="text-base font-extrabold text-jt-burgundy tabular-nums">
                                {formatVnd(deal.price)}
                              </span>
                              {deal.originalPrice && (
                                <span className="text-xs text-jt-slate/70 line-through tabular-nums">
                                  {formatVnd(deal.originalPrice)}
                                </span>
                              )}
                            </div>
                            {savings > 0 && (
                              <p className="mt-1 text-xs font-semibold text-jt-terracotta tabular-nums">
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
                    className="hidden md:flex absolute right-2 top-1/2 z-10 h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-jt-sand/40 bg-jt-navy text-white shadow-sm transition-colors hover:bg-jt-terracotta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-navy motion-reduce:transition-none"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* 4. KHÁM PHÁ SẢN PHẨM THEO NHU CẦU (Apple + Samsung editorial campaign grid) */}
        <section className="mt-16 sm:mt-20" aria-labelledby="heading-choose-by-need">
          <ScrollReveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2
                  id="heading-choose-by-need"
                  className="font-display text-2xl font-extrabold tracking-tight text-black sm:text-3xl"
                >
                  Chọn theo nhu cầu
                </h2>
                <p className="mt-1.5 text-sm text-jt-slate">
                  Giải pháp PC, laptop và góc làm việc theo từng mục đích sử dụng.
                </p>
              </div>
              <Link
                to="/ho-tro"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-black hover:text-jt-burgundy hover:underline sm:text-sm"
              >
                Tư vấn chọn máy
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </ScrollReveal>

          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:gap-6">
            {NEED_GROUPS.map((group, idx) => (
              <ScrollReveal key={group.title} delayMs={idx * 100}>
                <Link
                  to={group.to}
                  className="group relative flex min-h-[320px] flex-col justify-end overflow-hidden rounded-2xl bg-jt-navy sm:min-h-[380px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-burgundy"
                >
                  <img
                    src={group.img}
                    alt={group.title}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
                  />
                  <div className="relative z-10 p-6 sm:p-8">
                    <h3 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-[1.75rem]">
                      {group.title}
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-white/85">
                      {group.desc}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors group-hover:bg-jt-burgundy">
                      Khám phá ngay
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </section>
      </div>

      {/* 5. SẢN PHẨM ĐƯỢC QUAN TÂM (Amazon/Best Buy thực dụng) */}
      <section
        className="mt-16 border-y border-jt-slate/25 bg-jt-slate-tint sm:mt-20"
        aria-labelledby="heading-featured-products"
      >
        <div className="mx-auto max-w-[1440px] px-3.5 py-14 sm:px-7 lg:px-12">
          <ScrollReveal>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-jt-slate/25 pb-4">
              <div className="flex flex-wrap items-center gap-4">
                <h2
                  id="heading-featured-products"
                  className="font-display text-xl font-bold tracking-tight text-black sm:text-2xl"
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
                          ? 'bg-jt-navy text-white'
                          : 'bg-white text-black hover:bg-jt-slate/25/60'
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
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-jt-slate/35 bg-white text-black hover:bg-jt-sand/15"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarousel('next')}
                  aria-label="Sản phẩm tiếp theo"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-jt-slate/35 bg-white text-black hover:bg-jt-sand/15"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <CatalogStatus />
            {status === 'ready' && displayedProducts.length === 0 && (
              <p className="py-6 text-center text-sm text-jt-slate">Chưa có sản phẩm trong nhóm này.</p>
            )}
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
          </ScrollReveal>
        </div>
      </section>

      {/* 6. BUILD PC VÀ HỖ TRỢ (Apple/Samsung editorial + Best Buy) */}
      <section className="bg-white" aria-labelledby="heading-build-pc-home">
        <div className="mx-auto max-w-[1440px] px-3.5 py-16 sm:px-7 sm:py-20 lg:px-12">
          <ScrollReveal>
            <div className="grid items-stretch overflow-hidden rounded-2xl bg-jt-navy text-white lg:min-h-[420px] lg:grid-cols-12">
              <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-6 lg:p-14">
                <h2
                  id="heading-build-pc-home"
                  className="font-display text-3xl font-extrabold tracking-tight text-jt-sand sm:text-4xl lg:leading-[1.15]"
                >
                  Tự Build PC theo nhu cầu &amp; ngân sách
                </h2>
                <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-jt-sand/90 sm:text-base">
                  Chọn nhanh cấu hình gợi ý cho học tập, gaming hoặc sáng tạo nội dung, hoặc tự
                  phối từng linh kiện với công cụ kiểm tra tương thích socket, RAM và công suất nguồn.
                </p>
                <div className="mt-7">
                  <Link
                    to="/build-pc"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-jt-burgundy px-7 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-jt-terracotta"
                  >
                    Bắt đầu Build PC
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
              <div className="relative min-h-[260px] overflow-hidden lg:col-span-6">
                <img
                  src="/images/build-pc-showcase.jpg"
                  alt="Bộ PC lắp ráp tại JATech"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </ScrollReveal>

          {/* Hàng hỗ trợ ngắn */}
          <ScrollReveal delayMs={80}>
            <div className="mt-12 grid gap-6 border-t border-jt-slate/25 pt-8 md:grid-cols-3">
              <Link to="/ho-tro" className="group block">
                <h3 className="font-display text-sm font-bold text-black group-hover:text-jt-burgundy">
                  Tư vấn cấu hình
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-jt-slate">
                  Gợi ý laptop và bộ PC theo mục đích học tập, văn phòng, IT hoặc làm việc từ xa.
                </p>
              </Link>
              <Link to="/build-pc" className="group block">
                <h3 className="font-display text-sm font-bold text-black group-hover:text-jt-burgundy">
                  Kiểm tra tương thích
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-jt-slate">
                  Đối chiếu socket CPU/Mainboard, chuẩn RAM và công suất nguồn ngay trong công cụ Build PC.
                </p>
              </Link>
              <Link to="/ho-tro" className="group block">
                <h3 className="font-display text-sm font-bold text-black group-hover:text-jt-burgundy">
                  Giao hàng và bảo hành
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-jt-slate">
                  Xem thông tin dự kiến và câu hỏi thường gặp về quy trình hỗ trợ sau mua.
                </p>
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Nút lên đầu trang khi cuộn */}
      {pastHero && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Lên đầu trang"
          className="fixed bottom-6 right-6 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full bg-jt-navy/90 text-white shadow-md backdrop-blur-xs transition-colors hover:bg-jt-burgundy"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}
    </div>
  )
}
