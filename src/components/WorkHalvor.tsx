/**
 * Work — selected PC builds (adapted from Halvor L37 for JATech Build PC)
 * Staggered gallery: small card, big card, small card at different heights, each with a result chip.
 * Pictures unveil from the bottom on scroll, zoom gently on hover, arrow turns on hover.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

/* ───────────────────────── Content ───────────────────────── */

const EASE = 'cubic-bezier(0.16,1,0.3,1)'
const SOFT = 'cubic-bezier(0.22,1,0.36,1)'

const PROJECTS = [
  {
    title: 'PC Học tập & Văn phòng',
    kind: 'Core i5-12400F • RTX 3060 • 16GB RAM',
    result: 'Ngân sách ~16,9 triệu • Đủ nguồn 650W',
    img: '/images/products/pc-gaming/pc-gamepower-rgb.png',
    bg: 'bg-jt-slate-pastel',
    to: '/build-pc',
  },
  {
    title: 'PC Gaming 2K Chuẩn Tương Thích',
    kind: 'Core i5-14400F • RTX 4060 • 16GB DDR5',
    result: 'So khớp Socket & RAM tự động',
    img: '/images/build-pc-showcase.jpg',
    bg: 'bg-jt-sand-pastel',
    to: '/build-pc',
  },
  {
    title: 'PC Đồ họa & Lập trình IT',
    kind: 'Ryzen 9 9950X • RTX 5080 • 32GB DDR5',
    result: 'Tối ưu Render 4K & đa nhiệm',
    img: '/images/products/pc-gaming/pc-evounic-panoramic.png',
    bg: 'bg-jt-burgundy-pastel',
    to: '/build-pc',
  },
]

/* ───────────────────────── Section ───────────────────────── */

export default function WorkHalvor() {
  return <Responsive desktop={<DesktopWork />} mobile={<MobileWork />} />
}

function DesktopWork() {
  return (
    <Artboard height={880} className="bg-[#FBF7EE]" id="build-pc-showcase">
      <Reveal style={at(80, 68, 500)}>
        <Eyebrow label="JATech PC Builder" className="text-[16px]" />
      </Reveal>
      <div style={at(80, 108, 860)}>
        <h2
          id="heading-build-pc-home"
          className="font-display text-[56px] font-extrabold uppercase leading-[1.02] tracking-tight text-jt-navy"
        >
          <SplitHeading lines={[{ t: 'Tự Build PC theo' }, { t: 'nhu cầu & ngân sách' }]} />
        </h2>
      </div>
      <Reveal delay={180} style={at(1040, 96, 480)}>
        <p className="text-[17px] leading-[1.55] text-black/75">
          Chọn nhanh cấu hình gợi ý cho học tập, gaming hoặc sáng tạo nội dung, hoặc tự phối từng linh kiện với công cụ kiểm tra tương thích theo thời gian thực.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <PillButton to="/build-pc" label="Bắt đầu Build PC" variant="burgundy" />
          <PillButton to="/linh-kien-pc?category=pc-gaming" label="Xem PC lắp sẵn" variant="cream" />
        </div>
      </Reveal>

      {/* staggered gallery */}
      <div style={at(80, 320, 420)}>
        <ProjectCard p={PROJECTS[0]} height={300} delay={150} />
      </div>
      <div style={at(560, 280, 560)}>
        <ProjectCard p={PROJECTS[1]} height={400} delay={260} big />
      </div>
      <div style={at(1180, 370, 340)}>
        <ProjectCard p={PROJECTS[2]} height={300} delay={370} />
      </div>
    </Artboard>
  )
}

