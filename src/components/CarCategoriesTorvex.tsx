/**
 * Featured Products — "Sản phẩm được quan tâm" (adapted from Torvex L42)
 * Slanted panels on JATech navy (#48817D). One panel stands open on soft cream (#FFE4E6)
 * with product title, spec, price, and CTA; scrolling pins the screen and opens each
 * product panel in sequence while the product slides in with motion blur.
 */
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PRODUCTS, getCategoryName, type CategoryId } from '../data/products'
import { formatVnd } from '../utils/format'

const CREAM = '#FFE4E6'
const SLICE_BG = '#48817D'

const FEATURED_PRODUCT_IDS: Partial<Record<CategoryId, string>> = {
  'pc-gaming': 'pc-gaming-extra-2',
  laptop: 'brand-asus-laptop-asus-zenbook-14-um3406ga-qd075w',
  gpu: 'gpu-extra-5',
  monitor: 'brand-acer-man-hinh-acer-kg251q-z1-25-240hz-chuyen-game',
  smartwatch: 'brand-garmin-garmin-forerunner-165-43mm-day-silicone',
}

const FEATURED_VISUALS: Partial<Record<CategoryId, string>> = {
  'pc-gaming': '/images/featured-3d/cougar-pc-ryzen5-5600-rtx4060-3d.png',
  laptop: '/images/featured-3d/asus-zenbook-14-um3406ga-3d.png',
  gpu: '/images/featured-3d/msi-geforce-rtx5090-gaming-trio-3d.png',
  monitor: '/images/featured-3d/acer-kg251q-z1-3d.png',
  smartwatch: '/images/featured-3d/garmin-forerunner-165-3d.png',
}

const FEATURED_CATEGORIES: CategoryId[] = [
  'pc-gaming',
  'laptop',
  'gpu',
  'monitor',
  'smartwatch',
]

