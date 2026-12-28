/* =============================================================================
   L23 — Tutti · Shop by mood (categories) section — adapted for JATech Chọn theo nhu cầu
   Self-contained: React 18 + Tailwind only.

   Layout: a split mosaic — every category is one photo tile and one colour tile,
   alternating across two rows (stacked pairs on phones).
   Motion: tiles wipe open one after another when the grid scrolls in, photos
   settle from a slight zoom, a soft parallax follows the scroll; hover deepens
   the colour, zooms the photo and slides the arrow.
============================================================================= */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { NeedId } from '../data/products';
import { useCatalog } from '../hooks/useCatalog';

const C = {
  ink: '#000000',
  surface: '#FFFFFF',
  burgundySoft: '#F2DCE0',
  navySoft: '#DCE4EE',
  sandSoft: '#FFE4E6',
  slateSoft: '#E3E8E9',
};

const DEEP: Record<string, string> = {
  [C.burgundySoft]: '#E7C4CA',
  [C.navySoft]: '#C7D5E6',
  [C.sandSoft]: '#DFC896',
  [C.slateSoft]: '#D1D9DB',
};

const DISPLAY = 'var(--font-display)';
const BODY = 'var(--font-sans)';

interface NeedCategory {
  need: NeedId;
  name: string;
  note: string;
  to: string;
  img: string;
  thumb: string;
  bg: string;
}

const CATS: NeedCategory[] = [
  {
    need: 'gaming',
    name: 'Build PC gaming',
    note: 'CPU, VGA & nguồn chuẩn 2K',
    to: '/linh-kien-pc?need=gaming',
    img: '/images/products/pc-gaming/pc-cougar-rgb.jpg',
    thumb: '/images/products/pc-gaming/pc-cyberpower-rtx.png',
    bg: C.burgundySoft,
  },
  {
    need: 'student-laptop',
    name: 'Laptop học tập',
    note: 'Mỏng nhẹ, pin ổn định',
    to: '/laptop-phu-kien?need=student-laptop',
    img: '/images/products/laptop/asus-rog-strix-g16-4060.jpg',
    thumb: '/images/cat-laptop.webp',
    bg: C.navySoft,
  },
  {
    need: 'pc-upgrade',
    name: 'Nâng cấp PC',
    note: 'RAM DDR5, SSD & Card đồ họa',
    to: '/linh-kien-pc?need=pc-upgrade',
    img: '/images/products/ram/corsair-vengeance-rgb-ddr5.webp',
    thumb: '/images/cat-vga.webp',
    bg: C.sandSoft,
  },
  {
    need: 'remote-work',
    name: 'Làm việc từ xa',
    note: 'Màn hình QHD, phím & chuột',
    to: '/laptop-phu-kien?need=remote-work',
    img: '/images/products/monitor/aorus-fo27q3-oled.jpg',
    thumb: '/images/cat-monitor.webp',
    bg: C.slateSoft,
  },
];

/* tile order: row 1 photo/colour/photo/colour, row 2 colour/photo/colour/photo */
const TILES = CATS.flatMap((c, i) =>
  i < 2
    ? [{ c, kind: 'img' as const }, { c, kind: 'block' as const }]
    : [{ c, kind: 'block' as const }, { c, kind: 'img' as const }],
);