function MobileWork() {
  return (
    <section id="build-pc-showcase" className="bg-[#FBF7EE] px-5 py-16 md:px-10 md:py-20">
      <Reveal>
        <Eyebrow label="JATech PC Builder" className="text-[14px] md:text-[16px]" />
      </Reveal>
      <div>
        <h2
          id="heading-build-pc-home"
          className="mt-3 font-display text-[clamp(32px,8.5vw,56px)] font-extrabold uppercase leading-[1.04] tracking-tight text-jt-navy"
        >
          <SplitHeading lines={[{ t: 'Tự Build PC theo' }, { t: 'nhu cầu & ngân sách' }]} />
        </h2>
      </div>
      <Reveal delay={160}>
        <p className="mt-4 max-w-[560px] text-[15px] leading-[1.55] text-black/75 md:text-[17px]">
          Chọn nhanh cấu hình gợi ý cho học tập, gaming hoặc sáng tạo nội dung, hoặc tự phối từng linh kiện với công cụ kiểm tra tương thích theo thời gian thực.
        </p>
      </Reveal>
      <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-x-6 md:gap-y-12">
        {PROJECTS.map((p, i) => (
          <div key={p.title} className={i === 1 ? 'md:col-span-2' : ''}>
            <ProjectCard p={p} height={i === 1 ? 300 : 240} delay={i * 80} fluid />
          </div>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <PillButton to="/build-pc" label="Bắt đầu Build PC" variant="burgundy" />
        <PillButton to="/linh-kien-pc?category=pc-gaming" label="Xem PC lắp sẵn" variant="cream" />
      </div>
    </section>
  )
}

/* ───────────────────────── Pieces ───────────────────────── */

function ProjectCard({
  p,
  height,
  delay,
  big = false,
  fluid = false,
}: {
  p: (typeof PROJECTS)[number]
  height: number
  delay: number
  big?: boolean
  fluid?: boolean
}) {
  const [ref, v] = useInView<HTMLAnchorElement>(0.2)
  return (
    <Link ref={ref} to={p.to} className="group block">
      <div
        className={`relative overflow-hidden rounded-[22px] border-[1.5px] border-jt-navy ${p.bg} p-4 transition-transform duration-500 group-hover:-translate-y-[6px]`}
        style={{
          height: fluid ? undefined : height,
          aspectRatio: fluid ? (big ? '16 / 9' : '4 / 3') : undefined,
          clipPath: v ? 'inset(0% 0% 0% 0% round 22px)' : 'inset(100% 0% 0% 0% round 22px)',
          transition: `clip-path 1200ms ${EASE} ${v ? delay : 0}ms, transform 500ms ${EASE}`,
        }}
      >
        <img
          src={p.img}
          alt={p.title}
          className="h-full w-full object-contain mix-blend-multiply transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
          style={{ transform: v ? undefined : 'scale(1.25)' }}
        />
        <span className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border-[1.5px] border-jt-navy bg-[#FBF7EE] px-4 py-2 text-[13px] font-semibold text-black">
          <span className="h-[8px] w-[8px] rounded-full bg-jt-burgundy" />
          {p.result}
        </span>
      </div>
      <div
        className="mt-4 flex items-start justify-between gap-4"
        style={{
          opacity: v ? 1 : 0,
          transform: v ? 'none' : 'translateY(16px)',
          transition: `opacity 700ms ease ${v ? delay + 300 : 0}ms, transform 900ms ${EASE} ${v ? delay + 300 : 0}ms`,
        }}
      >
        <div>
          <p className={`font-display font-bold tracking-[-0.01em] text-black ${big ? 'text-[24px]' : 'text-[20px]'}`}>
            {p.title}
          </p>
          <p className="mt-1 text-[14px] text-jt-slate">{p.kind}</p>
        </div>
        <span className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-jt-navy bg-[#FBF7EE] text-jt-navy transition-colors duration-300 group-hover:bg-jt-burgundy group-hover:text-jt-sand">
          <Arrow className="h-[16px] w-[16px] transition-transform duration-500 group-hover:-rotate-45" />
        </span>
      </div>
    </Link>
  )
}

/* ───────────────────────── Section-local helpers ───────────────────────── */

const DESIGN_W = 1600

function useViewportWidth() {
  const [w, setW] = useState(() => (typeof document === 'undefined' ? DESIGN_W : document.documentElement.clientWidth))
  useEffect(() => {
    const on = () => setW(document.documentElement.clientWidth)
    on()
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return w
}
function useDesignScale() {
  return useViewportWidth() / DESIGN_W
}
/** ≥ 1024: scaled 1600-wide artboard. Below: stacked, touch-friendly layout. */
function useIsDesktop() {
  return useViewportWidth() >= 1024
}
function at(left: number, top: number, width?: number, height?: number): CSSProperties {
  return { position: 'absolute', left, top, width, height }
}

function Artboard({ height, children, className = '', id }: { height: number; children: ReactNode; className?: string; id?: string }) {
  const s = useDesignScale()
  return (
    <section id={id} aria-labelledby="heading-build-pc-home" className={`relative w-full overflow-hidden ${className}`} style={{ height: height * s }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: DESIGN_W, height, transform: `scale(${s})` }}>
        {children}
      </div>
    </section>
  )
}

function Responsive({ desktop, mobile }: { desktop: ReactNode; mobile: ReactNode }) {
  const isDesktop = useIsDesktop()
  return <div className="text-black antialiased">{isDesktop ? desktop : mobile}</div>
}

/** In view → true, out of view → false, so every animation replays. */
function useInView<T extends Element>(threshold = 0.15): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null)
  const [v, setV] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setV(e.isIntersecting), { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [threshold])
  return [ref, v]
}

/** Rise + sharpen + fade in when scrolled into view; replays on re-entry. */
function Reveal({ children, delay = 0, className = '', style }: { children: ReactNode; delay?: number; className?: string; style?: CSSProperties }) {
  const [ref, v] = useInView<HTMLDivElement>(0.15)
  return (
    <div
      ref={ref}
      className={className}
      style={{
        ...style,
        opacity: v ? 1 : 0,
        transform: v ? 'none' : 'translateY(56px) scale(0.97)',
        filter: v ? 'none' : 'blur(10px)',
        transition: `opacity 1000ms ${EASE} ${v ? delay : 0}ms, transform 1100ms ${EASE} ${v ? delay : 0}ms, filter 900ms ${EASE} ${v ? delay : 0}ms`,
      }}
    >
      {children}
    </div>
  )
}

/** Big heading typed in letter by letter; replays every time it comes back into view. */
function SplitHeading({ lines, step = 24, base = 0 }: { lines: { t: string; className?: string }[]; step?: number; base?: number }) {
  const [ref, v] = useInView<HTMLSpanElement>(0.3)
  let n = 0
  return (
    <span ref={ref} className="block">
      {lines.map((line, li) => (
        <span key={li} className={`block ${line.className ?? ''}`}>
          {line.t.split(/(\s+)/).map((w, wi) =>
            /^\s+$/.test(w) ? (
              <span key={wi}>{'\u00A0'}</span>
            ) : (
              <span key={wi} className="inline-block whitespace-nowrap">
                {Array.from(w).map((ch, ci) => {
                  const d = v ? base + n++ * step : (n++, 0)
                  return (
                    <span
                      key={ci}
                      className="inline-block"
                      style={{
                        opacity: v ? 1 : 0,
                        transform: v ? 'translateY(0)' : 'translateY(0.22em)',
                        filter: v ? 'blur(0)' : 'blur(6px)',
                        transition: `opacity 900ms ease ${d}ms, transform 1200ms ${SOFT} ${d}ms, filter 900ms ease ${d}ms`,
                      }}
                    >
                      {ch}
                    </span>
                  )
                })}
              </span>
            ),
          )}
        </span>
      ))}
    </span>
  )
}

/** Section label: burgundy dot + label. */
function Eyebrow({ label, className = '' }: { label: string; className?: string }) {
  return (
    <p className={`flex items-center gap-[10px] font-bold uppercase tracking-wider text-jt-burgundy ${className}`}>
      <span className="h-[9px] w-[9px] shrink-0 rounded-full bg-jt-burgundy" />
      {label}
    </p>
  )
}

/** Pill button: burgundy/navy fill sweeps in, label rolls up, lifts on hover, shrinks on click. */
function PillButton({
  to,
  label,
  variant = 'burgundy',
  size = 'md',
  full = false,
}: {
  to: string
  label: string
  variant?: 'burgundy' | 'cream'
  size?: 'md' | 'lg'
  full?: boolean
}) {
  const lg = size === 'lg'
  const isBurgundy = variant === 'burgundy'
  return (
    <Link
      to={to}
      className={`group/btn relative inline-flex items-center justify-center overflow-hidden rounded-full border-[1.5px] font-semibold transition-[transform,box-shadow] duration-300 hover:-translate-y-[3px] hover:shadow-[0_10px_24px_rgba(43,82,120,0.18)] active:scale-[0.97] ${
        isBurgundy
          ? 'border-jt-burgundy bg-jt-burgundy text-jt-sand'
          : 'border-jt-navy bg-[#FBF7EE] text-jt-navy'
      } ${lg ? 'h-[56px] px-[28px] text-[17px]' : 'h-[46px] px-[22px] text-[15px]'} ${full ? 'w-full' : ''}`}
    >
      <span
        className={`absolute inset-0 origin-left scale-x-0 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:scale-x-100 ${
          isBurgundy ? 'bg-jt-navy' : 'bg-jt-navy'
        }`}
      />
      <span className="relative flex items-center gap-2">
        <span className={`relative block overflow-hidden ${lg ? 'h-[22px] leading-[22px]' : 'h-[20px] leading-[20px]'}`}>
          <span className="block transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:-translate-y-full">
            {label}
          </span>
          <span className="absolute left-0 top-full block whitespace-nowrap text-jt-sand transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/btn:-translate-y-full">
            {label}
          </span>
        </span>
        <Arrow
          className={`${lg ? 'h-[17px] w-[17px]' : 'h-[15px] w-[15px]'} transition-[transform,color] duration-500 group-hover/btn:-rotate-45 group-hover/btn:text-jt-sand`}
        />
      </span>
    </Link>
  )
}

function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}
