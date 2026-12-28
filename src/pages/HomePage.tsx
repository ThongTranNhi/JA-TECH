import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, ChevronLeft, ChevronRight, Flame } from 'lucide-react'
import { PRODUCTS } from '../data/products'
import { calcDiscountPercent, formatVnd } from '../utils/format'
import { ScrollReveal } from '../components/ScrollReveal'
import FeaturesTutti from '../components/FeaturesTutti'
import CarCategoriesTorvex from '../components/CarCategoriesTorvex'
import ProductShelves from '../components/ProductShelves'
import { useScrollState } from '../hooks/useMotion'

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

export function HomePage() {
  const { pastHero } = useScrollState(24)

  const heroFrameRef = useRef<HTMLElement>(null)
  const heroBgRef = useRef<HTMLDivElement>(null)
  const section1Ref = useRef<HTMLElement>(null)
  const pcGamingEntryRef = useRef<HTMLAnchorElement>(null)
  const watchEntryRef = useRef<HTMLAnchorElement>(null)
  const dealsCarouselRef = useRef<HTMLDivElement>(null)

  const dealProducts = Array.from(
    new Map(
      PRODUCTS.filter(
        (p) =>
          p.category === 'laptop' &&
          p.originalPrice !== undefined &&
          p.originalPrice > p.price,
      ).map((p) => [p.id, p]),
    ).values(),
  ).slice(0, 12)

  const getDealThumb = (deal: (typeof PRODUCTS)[number]) => deal.image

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

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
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
      if (reducedMotion || Math.abs(diff) < 0.3) {
        currentY = targetY
        rafId = 0
      } else {
        currentY += diff * 0.18
        rafId = window.requestAnimationFrame(renderFrame)
      }

      const progress = Math.min(1, Math.max(0, currentY / 450))
      const leftInset = progress * maxLeftInsetPx
      const rightInset = progress * maxRightInsetPx
      const parallaxY =
        isMobile || reducedMotion
          ? '0.00'
          : Math.min(26, Math.max(0, currentY * 0.06)).toFixed(2)
      const scale = isMobile || reducedMotion ? '1' : '1.03'
      const radius = isMobile ? 0 : progress * 20

      frameEl.style.clipPath = `inset(0px ${rightInset.toFixed(2)}px 0px ${leftInset.toFixed(2)}px round ${radius.toFixed(1)}px)`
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
  function scrollToTop() {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  return (
    <div className="overflow-x-clip bg-white">
      {/* 1. HERO TRUNG TÂM THEO BẢNG MÀU JATECH */}
      <section
        ref={heroFrameRef}
        className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden bg-jt-navy text-jt-sand will-change-[clip-path]"
      >
        <div
          ref={heroBgRef}
          aria-hidden="true"
          className="absolute inset-0 will-change-transform"
        >
          <img
            src="/images/hero-jatech-centered.png"
            alt="Góc setup PC, màn hình và laptop tại JATech"
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover contrast-110 saturate-110 object-[64%_center] sm:object-center"
          />
        </div>

        {/* Lớp phủ tối bằng màu trong bảng palette JATech (#48817D, #48817D) để tăng tương phản vùng chữ */}
        <div
          aria-hidden="true"
          className="hidden"
        />
        <div
          aria-hidden="true"
          className="hidden"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 pt-24 pb-14 text-center sm:px-8 sm:pt-28 sm:pb-16 lg:-translate-x-[5.5vw] lg:-translate-y-[15dvh] lg:px-12">
          <ScrollReveal>
            <div className="mx-auto max-w-2xl">
              <div className="mb-2.5 font-display text-xl font-bold tracking-wide text-jt-sand sm:text-2xl"><span className="text-jt-burgundy">JA</span>Tech</div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-jt-sand sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
                Công nghệ phù hợp với cách bạn làm việc.
              </h1>
              <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-jt-sand/90 sm:text-base">
                Linh kiện PC, laptop và thiết bị thông minh cho học tập, công việc và giải trí.
              </p>
              <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <a
                  href="#kham-pha-ngay"
                  className="inline-flex min-h-[46px] w-full items-center justify-center rounded-full bg-jt-burgundy px-8 py-2.5 text-sm font-bold text-jt-sand transition-colors hover:bg-jt-terracotta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-sand sm:w-auto"
                >
                  Khám phá sản phẩm
                </a>
                <Link
                  to="/build-pc"
                  className="inline-flex min-h-[46px] w-full items-center justify-center rounded-full border border-jt-sand bg-transparent px-8 py-2.5 text-sm font-semibold text-jt-sand transition-colors hover:bg-jt-sand/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-sand sm:w-auto"
                >
                  Build PC
                </Link>
              </div>
            </div>
          </ScrollReveal>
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
              to="/linh-kien-pc"
              className="text-xs font-semibold text-black hover:text-black hover:underline sm:text-sm"
            >
              Xem tất cả sản phẩm
            </Link>
          </div>

          <div className="mt-6 flex gap-2.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:justify-between">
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
                className="group flex w-[72px] shrink-0 flex-col items-center gap-2 text-center lg:w-auto lg:min-w-0 lg:flex-1"
              >
                <span className={`flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-jt-slate/15 p-1.5 transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none xl:h-[68px] xl:w-[68px] ${entry.tileBg}`}>
                  <img
                    src={entry.img}
                    alt={entry.label}
                    loading="lazy"
                    decoding="async"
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
            <div className="overflow-hidden rounded-2xl bg-jt-burgundy p-4 shadow-sm sm:p-5">
              {/* Thanh tiêu đề trên cùng */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
                <div className="flex flex-wrap items-center gap-3">
                  <h2
                    id="heading-notable-deals"
                    className="font-display text-lg font-extrabold uppercase tracking-wide text-white sm:text-2xl"
                  >
                    Ưu đãi công nghệ — Giá tốt hôm nay
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-jt-sand px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-black">
                    <Flame className="h-3.5 w-3.5 text-black" aria-hidden="true" />
                    Dữ liệu ưu đãi mẫu
                  </span>
                </div>

                <Link
                  to="/uu-dai"
                  className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-white hover:text-jt-sand sm:text-sm"
                >
                  Xem tất cả ưu đãi
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              {/* Hàng carousel 6 thẻ sản phẩm Laptop nền trắng */}
              <div className="relative px-1 md:px-12">
                <button
                  type="button"
                  onClick={() => scrollDeals('left')}
                  aria-label="Xem ưu đãi trước"
                  className="hidden md:flex absolute left-0 top-1/2 z-10 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-jt-slate/20 bg-white text-black shadow-md transition-colors hover:bg-jt-sand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>

                <div
                  ref={dealsCarouselRef}
                  className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 scrollbar-none"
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
                        className="group flex w-[62%] shrink-0 snap-start flex-col justify-between rounded-xl bg-white p-3.5 shadow-xs transition-transform duration-[180ms] hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none sm:w-[215px] lg:w-[calc((100%-48px)/5)] xl:w-[calc((100%-60px)/6)]"
                      >
                        <div>
                          <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-lg bg-white p-1.5">
                            {discount !== null && (
                              <span className="pointer-events-none absolute left-1 top-1 z-10 rounded bg-jt-burgundy px-2 py-0.5 text-[11px] font-extrabold text-white tabular-nums">
                                -{discount}%
                              </span>
                            )}
                            <img
                              src={thumb}
                              alt={deal.name}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-contain transition-transform duration-[180ms] group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                            />
                          </div>

                          <h3 className="mt-2.5 line-clamp-2 min-h-[2.4rem] font-display text-[13px] font-bold leading-snug text-black group-hover:text-jt-burgundy">
                            {deal.name}
                          </h3>
                          <p className="mt-1 line-clamp-1 text-[11px] text-jt-slate">
                            {deal.brand} • {deal.shortSpec}
                          </p>
                        </div>

                        <div className="mt-2.5 pt-1.5">
                          <p className="text-base font-extrabold text-jt-burgundy tabular-nums">
                            {formatVnd(deal.price)}
                          </p>
                          {deal.originalPrice && (
                            <p className="mt-0.5 text-xs text-jt-slate/70 line-through tabular-nums">
                              {formatVnd(deal.originalPrice)}
                            </p>
                          )}
                          <div className="mt-2.5 rounded-full bg-jt-slate/10 px-2.5 py-1 text-center text-[11px] font-semibold text-black tabular-nums">
                            {savings > 0 ? `Tiết kiệm ${formatVnd(savings)}` : deal.stockStatus}
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => scrollDeals('right')}
                  aria-label="Xem thêm ưu đãi"
                  className="hidden md:flex absolute right-0 top-1/2 z-10 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-jt-slate/20 bg-white text-black shadow-md transition-colors hover:bg-jt-sand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* 4. KHÁM PHÁ SẢN PHẨM THEO NHU CẦU (FeaturesTutti mosaic) */}
        <FeaturesTutti />
      </div>

      {/* 5. SẢN PHẨM ĐƯỢC QUAN TÂM (Torvex slanted sticky-scroll panels) */}
      <CarCategoriesTorvex />

      {/* 6. KỆ SẢN PHẨM THEO NHÓM */}
      <ProductShelves />

      {/* Nút lên đầu trang khi cuộn */}
      {pastHero && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Lên đầu trang"
          className="fixed bottom-6 right-6 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full bg-jt-burgundy/90 text-white shadow-md backdrop-blur-xs transition-colors hover:bg-jt-burgundy"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}
    </div>
  )
}
