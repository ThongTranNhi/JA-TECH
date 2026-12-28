import React, { useState, useEffect, useRef } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Search,
  ShoppingCart,
  User,
  Menu,
  X,
  ArrowRight,
  Info,
  ChevronDown,
  ChevronRight,
  LogOut,
  Package,
  Shield,
} from 'lucide-react'
import { PRODUCTS, getCategoryName } from '../data/products'
import { CATEGORY_MENU } from '../data/categoryMenu'
import { formatVnd } from '../utils/format'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { useCatalog } from '../hooks/useCatalog'
import { usePrefersReducedMotion, useScrollState } from '../hooks/useMotion'

interface MegaMenuData {
  title: string
  links: { label: string; to: string; note?: string }[]
  feature: {
    title: string
    subtitle: string
    image: string
    to: string
  }
}

const MEGA_MENUS: Record<string, MegaMenuData> = {
  'Linh kiện PC': {
    title: 'Linh kiện lắp ráp & nâng cấp PC',
    links: [
      { label: 'CPU — Bộ vi xử lý', to: '/linh-kien-pc?category=cpu', note: 'Intel Core & AMD Ryzen' },
      { label: 'Mainboard — Bo mạch chủ', to: '/linh-kien-pc?category=mainboard', note: 'LGA1700 & AM5' },
      { label: 'Card đồ họa (GPU)', to: '/linh-kien-pc?category=gpu', note: 'GeForce RTX 30 / 40 / 50' },
      { label: 'RAM — Bộ nhớ trong', to: '/linh-kien-pc?category=ram', note: 'DDR4 & DDR5 bus cao' },
      { label: 'SSD & Ổ cứng NVMe', to: '/linh-kien-pc?category=storage', note: 'PCIe Gen4 & Gen5' },
      { label: 'Nguồn máy tính (PSU)', to: '/linh-kien-pc?category=psu-case-cooling&q=Nguồn', note: '80+ Bronze / Gold / Platinum' },
      { label: 'Case PC — Vỏ máy', to: '/linh-kien-pc?category=psu-case-cooling&q=Vỏ+máy', note: 'Kính cường lực & Airflow' },
      { label: 'Tản nhiệt CPU', to: '/linh-kien-pc?category=psu-case-cooling&q=Tản+nhiệt', note: 'Khí tháp & AIO 360mm' },
    ],
    feature: {
      title: 'Tự Build PC theo ngân sách',
      subtitle: 'Chọn linh kiện và kiểm tra tương thích socket, RAM, công suất nguồn mẫu.',
      image: '/images/products/pc-gaming/pc-cyberpower-rtx.png',
      to: '/build-pc',
    },
  },
  Laptop: {
    title: 'Laptop học tập, văn phòng & gaming',
    links: [
      { label: 'Laptop cho sinh viên', to: '/laptop-phu-kien?category=laptop&need=student-laptop', note: 'Gọn nhẹ, pin ổn định' },
      { label: 'Laptop văn phòng', to: '/laptop-phu-kien?category=laptop&need=office-study', note: 'ThinkPad, Latitude, EliteBook' },
      { label: 'Laptop Gaming & Đồ họa', to: '/laptop-phu-kien?category=laptop&need=gaming', note: 'ROG Strix, Legion, Raider' },
      { label: 'Laptop làm việc từ xa', to: '/laptop-phu-kien?category=laptop&need=remote-work', note: 'Mỏng nhẹ, webcam sắc nét' },
      { label: 'Tất cả Laptop', to: '/laptop-phu-kien?category=laptop' },
    ],
    feature: {
      title: 'Laptop Lenovo Legion Pro 7',
      subtitle: 'Core i9-14900HX, RTX 4080 và màn hình 16" WQXGA 240Hz.',
      image: '/images/products/laptop/legion-pro-7.png',
      to: '/laptop-phu-kien?category=laptop&q=Legion',
    },
  },
  'Phụ kiện': {
    title: 'Màn hình & thiết bị ngoại vi',
    links: [
      { label: 'Màn hình gaming & đồ họa', to: '/laptop-phu-kien?category=monitor', note: 'IPS 180Hz, QHD & OLED' },
      { label: 'Bàn phím cơ', to: '/laptop-phu-kien?category=peripherals&q=Bàn+phím', note: '60%, 75%, TKL & Full-size' },
      { label: 'Chuột gaming & văn phòng', to: '/laptop-phu-kien?category=peripherals&q=Chuột', note: 'Không dây siêu nhẹ & công thái học' },
      { label: 'Setup làm việc từ xa', to: '/laptop-phu-kien?need=remote-work', note: 'Tối ưu góc làm việc tại nhà' },
    ],
    feature: {
      title: 'Bàn phím cơ ASUS ROG Azoth',
      subtitle: 'Layout 75%, màn hình OLED, Gasket Mount kết nối 3 chế độ.',
      image: '/images/products/peripherals/kb-rog-azoth.webp',
      to: '/laptop-phu-kien?category=peripherals&q=Azoth',
    },
  },
  'Thiết bị thông minh': {
    title: 'Thiết bị đeo & phụ trợ thông minh',
    links: [
      { label: 'Đồng hồ thông minh', to: '/laptop-phu-kien?category=smartwatch', note: 'Garmin, Samsung, Huawei' },
      { label: 'Kính mắt thông minh', to: '/laptop-phu-kien?category=smartglasses', note: 'Ray-Ban Meta, Rokid AI, XREAL' },
      { label: 'Tất cả thiết bị thông minh', to: '/laptop-phu-kien?group=smart-devices' },
    ],
    feature: {
      title: 'Kính thông minh Ray-Ban Meta',
      subtitle: 'Loa mở, micro lọc ồn và camera góc nhìn thứ nhất tiện lợi.',
      image: '/images/products/smartglasses/rayban-meta-wayfarer-clear.webp',
      to: '/laptop-phu-kien?category=smartglasses',
    },
  },
}