const Arrow = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 12 12" className={className} fill="none" aria-hidden="true">
    <path
      d="M2 6h8M6.5 2.5 10 6l-3.5 3.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default function FeaturesTutti() {
  const { snapshot: { products }, status } = useCatalog();
  const grid = useRef<HTMLDivElement>(null);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = grid.current!;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.18 },
    );
    io.observe(el);
    let raf = 0;
    let sp = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const t = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      sp += (t - sp) * 0.05;
      imgs.current.forEach((im, i) => {
        if (im) im.style.translate = `0 ${(sp * (i % 2 ? -26 : 26)).toFixed(1)}px`;
      });
    };
    raf = requestAnimationFrame(tick);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  let imgIdx = -1;
  return (
    <section
      id="tutti-categories"
      aria-labelledby="heading-choose-by-need"
      className="relative w-full py-12 sm:py-16"
      style={{ background: C.surface, color: C.ink, fontFamily: BODY }}
    >
      <style>{CSS}</style>
      <div className={`tutti-cin flex flex-wrap items-end justify-between gap-4 ${shown ? 'on' : ''}`}>
        <div>
          <p className="text-[14px] font-bold text-jt-burgundy">Giải pháp JATech</p>
          <h2
            id="heading-choose-by-need"
            style={{
              fontFamily: DISPLAY,
              fontWeight: 700,
              fontSize: 'clamp(34px, 4.4vw, 60px)',
              lineHeight: 1,
              letterSpacing: '-0.03em',
            }}
          >
            Chọn theo nhu cầu.
          </h2>
        </div>
        <div className="flex items-center gap-4">
          <p className="hidden max-w-[270px] text-[14px] leading-snug text-jt-slate md:block">
            Bốn nhóm cấu hình và thiết bị theo đúng mục đích sử dụng. Bắt đầu từ nhu cầu của bạn.
          </p>
          <Link
            to="/ho-tro"
            className="tutti-cbtn group flex h-11 items-center gap-2 rounded-full bg-jt-burgundy px-5 text-[14px] font-bold text-jt-sand"
          >
            Tư vấn chọn máy{' '}
            <Arrow className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>

      <div
        ref={grid}
        className="mt-6 grid grid-cols-2 gap-2 sm:mt-8 sm:gap-3 lg:h-[min(70svh,720px)] lg:grid-cols-4 lg:grid-rows-2"
      >
        {TILES.map((t, i) => {
          const delay = `${i * 90}ms`;
          const count = products.filter((p) => p.needs.includes(t.c.need)).length;
          if (t.kind === 'img') {
            imgIdx++;
            const ii = imgIdx;
            return (
              <Link
                key={i}
                to={t.c.to}
                className={`tutti-tile group relative block aspect-[4/5] overflow-hidden rounded-[20px] lg:aspect-auto ${shown ? 'on' : ''}`}
                style={{ transitionDelay: delay, background: t.c.bg }}
              >
                <img
                  ref={(n) => {
                    imgs.current[ii] = n;
                  }}
                  src={t.c.img}
                  alt={t.c.name}
                  draggable={false}
                  className="tutti-zimg absolute inset-[-30px] h-[calc(100%+60px)] w-[calc(100%+60px)] max-w-none object-contain p-10 mix-blend-multiply saturate-110"
                  style={{ transitionDelay: delay }}
                />
                <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1 text-[12px] font-bold text-black backdrop-blur">
                  {status === 'ready' ? `${count} sản phẩm` : 'Xem sản phẩm'}
                </span>
              </Link>
            );
          }
          return (
            <Link
              key={i}
              to={t.c.to}
              className={`tutti-tile tutti-block group relative flex aspect-[4/5] flex-col items-center justify-center overflow-hidden rounded-[20px] p-4 text-center lg:aspect-auto ${shown ? 'on' : ''}`}
              style={{
                transitionDelay: delay,
                ['--c' as string]: t.c.bg,
                ['--d' as string]: DEEP[t.c.bg],
              }}
            >
              <h3
                style={{
                  fontFamily: DISPLAY,
                  fontWeight: 700,
                  fontSize: 'clamp(22px, 2.2vw, 34px)',
                  letterSpacing: '-0.02em',
                  lineHeight: 1.05,
                }}
              >
                {t.c.name}
              </h3>
              <p className="mt-1.5 text-[13px] font-medium text-black/70 sm:text-[14px]">
                {t.c.note}
              </p>
              <div className="relative mt-4 hidden h-[clamp(70px,9vh,104px)] w-[clamp(78px,9vh,112px)] overflow-hidden rounded-[12px] bg-white p-1.5 shadow-[0_12px_30px_rgba(23,20,15,.15)] transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110 sm:block">
                <img
                  src={t.c.thumb}
                  alt=""
                  className="h-full w-full object-contain"
                  draggable={false}
                />
              </div>
              <span className="mt-4 flex items-center gap-1.5 text-[13px] font-bold text-black sm:text-[14px]">
                Khám phá ngay{' '}
                <Arrow className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-1.5" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

const CSS = `
.tutti-cin{opacity:0;transform:translateY(24px);transition:opacity .9s ease,transform 1s cubic-bezier(.2,.8,.2,1)}
.tutti-cin.on{opacity:1;transform:none}
.tutti-tile{clip-path:inset(100% 0 0 0 round 20px);transition:clip-path 1.1s cubic-bezier(.7,0,.2,1)}
.tutti-tile.on{clip-path:inset(0 0 0 0 round 20px)}
.tutti-zimg{transform:scale(1.18);transition:transform 1.6s cubic-bezier(.2,.8,.2,1)}
.tutti-tile.on .tutti-zimg{transform:scale(1)}
.tutti-tile.on:hover .tutti-zimg{transform:scale(1.07);transition-duration:.8s}
.tutti-block{background:var(--c);transition:clip-path 1.1s cubic-bezier(.7,0,.2,1),background-color .4s}
.tutti-block:hover{background:var(--d)}
.tutti-cbtn{transition:transform .35s cubic-bezier(.3,1.6,.5,1),filter .25s}
.tutti-cbtn:hover{transform:translateY(-2px);filter:brightness(1.1)}
@media (prefers-reduced-motion:reduce){.tutti-tile,.tutti-zimg,.tutti-cin{transition:none;clip-path:none;transform:none;opacity:1}}
`;