export default function CarCategoriesTorvex() {
  // Open the RTX 5090 panel first so the requested featured product is visible
  // as soon as visitors reach this section.
  const [cur, setCur] = useState(2)
  const [mobile, setMobile] = useState(false)

  const featuredItems = useMemo(() => {
    return FEATURED_CATEGORIES.map((cat) => {
      const preferredId = FEATURED_PRODUCT_IDS[cat]
      const match =
        PRODUCTS.find((p) => p.id === preferredId) ??
        PRODUCTS.find((p) => p.category === cat && p.tags.includes('bestseller')) ??
        PRODUCTS.find((p) => p.category === cat) ??
        PRODUCTS[0]
      return {
        id: match.id,
        label: getCategoryName(match.category),
        title: match.name,
        count: `${match.brand} • ${match.stockStatus}`,
        line: match.shortSpec,
        from: formatVnd(match.price),
        visual: FEATURED_VISUALS[cat] ?? match.image,
        href: `/san-pham/${match.id}`,
      }
    })
  }, [])

  useEffect(() => {
    const on = () => setMobile(window.innerWidth < 768)
    on()
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])

  return (
    <section
      id="san-pham-quan-tam"
      aria-labelledby="heading-featured-products"
      className="relative mt-16 bg-jt-navy py-12 sm:mt-20 sm:py-16"
      style={{ fontFamily: 'var(--font-sans)' }}
    >
      <div className="mx-auto flex max-w-[1440px] flex-col px-4 sm:px-6 lg:px-10">
        {/* labels above the slices */}
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <h2
            id="heading-featured-products"
            className="font-display font-extrabold uppercase tracking-tight text-jt-sand"
            style={{ fontSize: 'clamp(24px, 2.5vw, 38px)', lineHeight: 1.15 }}
          >
            Sản phẩm được quan tâm
          </h2>
          <div className="hidden flex-wrap items-center gap-4 lg:gap-5 md:flex">
            {featuredItems.map((c, i) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCur(i)}
                className={`whitespace-nowrap text-[12px] font-bold uppercase tracking-[0.1em] transition xl:text-[13px] ${
                  cur === i ? 'text-jt-sand underline underline-offset-4' : 'text-jt-sand/65 hover:text-jt-sand'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative flex h-[460px] min-h-0 gap-2.5 sm:h-[520px] lg:h-[560px]">
          {featuredItems.map((c, i) => {
            const isOpen = cur === i
            return (
              <div
                key={c.id}
                onMouseEnter={() => !mobile && setCur(i)}
                onClick={() => setCur(i)}
                className="group/panel relative cursor-pointer overflow-hidden transition-[flex-grow,background-color] duration-500 ease-out motion-reduce:transition-none"
                style={{
                  flexGrow: isOpen ? (mobile ? 16 : 6) : 1,
                  flexBasis: 0,
                  transform: `skewX(${mobile ? -4 : -9}deg)`,
                  borderRadius: 18,
                  background: isOpen ? CREAM : SLICE_BG,
                  boxShadow: isOpen
                    ? '0 30px 60px rgba(0,0,0,.28)'
                    : 'inset 0 0 0 1px rgba(234,216,177,.2)',
                }}
              >
                <div
                  className="absolute inset-0"
                  style={{ transform: `skewX(${mobile ? 4 : 9}deg)` }}
                >
                  {/* closed slice: tinted product + small label */}
                  <img
                    src={c.visual}
                    alt=""
                    aria-hidden="true"
                    className="absolute bottom-[10%] left-1/2 h-[46%] max-w-none -translate-x-1/2 object-contain transition-[height,opacity] duration-500"
                    style={{
                      opacity: isOpen ? 0 : 1,
                    }}
                  />
                  <div
                    className={`absolute left-1/2 top-[8%] -translate-x-1/2 whitespace-nowrap text-[12px] font-bold uppercase tracking-[0.2em] text-jt-sand/90 transition-opacity ${
                      isOpen ? 'opacity-0' : 'opacity-100'
                    }`}
                    style={{ writingMode: 'vertical-rl' }}
                  >
                    {c.label}
                  </div>

                  {/* open panel */}
                  <div
                    className={`absolute inset-0 flex flex-col justify-center py-[6%] pl-[calc(6%+6vh)] pr-[6%] transition-opacity duration-500 max-md:pl-[calc(6%+4vh)] ${
                      isOpen ? 'opacity-100 delay-150' : 'pointer-events-none opacity-0'
                    }`}
                  >
                    <div className="max-w-[48%] max-md:max-w-full">
                      <div className="text-[12px] font-bold uppercase tracking-[0.16em] text-jt-slate">
                        {c.count}
                      </div>
                      <div className="mt-1.5 overflow-hidden">
                        <div
                          className="font-display font-extrabold uppercase text-jt-burgundy transition-transform duration-[800ms] ease-[cubic-bezier(.16,1,.3,1)]"
                          style={{
                            fontSize: mobile ? 22 : 'clamp(24px, 2.4vw, 38px)',
                            lineHeight: 1.1,
                            transform: isOpen ? 'none' : 'translateY(105%)',
                            transitionDelay: isOpen ? '.2s' : '0s',
                          }}
                        >
                          {c.title}
                        </div>
                      </div>
                      <div
                        className="mt-4 max-w-[330px] transition-all duration-700"
                        style={{
                          transform: isOpen ? 'none' : 'translateY(24px)',
                          opacity: isOpen ? 1 : 0,
                          transitionDelay: isOpen ? '.35s' : '0s',
                        }}
                      >
                        <p className="text-[13px] leading-relaxed text-black/80 md:text-[14px]">
                          {c.line}
                        </p>
                        <div className="mt-2 text-[20px] font-extrabold text-jt-burgundy tabular-nums">
                          {c.from}
                        </div>
                        <Link
                          to={c.href}
                          className="mt-4 inline-flex items-center gap-2 rounded-full bg-jt-burgundy px-5 py-2.5 text-[13px] font-bold text-jt-sand transition hover:bg-jt-terracotta"
                          onClick={(e) => e.stopPropagation()}
                        >
                          Xem {c.label} →
                        </Link>
                      </div>
                    </div>
                  </div>

                  {/* 3D product stage on right side of open panel */}
                  <div
                    className="pointer-events-none absolute right-[4%] top-[56%] w-[min(52%,520px)] -translate-y-1/2 max-md:right-[5%] max-md:top-[52%] max-md:w-[62%]"
                    style={{ perspective: '1000px' }}
                  >
                    <div
                      className="absolute -bottom-[8%] left-[12%] h-[16%] w-[76%] rounded-[50%] bg-black/25 blur-md transition-[transform,opacity] duration-500 ease-out motion-reduce:transition-none"
                      style={{
                        transform: isOpen
                          ? 'translateX(0) scaleX(1)'
                          : 'translateX(-120%) scaleX(1.3)',
                        opacity: isOpen ? 1 : 0,
                      }}
                    />
                    <img
                      src={c.visual}
                      alt={c.title}
                      className="relative max-h-[420px] w-full object-contain transition-[transform,opacity,filter] duration-500 ease-out group-hover/panel:[transform:perspective(900px)_rotateY(-6deg)_rotateX(3deg)_scale(1.02)] motion-reduce:transition-none"
                      style={{
                        transform: isOpen
                          ? 'perspective(900px) rotateY(-14deg) rotateX(6deg) translateZ(16px)'
                          : 'perspective(900px) translateX(-130%) rotateY(-24deg) scale(0.9)',
                        opacity: isOpen ? 1 : 0,
                        filter: isOpen ? 'drop-shadow(0 28px 22px rgba(0,0,0,0.28))' : 'none',
                      }}
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
