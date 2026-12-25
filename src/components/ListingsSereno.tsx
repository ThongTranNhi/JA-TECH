/**
 * Editorial PC Builder Section — "Build một cỗ máy đúng chất của bạn."
 * Tech-magazine + component blueprint workbench aesthetic using strictly JATech's
 * 5-color palette (#a52e45, #2b5278, #61787b, #ead8b1, #bf5c45).
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { PRODUCTS, type NeedId, type Product } from '../data/products'
import { usePrefersReducedMotion } from '../hooks/useMotion'
import { formatVnd } from '../utils/format'

type FilterKey = 'Tất cả' | 'Gaming' | 'Học tập & Văn phòng' | 'Đồ họa & IT'

const FILTERS: FilterKey[] = ['Tất cả', 'Gaming', 'Học tập & Văn phòng', 'Đồ họa & IT']

const FILTER_TO_NEED: Record<Exclude<FilterKey, 'Tất cả'>, NeedId> = {
  Gaming: 'gaming',
  'Học tập & Văn phòng': 'office-study',
  'Đồ họa & IT': 'creator',
}

const STEPS = [
  { num: '01', label: 'Chọn nhu cầu' },
  { num: '02', label: 'Xem cấu hình' },
  { num: '03', label: 'Tùy chỉnh linh kiện' },
]

const BUILT_PC_IMAGES = [
  '/images/products/pc-gaming/pc-cyberpower-rtx.png',
  '/images/products/pc-gaming/pc-gigabyte-white-aio.png',
  '/images/products/pc-gaming/pc-ibuypower-glass.jpg',
  '/images/products/pc-gaming/pc-mesh-aio-360.jpg',
  '/images/products/pc-gaming/pc-evounic-panoramic.png',
  '/images/products/pc-gaming/pc-rainbow-glass.webp',
]

export default function ListingsSereno() {
  const sectionRef = useRef<HTMLElement>(null)
  const towerRef = useRef<HTMLDivElement>(null)
  const gpuRef = useRef<HTMLDivElement>(null)
  const ramRef = useRef<HTMLDivElement>(null)
  const boardRef = useRef<HTMLDivElement>(null)

  const reducedMotion = usePrefersReducedMotion()
  const [inView, setInView] = useState(reducedMotion)
  const [filter, setFilter] = useState<FilterKey>('Tất cả')

  const pcBuilds = useMemo(() => {
    const seenIds = new Set<string>()
    const selected: Product[] = []
    for (const img of BUILT_PC_IMAGES) {
      const found = PRODUCTS.find(
        (p) => p.category === 'pc-gaming' && p.image === img && !seenIds.has(p.id),
      )
      if (found) {
        seenIds.add(found.id)
        selected.push(found)
      }
    }
    return selected
  }, [])

  const filteredBuilds = useMemo(() => {
    if (filter === 'Tất cả') return pcBuilds
    const need = FILTER_TO_NEED[filter]
    return pcBuilds.filter((p) => p.needs.includes(need))
  }, [filter, pcBuilds])

  useEffect(() => {
    if (reducedMotion) {
      setInView(true)
      return
    }
    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          io.disconnect()
        }
      },
      { threshold: 0.12 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [reducedMotion])

  // Subtle GPU-composited parallax for exploded-view cluster (disabled on reduced motion or mobile)
  useEffect(() => {
    if (reducedMotion) {
      ;[towerRef.current, gpuRef.current, ramRef.current, boardRef.current].forEach((el) => {
        if (el) el.style.transform = ''
      })
      return
    }

    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = window.requestAnimationFrame(() => {
        raf = 0
        if (window.innerWidth < 768) return
        const sec = sectionRef.current
        if (!sec) return
        const r = sec.getBoundingClientRect()
        if (r.bottom < 0 || r.top > window.innerHeight) return
        const progress = (window.innerHeight / 2 - (r.top + r.height * 0.3)) / window.innerHeight
        const clamped = Math.max(-1, Math.min(1, progress))

        if (towerRef.current) {
          towerRef.current.style.transform = `translate3d(0, ${(clamped * -8).toFixed(1)}px, 0)`
        }
        if (gpuRef.current) {
          gpuRef.current.style.transform = `translate3d(0, ${(clamped * -16).toFixed(1)}px, 0)`
        }
        if (ramRef.current) {
          ramRef.current.style.transform = `translate3d(0, ${(clamped * 14).toFixed(1)}px, 0)`
        }
        if (boardRef.current) {
          boardRef.current.style.transform = `translate3d(0, ${(clamped * 10).toFixed(1)}px, 0)`
        }
      })
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [reducedMotion])

  const revealStyle = (delayMs: number) =>
    reducedMotion
      ? undefined
      : {
          opacity: inView ? 1 : 0,
          transform: inView ? 'translateY(0)' : 'translateY(18px)',
          transition: `opacity 600ms cubic-bezier(0.22,1,0.36,1) ${delayMs}ms, transform 650ms cubic-bezier(0.22,1,0.36,1) ${delayMs}ms`,
        }

  const featuredBuild = filteredBuilds[0]
  const secondaryHighlight = filteredBuilds[1]
  const remainingBuilds = filteredBuilds.slice(2)

  return (
    <section
      ref={sectionRef}
      id="build-pc-editorial"
      aria-labelledby="heading-build-pc-home"
      className="relative overflow-hidden border-y border-jt-slate/30 bg-jt-sand py-16 text-jt-navy sm:py-20 lg:py-24"
    >
      {/* Blueprint technical grid + corner registration marks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(97,120,123,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(97,120,123,0.16) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-jt-sand to-transparent"
      />

      <div className="relative mx-auto max-w-[1440px] px-4 sm:px-7 lg:px-12">
        {/* Blueprint coordinate bar */}
        <div className="mb-8 flex items-center justify-between border-b border-jt-slate/35 pb-3 text-[11px] font-bold uppercase tracking-[0.18em] text-jt-slate">
          <span className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-jt-burgundy" />
            JATech PC Workbench • Spec 01
          </span>
          <span className="hidden sm:inline">Bản phối cấu hình • Exploded View</span>
          <span>LGA1700 / AM5</span>
        </div>

        {/* Asymmetric Editorial Hero + Exploded-View Hardware Cluster */}
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Cột 1: Tiêu đề lớn & mô tả (trên mobile hiển thị đầu tiên) */}
          <div className="order-1 lg:col-span-5" style={revealStyle(0)}>
            <h2
              id="heading-build-pc-home"
              className="font-display text-4xl font-extrabold leading-[1.04] tracking-tight text-jt-navy sm:text-5xl lg:text-[3.5rem]"
            >
              Build một cỗ máy
              <br />
              <span className="text-jt-burgundy">đúng chất của bạn.</span>
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-jt-navy/85 sm:text-lg">
              Chọn cấu hình theo nhu cầu. Tùy chỉnh linh kiện trong công cụ Build PC.
            </p>

            {/* 3 bước đánh số gọn (trên desktop nằm ngay đây; mobile sẽ xuống dưới hình) */}
            <div className="mt-8 hidden grid-cols-3 gap-4 border-y border-jt-slate/35 py-4 lg:grid">
              {STEPS.map((step) => (
                <div key={step.num}>
                  <span className="block font-display text-xs font-extrabold tracking-widest text-jt-terracotta">
                    {step.num}
                  </span>
                  <span className="mt-1 block text-xs font-bold text-jt-navy">
                    {step.label}
                  </span>
                </div>
              ))}
            </div>

            {/* CTAs trên desktop */}
            <div className="mt-8 hidden flex-wrap items-center gap-3.5 lg:flex">
              <Link
                to="/build-pc"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-jt-burgundy px-7 py-3 text-sm font-bold text-jt-sand transition-colors hover:bg-jt-terracotta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-burgundy"
              >
                Bắt đầu Build PC
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/linh-kien-pc"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-jt-navy/60 px-6 py-3 text-sm font-bold text-jt-navy transition-colors hover:bg-jt-navy hover:text-jt-sand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-navy"
              >
                Khám phá linh kiện
              </Link>
            </div>
          </div>

          {/* Cột 2: Cụm hình Exploded-View (PC Tower + GPU + RAM + Mainboard) */}
          <div className="order-2 lg:col-span-7" style={revealStyle(120)}>
            <div className="relative mx-auto flex min-h-[340px] max-w-[660px] items-center justify-center rounded-2xl border border-jt-slate/35 bg-jt-sand-soft/75 p-6 sm:min-h-[420px] sm:p-10 lg:min-h-[460px]">
              {/* Blueprint corner crosshairs */}
              <span aria-hidden="true" className="absolute left-3 top-3 text-xs font-mono text-jt-slate">+</span>
              <span aria-hidden="true" className="absolute right-3 top-3 text-xs font-mono text-jt-slate">+</span>
              <span aria-hidden="true" className="absolute bottom-3 left-3 text-xs font-mono text-jt-slate">+</span>
              <span aria-hidden="true" className="absolute bottom-3 right-3 text-xs font-mono text-jt-slate">+</span>

              {/* Technical SVG leader lines */}
              <svg
                aria-hidden="true"
                viewBox="0 0 600 400"
                className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block"
              >
                <line x1="140" y1="95" x2="255" y2="155" stroke="#61787b" strokeWidth="1" strokeDasharray="4 4" />
                <circle cx="255" cy="155" r="3" fill="#a52e45" />
                <line x1="455" y1="95" x2="345" y2="165" stroke="#61787b" strokeWidth="1" strokeDasharray="4 4" />
                <circle cx="345" cy="165" r="3" fill="#a52e45" />
                <line x1="150" y1="315" x2="265" y2="255" stroke="#61787b" strokeWidth="1" strokeDasharray="4 4" />
                <circle cx="265" cy="255" r="3" fill="#2b5278" />
              </svg>

              {/* Center PC Tower */}
              <div ref={towerRef} className="relative z-10 w-[56%] max-w-[300px] will-change-transform sm:w-[48%]">
                <img
                  src="/images/products/pc-gaming/pc-cyberpower-rtx.png"
                  alt="Thùng máy PC Gaming trung tâm tại JATech"
                  loading="lazy"
                  className="h-auto w-full object-contain drop-shadow-[0_24px_26px_rgba(43,82,120,0.28)]"
                />
              </div>

              {/* Exploded GPU (top-left) */}
              <div
                ref={gpuRef}
                className="absolute left-3 top-6 z-20 w-[34%] max-w-[175px] rounded-xl border border-jt-slate/30 bg-jt-sand/95 p-2 shadow-md will-change-transform sm:left-6 sm:top-8"
              >
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-jt-slate">
                  01 • Card đồ họa
                </span>
                <img
                  src="/images/cat-vga.webp"
                  alt="Card đồ họa"
                  loading="lazy"
                  className="h-16 w-full object-contain mix-blend-multiply sm:h-20"
                />
              </div>

              {/* Exploded RAM (top-right) */}
              <div
                ref={ramRef}
                className="absolute right-3 top-8 z-20 w-[32%] max-w-[165px] rounded-xl border border-jt-slate/30 bg-jt-sand/95 p-2 shadow-md will-change-transform sm:right-6 sm:top-10"
              >
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-jt-slate">
                  02 • Bộ nhớ RAM
                </span>
                <img
                  src="/images/products/ram/corsair-vengeance-rgb-ddr5.webp"
                  alt="RAM DDR5"
                  loading="lazy"
                  className="h-14 w-full object-contain mix-blend-multiply sm:h-18"
                />
              </div>

              {/* Exploded Mainboard (bottom-left) */}
              <div
                ref={boardRef}
                className="absolute bottom-5 left-3 z-20 w-[34%] max-w-[170px] rounded-xl border border-jt-slate/30 bg-jt-sand/95 p-2 shadow-md will-change-transform sm:bottom-7 sm:left-6"
              >
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-jt-slate">
                  03 • Bo mạch chủ
                </span>
                <img
                  src="/images/cat-mainboard.webp"
                  alt="Bo mạch chủ"
                  loading="lazy"
                  className="h-16 w-full object-contain mix-blend-multiply sm:h-20"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Mobile/Tablet: 3 bước + CTAs (trên mobile nằm sau hình sản phẩm) */}
        <div className="mt-8 lg:hidden" style={revealStyle(180)}>
          <div className="grid grid-cols-1 gap-3 border-y border-jt-slate/35 py-4 sm:grid-cols-3">
            {STEPS.map((step) => (
              <div key={step.num} className="flex items-baseline gap-2.5 sm:block">
                <span className="font-display text-xs font-extrabold tracking-widest text-jt-terracotta">
                  {step.num}
                </span>
                <span className="text-sm font-bold text-jt-navy sm:mt-1 sm:block">
                  {step.label}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/build-pc"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-jt-burgundy px-7 py-2.5 text-sm font-bold text-jt-sand transition-colors hover:bg-jt-terracotta sm:w-auto"
            >
              Bắt đầu Build PC
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/linh-kien-pc"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-jt-navy/60 px-6 py-2.5 text-sm font-bold text-jt-navy transition-colors hover:bg-jt-navy hover:text-jt-sand sm:w-auto"
            >
              Khám phá linh kiện
            </Link>
          </div>
        </div>

        {/* Bộ lọc cấu hình tham khảo liền mạch */}
        <div
          className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-jt-slate/35 pt-8"
          style={revealStyle(200)}
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-jt-slate">
              Cấu hình tham khảo
            </p>
            <h3 className="mt-1 font-display text-xl font-extrabold text-jt-navy sm:text-2xl">
              Chọn nhanh theo mục đích sử dụng
            </h3>
          </div>

          <div role="tablist" aria-label="Lọc cấu hình theo nhu cầu" className="flex flex-wrap gap-2">
            {FILTERS.map((f) => {
              const active = f === filter
              return (
                <button
                  key={f}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(f)}
                  className={`min-h-[40px] rounded-full border px-4 text-xs font-bold transition-colors sm:text-sm ${
                    active
                      ? 'border-jt-burgundy bg-jt-burgundy text-jt-sand'
                      : 'border-jt-slate/40 bg-jt-sand-soft/60 text-jt-navy hover:border-jt-navy'
                  }`}
                >
                  {f}
                </button>
              )
            })}
          </div>
        </div>

        {/* Bố cục editorial bất đối xứng cho các cấu hình tham khảo */}
        {filteredBuilds.length > 0 ? (
          <div className="mt-7 space-y-5">
            {(featuredBuild || secondaryHighlight) && (
              <div className="grid gap-5 lg:grid-cols-12">
                {featuredBuild && (
                  <Link
                    to={`/san-pham/${featuredBuild.id}`}
                    className="group grid items-center gap-6 rounded-2xl border border-jt-slate/35 bg-jt-sand-soft/75 p-5 transition-colors hover:border-jt-burgundy sm:grid-cols-12 sm:p-7 lg:col-span-7"
                  >
                    <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-jt-sand/60 p-4 sm:col-span-5">
                      <img
                        src={featuredBuild.image}
                        alt={featuredBuild.name}
                        loading="lazy"
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none"
                      />
                    </div>
                    <div className="sm:col-span-7">
                      <span className="text-[11px] font-bold uppercase tracking-widest text-jt-terracotta">
                        {featuredBuild.brand} • Đề xuất tiêu biểu
                      </span>
                      <h4 className="mt-2 font-display text-xl font-extrabold leading-snug text-jt-navy group-hover:text-jt-burgundy sm:text-2xl">
                        {featuredBuild.name}
                      </h4>
                      <p className="mt-2 text-xs leading-relaxed text-jt-slate sm:text-sm">
                        {featuredBuild.shortSpec}
                      </p>
                      <div className="mt-4 flex items-center justify-between border-t border-jt-slate/25 pt-3">
                        <span className="text-lg font-extrabold text-jt-burgundy tabular-nums">
                          {formatVnd(featuredBuild.price)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-jt-navy group-hover:text-jt-burgundy">
                          Xem chi tiết
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </Link>
                )}

                {secondaryHighlight && (
                  <Link
                    to={`/san-pham/${secondaryHighlight.id}`}
                    className="group flex flex-col justify-between rounded-2xl border border-jt-navy bg-jt-navy p-6 text-jt-sand transition-colors hover:border-jt-burgundy lg:col-span-5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-widest text-jt-sand/75">
                          {secondaryHighlight.brand}
                        </span>
                        <h4 className="mt-1.5 font-display text-lg font-extrabold leading-snug text-jt-sand sm:text-xl">
                          {secondaryHighlight.name}
                        </h4>
                        <p className="mt-1.5 text-xs leading-relaxed text-jt-sand/80">
                          {secondaryHighlight.shortSpec}
                        </p>
                      </div>
                      <img
                        src={secondaryHighlight.image}
                        alt={secondaryHighlight.name}
                        loading="lazy"
                        className="h-24 w-24 shrink-0 rounded-xl bg-jt-sand/15 object-contain p-2 transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                      />
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-jt-sand/20 pt-3">
                      <span className="text-lg font-extrabold text-jt-sand tabular-nums">
                        {formatVnd(secondaryHighlight.price)}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-jt-burgundy px-3.5 py-1.5 text-xs font-bold text-jt-sand">
                        Xem cấu hình
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                )}
              </div>
            )}

            {remainingBuilds.length > 0 && (
              <div className="grid gap-4 md:grid-cols-2">
                {remainingBuilds.map((item) => (
                  <Link
                    key={item.id}
                    to={`/san-pham/${item.id}`}
                    className="group flex items-center gap-4 rounded-xl border border-jt-slate/35 bg-jt-sand-soft/55 p-4 transition-colors hover:border-jt-burgundy"
                  >
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-jt-sand/60 p-1.5 sm:h-24 sm:w-24">
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-jt-slate">
                        {item.brand}
                      </p>
                      <h4 className="mt-0.5 line-clamp-1 font-display text-sm font-bold text-jt-navy group-hover:text-jt-burgundy sm:text-base">
                        {item.name}
                      </h4>
                      <p className="mt-0.5 line-clamp-1 text-xs text-jt-slate">
                        {item.shortSpec}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-jt-burgundy tabular-nums sm:text-base">
                          {formatVnd(item.price)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-jt-navy group-hover:text-jt-burgundy">
                          Chi tiết
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="mt-8 rounded-xl border border-jt-slate/30 bg-jt-sand-soft/50 py-10 text-center text-sm text-jt-slate">
            Chưa có cấu hình mẫu ở nhóm này — bạn có thể tự phối linh kiện trực tiếp trong công cụ Build PC.
          </p>
        )}
      </div>
    </section>
  )
}