const NAV_ITEMS: Array<{ label: string; to: string; hot?: boolean }> = [
  { label: 'Tất cả khuyến mãi', to: '/uu-dai' },
  { label: 'Tin tức-Review', to: '/tin-tuc' },
  { label: 'Tra cứu bảo hành', to: '/bao-hanh#tra-cuu' },
  { label: 'Dịch vụ tận nhà', to: '/dich-vu-tan-nha' },
  { label: 'Build PC', to: '/build-pc' },
  { label: 'Về JATech', to: '/gioi-thieu' },
]

export function Header() {
  const { status: authStatus, user, logout } = useAuth()
  const { totalCount } = useCart()
  const { snapshot: { products: apiProducts } } = useCatalog()
  const searchableProducts = apiProducts.length > 0 ? apiProducts : PRODUCTS
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const reducedMotion = usePrefersReducedMotion()
  const { scrolled } = useScrollState(24)

  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [expandedMobileCat, setExpandedMobileCat] = useState<string | null>(null)
  const [accountOpen, setAccountOpen] = useState(false)
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false)
  const [activeCategoryId, setActiveCategoryId] = useState<string>(CATEGORY_MENU[0].id)
  const [activeMega, setActiveMega] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  const headerRef = useRef<HTMLElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const accountRef = useRef<HTMLDivElement>(null)
  const hoverTimerRef = useRef<number | null>(null)

  const trimmed = query.trim().toLowerCase()
  const suggestions = trimmed
    ? searchableProducts.filter(
        (p) =>
          p.name.toLowerCase().includes(trimmed) ||
          p.brand.toLowerCase().includes(trimmed) ||
          p.shortSpec.toLowerCase().includes(trimmed) ||
          getCategoryName(p.category).toLowerCase().includes(trimmed)
      ).slice(0, 6)
    : []

  useEffect(() => {
    setMobileOpen(false)
    setSearchOpen(false)
    setAccountOpen(false)
    setCategoryMenuOpen(false)
    setActiveMega(null)
  }, [pathname, search])

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 40)
    }
  }, [searchOpen])

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setSearchOpen(false)
        setCategoryMenuOpen(false)
        setActiveMega(null)
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false)
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setSearchOpen(false)
        setAccountOpen(false)
        setMobileOpen(false)
        setCategoryMenuOpen(false)
        setActiveMega(null)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [])

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current)
    }
  }, [])

  function handleHeaderMouseLeave() {
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current)
    setActiveMega(null)
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!query.trim()) return
    setSearchOpen(false)
    setMobileOpen(false)
    navigate(`/tim-kiem?q=${encodeURIComponent(query.trim())}`)
  }

  const transitionClass = reducedMotion ? '' : 'transition-all duration-300 ease-out'
  const isHome = pathname === '/'
  const isTransparent =
    isHome && !scrolled && !categoryMenuOpen && !searchOpen && !activeMega && !mobileOpen
  const megaData = activeMega ? MEGA_MENUS[activeMega] : null
  const activeCategory =
    CATEGORY_MENU.find((c) => c.id === activeCategoryId) ?? CATEGORY_MENU[0]

  return (
    <header
      ref={headerRef}
      onMouseLeave={handleHeaderMouseLeave}
      className={`fixed inset-x-0 top-0 z-50 ${transitionClass} ${
        isTransparent
          ? 'border-b border-transparent bg-gradient-to-b from-black/55 to-black/15 text-jt-sand shadow-none'
          : 'border-b border-jt-sand/15 bg-jt-navy text-jt-sand shadow-lg'
      }`}
    >
      {/* Thanh điều hướng JATech một hàng */}
      <div className="mx-auto flex h-[68px] max-w-[1600px] items-center gap-3 px-4 sm:px-6 lg:gap-7 lg:px-10">
          <Link
            to="/"
            onClick={() => {
              if (pathname === '/') window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
            }}
            className="shrink-0 font-display text-[22px] font-extrabold tracking-tight text-jt-sand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-sand sm:text-[25px]"
            aria-label="Trang chủ JATech"
          >
            <span className="mr-0.5 inline-block -rotate-[13deg] text-jt-terracotta">/</span>JATech
          </Link>

          <button
            type="button"
            onClick={() => {
              setActiveMega(null)
              setSearchOpen(false)
              setCategoryMenuOpen((value) => !value)
            }}
            aria-expanded={categoryMenuOpen}
            aria-haspopup="true"
            className={`hidden h-10 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-sand md:inline-flex lg:hidden ${
              categoryMenuOpen
                ? 'border-jt-sand bg-jt-sand text-jt-navy'
                : 'border-jt-sand/40 text-jt-sand hover:border-jt-sand hover:bg-jt-sand/10'
            }`}
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span>Danh mục</span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${categoryMenuOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>

          <div className="ml-auto flex shrink-0 items-center gap-2 lg:gap-2.5">
            <button
              type="button"
              onClick={() => {
                setActiveMega(null)
                setCategoryMenuOpen(false)
                setSearchOpen((value) => !value)
              }}
              aria-label={searchOpen ? 'Đóng tìm kiếm' : 'Tìm kiếm sản phẩm'}
              aria-expanded={searchOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-jt-sand/30 text-jt-sand transition-colors hover:border-jt-sand hover:bg-jt-sand/10 focus-visible:outline-2 focus-visible:outline-jt-sand"
            >
              {searchOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Search className="h-5 w-5" aria-hidden="true" />}
            </button>

            <Link
              to="/gio-hang"
              aria-label={`Giỏ hàng, hiện có ${totalCount} sản phẩm`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-jt-sand/30 text-jt-sand transition-colors hover:border-jt-sand hover:bg-jt-sand/10 focus-visible:outline-2 focus-visible:outline-jt-sand"
            >
              <ShoppingCart className="h-5 w-5" aria-hidden="true" />
              {totalCount > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-jt-burgundy px-1.5 py-0.5 text-[10px] font-bold text-jt-sand tabular-nums">
                  {totalCount}
                </span>
              )}
            </Link>

            <div ref={accountRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setAccountOpen((value) => !value)}
                aria-expanded={accountOpen}
                aria-label="Đăng nhập tài khoản"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-jt-sand/30 text-jt-sand transition-colors hover:border-jt-sand hover:bg-jt-sand/10 focus-visible:outline-2 focus-visible:outline-jt-sand"
              >
                <User className="h-5 w-5" aria-hidden="true" />
              </button>
              {accountOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-72 border border-jt-slate/25 bg-white p-4 text-black shadow-md">
                  {authStatus === 'loading' ? (
                    <p className="text-xs text-jt-slate">Đang kiểm tra phiên đăng nhập...</p>
                  ) : authStatus === 'authenticated' && user ? (
                    <div>
                      <p className="truncate text-sm font-bold text-black">{user.fullName}</p>
                      <p className="truncate text-xs text-jt-slate">{user.email}</p>
                      <div className="mt-3 space-y-1.5 border-t border-jt-slate/15 pt-2.5 text-xs font-semibold">
                        <Link
                          to="/don-hang"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-black hover:bg-jt-sand/20"
                        >
                          <Package className="h-3.5 w-3.5" aria-hidden="true" />
                          Đơn hàng của tôi
                        </Link>
                        {(user.role?.code === 'STAFF' || user.role?.code === 'ADMIN') && (
                          <Link
                            to="/admin"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-jt-navy hover:bg-jt-sand/20"
                          >
                            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                            Trang quản trị ({user.role.code})
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setAccountOpen(false)
                            void logout()
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-jt-burgundy hover:bg-jt-sand/20"
                        >
                          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                          Đăng xuất
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start gap-2.5">
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-black" aria-hidden="true" />
                        <div className="text-xs leading-relaxed text-jt-slate">
                          <p className="font-semibold text-black">Tài khoản JATech</p>
                          <p className="mt-1">Đăng nhập để đồng bộ giỏ hàng, đặt COD và theo dõi đơn hàng.</p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-jt-slate/10 pt-2.5 text-xs font-semibold">
                        <div className="flex items-center gap-1.5">
                          <Link
                            to="/dang-nhap?mode=login"
                            onClick={() => setAccountOpen(false)}
                            className="text-jt-burgundy hover:text-jt-navy hover:underline"
                          >
                            Đăng nhập
                          </Link>
                          <span className="text-jt-slate/40" aria-hidden="true">/</span>
                          <Link
                            to="/dang-nhap?mode=register"
                            onClick={() => setAccountOpen(false)}
                            className="text-jt-navy hover:text-jt-burgundy hover:underline"
                          >
                            Đăng ký
                          </Link>
                        </div>
                        <Link to="/build-pc" onClick={() => setAccountOpen(false)} className="text-black hover:text-jt-burgundy">Build PC</Link>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setSearchOpen(false)
                setCategoryMenuOpen(false)
                setMobileOpen(true)
              }}
              aria-label="Mở menu"
              aria-expanded={mobileOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-jt-sand/30 text-jt-sand transition-colors hover:border-jt-sand hover:bg-jt-sand/10 focus-visible:outline-2 focus-visible:outline-jt-sand lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
      </div>

      {/* Thanh điều hướng phụ: trong suốt trên hero, chuyển nền trắng khi cuộn */}
      <div
        className={`hidden border-t ${transitionClass} lg:block ${
          isTransparent
            ? 'border-white/15 bg-black/20 text-jt-sand backdrop-blur-xs'
            : 'border-jt-slate/15 bg-white text-black shadow-xs'
        }`}
      >
        <div className="mx-auto flex h-11 max-w-[1600px] items-center gap-4 px-4 sm:px-6 lg:px-10">
          <button
            type="button"
            onClick={() => {
              setActiveMega(null)
              setSearchOpen(false)
              setCategoryMenuOpen((value) => !value)
            }}
            aria-expanded={categoryMenuOpen}
            aria-haspopup="true"
            className={`inline-flex h-full shrink-0 items-center gap-2 border-b-2 pr-3 text-[12px] font-bold uppercase tracking-[0.04em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-jt-burgundy ${
              categoryMenuOpen
                ? 'border-jt-burgundy text-jt-burgundy'
                : isTransparent
                  ? 'border-transparent text-jt-sand hover:text-white'
                  : 'border-transparent text-black hover:text-jt-burgundy'
            }`}
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span>Danh mục</span>
          </button>

          <span
            aria-hidden="true"
            className={`h-4 w-px shrink-0 ${isTransparent ? 'bg-white/30' : 'bg-jt-slate/30'}`}
          />

          <nav aria-label="Điều hướng chính" className="flex h-full min-w-0 flex-1 items-center gap-5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden xl:gap-7">
            {NAV_ITEMS.map((item) => {
              const isActive =
                pathname + search === item.to ||
                (item.to.indexOf('?') === -1 && item.to.indexOf('#') === -1 && pathname === item.to)
              return (
                <NavLink
                  key={item.label}
                  to={item.to}
                  className={`relative inline-flex h-full shrink-0 items-center gap-1 border-b-2 text-[12px] font-bold uppercase tracking-[0.03em] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-jt-burgundy ${
                    isActive
                      ? 'border-jt-burgundy text-jt-burgundy'
                      : item.hot
                        ? isTransparent
                          ? 'border-transparent text-jt-sand hover:text-white'
                          : 'border-transparent text-jt-burgundy hover:text-jt-terracotta'
                        : isTransparent
                          ? 'border-transparent text-jt-sand/90 hover:text-white'
                          : 'border-transparent text-black hover:text-jt-burgundy'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.hot && (
                    <span className="-mt-3 rounded bg-jt-burgundy px-1 py-0.5 text-[9px] font-extrabold leading-none text-white">
                      HOT
                    </span>
                  )}
                </NavLink>
              )
            })}
          </nav>
        </div>
      </div>
      {/* PANEL DANH MỤC (Mở ngay dưới header: Trái nhóm | Giữa danh mục con | Phải ảnh nổi bật) */}
      {categoryMenuOpen && !searchOpen && (
        <div className="hidden border-t border-jt-slate/25 bg-jt-sand-soft text-black shadow-md md:block">
          <div className="mx-auto grid max-w-[1440px] grid-cols-12 px-6 lg:px-10">
            {/* Trái: Nhóm danh mục */}
            <ul className="col-span-4 max-h-[70vh] overflow-y-auto border-r border-jt-slate/25 py-2 lg:col-span-3">
              {CATEGORY_MENU.map((cat) => {
                const Icon = cat.icon
                const active = cat.id === activeCategoryId
                return (
                  <li key={cat.id}>
                    <Link
                      to={cat.to}
                      onMouseEnter={() => setActiveCategoryId(cat.id)}
                      onFocus={() => setActiveCategoryId(cat.id)}
                      onClick={() => setCategoryMenuOpen(false)}
                      className={`flex items-center justify-between gap-2.5 px-3 py-2 text-[13px] font-medium transition-colors ${
                        active
                          ? 'bg-jt-slate/10 font-semibold text-black'
                          : 'text-black hover:bg-jt-sand/15'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? 'text-black' : 'text-black'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{cat.label}</span>
                      </span>
                      {cat.groups.length > 0 && (
                        <ChevronRight
                          className={`h-3.5 w-3.5 shrink-0 ${
                            active ? 'text-black' : 'text-jt-slate/70'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>

            {/* Giữa: Danh mục con */}
            <div className="col-span-8 max-h-[70vh] overflow-y-auto p-6 lg:col-span-6">
              <div className="flex items-center justify-between border-b border-jt-slate/25 pb-3">
                <h3 className="font-display text-base font-bold text-black">
                  {activeCategory.label}
                </h3>
                <Link
                  to={activeCategory.to}
                  onClick={() => setCategoryMenuOpen(false)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-black hover:underline"
                >
                  Xem tất cả
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5">
                {activeCategory.groups.map((grp) => (
                  <div key={grp.heading}>
                    <Link
                      to={grp.headingTo}
                      onClick={() => setCategoryMenuOpen(false)}
                      className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-black hover:text-black"
                    >
                      <span>{grp.heading}</span>
                      <ChevronRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                    <ul className="mt-2 space-y-1.5">
                      {grp.items.map((sub) => (
                        <li key={sub.label}>
                          <Link
                            to={sub.to}
                            onClick={() => setCategoryMenuOpen(false)}
                            className="block text-[13px] text-jt-slate transition-colors hover:text-black"
                          >
                            {sub.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Phải: Một ảnh sản phẩm nổi bật nếu đủ chỗ */}
            <div className="hidden border-l border-jt-slate/25 p-6 lg:col-span-3 lg:flex lg:flex-col lg:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-jt-slate">
                  Gợi ý nổi bật
                </p>
                <Link
                  to="/build-pc"
                  onClick={() => setCategoryMenuOpen(false)}
                  className="group mt-3 block"
                >
                  <div className="flex aspect-[4/3] items-center justify-center bg-white p-2">
                    <img
                      src="/images/products/pc-gaming/pc-cyberpower-rtx.png"
                      alt="Build PC theo nhu cầu"
                      className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  </div>
                  <p className="mt-3 font-display text-sm font-bold text-black group-hover:text-black">
                    Build PC theo ngân sách
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-jt-slate">
                    Chọn linh kiện và kiểm tra tương thích mẫu tại JATech.
                  </p>
                </Link>
              </div>
              <Link
                to="/ho-tro"
                onClick={() => setCategoryMenuOpen(false)}
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-black hover:text-black"
              >
                Tư vấn &amp; Hỗ trợ
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* MEGA MENU KHI HOVER MENU CHÍNH */}
      {megaData && !categoryMenuOpen && !searchOpen && (
        <div className="hidden border-t border-jt-slate/25 bg-jt-sand-soft text-black shadow-md lg:block">
          <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-8 px-10 py-6">
            <div className="col-span-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-black">
                {megaData.title}
              </p>
              <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 xl:grid-cols-3">
                {megaData.links.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      onClick={() => setActiveMega(null)}
                      className="group block border-b border-transparent py-1 hover:border-jt-burgundy/30"
                    >
                      <span className="text-sm font-semibold text-black group-hover:text-black">
                        {link.label}
                      </span>
                      {link.note && (
                        <span className="mt-0.5 block text-xs text-jt-slate">
                          {link.note}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-4 border-l border-jt-slate/25 pl-8">
              <Link
                to={megaData.feature.to}
                onClick={() => setActiveMega(null)}
                className="group flex items-center gap-4 py-1"
              >
                <img
                  src={megaData.feature.image}
                  alt={megaData.feature.title}
                  className="h-24 w-28 shrink-0 bg-white object-contain p-1"
                />
                <div>
                  <p className="font-display text-sm font-bold text-black group-hover:text-black">
                    {megaData.feature.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-jt-slate">
                    {megaData.feature.subtitle}
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* TÌM KIẾM MỞ DẠNG OVERLAY KHI NHẤN ICON */}
      {searchOpen && (
        <div className="border-t border-jt-slate/25 bg-white px-4 py-3.5 text-black shadow-md sm:px-6">
          <div className="mx-auto max-w-2xl">
            <form onSubmit={handleSearchSubmit} role="search" aria-label="Tìm kiếm sản phẩm">
              <div className="relative flex items-center">
                <Search
                  strokeWidth={1.75}
                  className="pointer-events-none absolute left-3.5 h-4 w-4 text-jt-slate/70"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Bạn đang tìm sản phẩm gì?"
                  className="h-10 w-full rounded-lg border border-jt-slate/35 bg-white pl-10 pr-20 text-sm text-black placeholder:text-jt-slate/70 focus:border-jt-navy focus:outline-none"
                />
                <button
                  type="submit"
                  className="absolute right-1 rounded-md bg-jt-burgundy px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-jt-terracotta"
                >
                  Tìm
                </button>
              </div>
            </form>

            {trimmed.length > 0 && (
              <div className="mt-2 overflow-hidden rounded-lg border border-jt-slate/25 bg-white">
                {suggestions.length > 0 ? (
                  <ul className="divide-y divide-jt-slate/10" role="listbox" aria-label="Gợi ý sản phẩm">
                    {suggestions.map((item) => (
                      <li key={item.id}>
                        <Link
                          to={`/san-pham/${item.id}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-jt-sand/15"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <img
                              src={item.image}
                              alt=""
                              className="h-10 w-10 shrink-0 bg-white object-contain p-0.5"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-black">
                                {item.name}
                              </p>
                              <p className="truncate text-xs text-jt-slate">
                                {getCategoryName(item.category)} • {item.shortSpec}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 text-sm font-bold text-black tabular-nums">
                            {formatVnd(item.price)}
                          </span>
                        </Link>
                      </li>
                    ))}
                    <li>
                      <button
                        type="button"
                        onClick={handleSearchSubmit}
                        className="flex w-full items-center justify-center gap-1.5 bg-jt-sand/15 px-4 py-2.5 text-xs font-semibold text-black hover:text-black"
                      >
                        Xem tất cả kết quả cho “{query.trim()}”
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  </ul>
                ) : (
                  <p className="px-4 py-3 text-center text-sm text-jt-slate">
                    Không tìm thấy sản phẩm mẫu khớp với “{query.trim()}”.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MOBILE & TABLET DRAWER (390px & 768px) */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu điều hướng"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <nav className="relative z-10 flex h-full w-full max-w-xs flex-col bg-white text-black shadow-xl">
            <div className="flex items-center justify-between border-b border-jt-slate/25 px-4 py-3.5">
              <span className="font-display text-lg font-extrabold text-black">JATech</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Đóng menu"
                className="rounded-lg p-1.5 text-jt-slate hover:bg-jt-slate/10 hover:text-black"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3">
              <ul className="divide-y divide-jt-slate/10">
                {NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-[42px] items-center justify-between py-2 text-sm font-semibold text-black hover:text-black"
                    >
                      <span>{item.label}</span>
                      <ArrowRight className="h-4 w-4 text-jt-slate/70" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="mt-4 border-t border-jt-slate/25 pt-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-jt-slate">
                  Danh mục sản phẩm
                </p>
                <ul className="space-y-1">
                  {CATEGORY_MENU.map((cat) => {
                    const Icon = cat.icon
                    const open = expandedMobileCat === cat.id
                    return (
                      <li key={cat.id} className="border-b border-jt-slate/10 last:border-b-0">
                        <div className="flex items-center justify-between">
                          <Link
                            to={cat.to}
                            onClick={() => setMobileOpen(false)}
                            className="flex flex-1 items-center gap-2.5 py-2 text-xs font-semibold text-black hover:text-black"
                          >
                            <Icon className="h-4 w-4 shrink-0 text-black" aria-hidden="true" />
                            <span>{cat.label}</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => setExpandedMobileCat(open ? null : cat.id)}
                            aria-expanded={open}
                            aria-label={`Mở danh mục con ${cat.label}`}
                            className="p-2 text-jt-slate hover:text-black"
                          >
                            <ChevronDown
                              className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        {open && (
                          <div className="space-y-2 pb-2.5 pl-6">
                            {cat.groups.map((grp) => (
                              <div key={grp.heading}>
                                <Link
                                  to={grp.headingTo}
                                  onClick={() => setMobileOpen(false)}
                                  className="block text-[11px] font-bold uppercase text-black"
                                >
                                  {grp.heading}
                                </Link>
                                <ul className="mt-1 space-y-1">
                                  {grp.items.map((sub) => (
                                    <li key={sub.label}>
                                      <Link
                                        to={sub.to}
                                        onClick={() => setMobileOpen(false)}
                                        className="block py-0.5 text-xs text-jt-slate hover:text-black"
                                      >
                                        {sub.label}
                                      </Link>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-jt-slate/25 px-4 py-3 text-xs font-medium text-jt-slate">
              <Link to="/ho-tro" onClick={() => setMobileOpen(false)} className="hover:text-black">
                Hỗ trợ &amp; Tư vấn
              </Link>
              <Link to="/gio-hang" onClick={() => setMobileOpen(false)} className="font-semibold text-black">
                Giỏ hàng ({totalCount})
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
