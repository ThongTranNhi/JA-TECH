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
  LayoutGrid,
} from 'lucide-react'
import { PRODUCTS, getCategoryName } from '../data/products'
import { CATEGORY_MENU } from '../data/categoryMenu'
import { formatVnd } from '../utils/format'
import { useCart } from '../hooks/useCart'
import { useScrollState, usePrefersReducedMotion } from '../hooks/useMotion'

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
      { label: 'Card đồ họa (GPU)', to: '/linh-kien-pc?category=gpu', note: 'RTX 4060, 4070 Super' },
      { label: 'Bo mạch chủ', to: '/linh-kien-pc?category=mainboard', note: 'LGA1700 & AM5' },
      { label: 'RAM & SSD NVMe', to: '/linh-kien-pc?category=ram', note: 'DDR5 & PCIe Gen4' },
      { label: 'Nguồn, Case & Tản nhiệt', to: '/linh-kien-pc?category=psu-case-cooling' },
    ],
    feature: {
      title: 'Tự Build PC theo ngân sách',
      subtitle: 'Kiểm tra tương thích socket, RAM và công suất nguồn mẫu.',
      image: '/images/build-pc-showcase.jpg',
      to: '/build-pc',
    },
  },
  Laptop: {
    title: 'Laptop học tập, văn phòng & kỹ thuật',
    links: [
      { label: 'Laptop cho sinh viên', to: '/laptop-phu-kien?need=student-laptop', note: 'Gọn nhẹ, pin lâu' },
      { label: 'Laptop IT & Sáng tạo', to: '/laptop-phu-kien?need=creator', note: 'RAM 32GB, GPU rời' },
      { label: 'Laptop làm việc từ xa', to: '/laptop-phu-kien?need=remote-work' },
      { label: 'Tất cả Laptop', to: '/laptop-phu-kien?category=laptop' },
    ],
    feature: {
      title: 'JATech ProBook 14 OLED (Mẫu)',
      subtitle: 'Mỏng nhẹ 1.2kg, màn hình 2.8K OLED cho sinh viên và văn phòng.',
      image: '/images/laptop-studio.jpg',
      to: '/san-pham/laptop-zenbook-14',
    },
  },
  'Thiết bị thông minh': {
    title: 'Thiết bị đeo & phụ trợ thông minh',
    links: [
      { label: 'Đồng hồ thông minh', to: '/laptop-phu-kien?category=smartwatch', note: 'Theo dõi sức khỏe & thông báo' },
      { label: 'Kính mắt thông minh', to: '/laptop-phu-kien?category=smartglasses', note: 'Âm thanh mở, lọc ánh sáng xanh' },
      { label: 'Góc làm việc từ xa', to: '/laptop-phu-kien?need=remote-work' },
    ],
    feature: {
      title: 'Đồng hồ & Kính thông minh',
      subtitle: 'Thiết kế tối giản cho nhịp sống di chuyển và họp trực tuyến.',
      image: '/images/smart-wearables.jpg',
      to: '/laptop-phu-kien?group=smart-devices',
    },
  },
}

const NAV_ITEMS = [
  { label: 'Cửa hàng', to: '/' },
  { label: 'Linh kiện PC', to: '/linh-kien-pc' },
  { label: 'Laptop', to: '/laptop-phu-kien?category=laptop' },
  { label: 'Phụ kiện', to: '/laptop-phu-kien?category=peripherals' },
  { label: 'Thiết bị thông minh', to: '/laptop-phu-kien?group=smart-devices' },
  { label: 'Build PC', to: '/build-pc' },
  { label: 'Ưu đãi', to: '/uu-dai' },
]

export function Header() {
  const { totalCount } = useCart()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const { scrolled, direction } = useScrollState(24)
  const reducedMotion = usePrefersReducedMotion()

  const isHome = pathname === '/'
  const isTransparent = isHome && !scrolled

  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false)
  const [activeCategoryId, setActiveCategoryId] = useState<string>(CATEGORY_MENU[0].id)
  const [activeMega, setActiveMega] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  const headerRef = useRef<HTMLElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const accountRef = useRef<HTMLDivElement>(null)

  const trimmed = query.trim().toLowerCase()
  const suggestions = trimmed
    ? PRODUCTS.filter(
        (p) =>
          p.name.toLowerCase().includes(trimmed) ||
          p.brand.toLowerCase().includes(trimmed) ||
          p.shortSpec.toLowerCase().includes(trimmed) ||
          getCategoryName(p.category).toLowerCase().includes(trimmed)
      ).slice(0, 5)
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

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!query.trim()) return
    setSearchOpen(false)
    setMobileOpen(false)
    navigate(`/tim-kiem?q=${encodeURIComponent(query.trim())}`)
  }

  const transitionClass = reducedMotion ? '' : 'transition-all duration-300 ease-out'
  const megaData = activeMega ? MEGA_MENUS[activeMega] : null
  const hideOnScrollDown =
    isHome &&
    scrolled &&
    direction === 'down' &&
    !activeMega &&
    !categoryMenuOpen &&
    !searchOpen &&
    !mobileOpen &&
    !accountOpen

  const solidHeader = !isTransparent || Boolean(activeMega) || searchOpen || categoryMenuOpen

  return (
    <header
      ref={headerRef}
      onMouseLeave={() => setActiveMega(null)}
      className={`fixed inset-x-0 top-0 z-50 ${transitionClass} ${
        hideOnScrollDown ? '-translate-y-full' : 'translate-y-0'
      } ${
        !solidHeader
          ? 'bg-gradient-to-b from-black/60 to-transparent text-white'
          : 'border-b border-slate-200 bg-white text-[#2b5278] shadow-xs'
      }`}
    >
      {/* Top-right Utility Row (visible at top AND when scrolled-up white bar appears, matching reference) */}
      <div className="hidden lg:block">
        <div
          className={`mx-auto flex max-w-[1440px] items-center justify-end gap-6 px-5 pt-2 text-[11px] font-medium sm:px-8 lg:px-10 ${
            isTransparent && !activeMega && !searchOpen ? 'text-white/90' : 'text-slate-600'
          }`}
        >
          <Link to="/ho-tro" className="hover:underline underline-offset-4">
            Hỗ trợ
          </Link>
          <Link to="/ho-tro" className="hover:underline underline-offset-4">
            Dành cho doanh nghiệp
          </Link>
        </div>
      </div>

      {/* Main Horizontal Navigation Row */}
      <div
        className={`mx-auto flex max-w-[1440px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-10 ${transitionClass} ${
          scrolled ? 'py-3' : 'py-3.5'
        }`}
      >
        {/* Left: Clean Wordmark Logo + Danh mục button */}
        <div className="relative flex shrink-0 items-center gap-3">
          <Link
            to="/"
            className="shrink-0 font-display text-xl font-extrabold tracking-tight sm:text-2xl"
            aria-label="Trang chủ JATech"
          >
            JATech
          </Link>

          <button
            type="button"
            onClick={() => {
              setActiveMega(null)
              setSearchOpen(false)
              setCategoryMenuOpen((v) => !v)
            }}
            aria-expanded={categoryMenuOpen}
            aria-haspopup="true"
            className={`hidden items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold lg:inline-flex ${transitionClass} ${
              !solidHeader
                ? 'bg-white/15 text-white hover:bg-white/25'
                : 'bg-[#ead8b1]/35 text-[#2b5278] hover:bg-[#ead8b1]/60'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Danh mục</span>
            <ChevronDown
              className={`h-3 w-3 transition-transform ${categoryMenuOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          {/* Vertical Category Sidebar + Multi-column Flyout Panel */}
          {categoryMenuOpen && (
            <div className="absolute left-0 top-full z-50 mt-3 flex w-[880px] max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-xl border border-[#61787b]/30 bg-white text-slate-800 shadow-2xl">
              {/* Left: 16 Categories */}
              <ul className="w-64 shrink-0 border-r border-slate-200 bg-white py-1.5 max-h-[75vh] overflow-y-auto">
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
                        className={`flex items-center justify-between gap-2.5 px-3.5 py-2 text-[13px] font-medium transition-colors ${
                          active
                            ? 'bg-[#ead8b1]/35 font-semibold text-[#a52e45]'
                            : 'text-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors ${
                              active
                                ? 'bg-[#a52e45] text-white'
                                : 'bg-[#a52e45]/10 text-[#a52e45]'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <span className="truncate">{cat.label}</span>
                        </span>
                        <ChevronRight
                          className={`h-3.5 w-3.5 shrink-0 ${
                            active ? 'text-[#a52e45]' : 'text-slate-400'
                          }`}
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  )
                })}
              </ul>

              {/* Right: Active Category Multi-column Subgroups */}
              {(() => {
                const activeCat =
                  CATEGORY_MENU.find((c) => c.id === activeCategoryId) ?? CATEGORY_MENU[0]
                return (
                  <div className="flex-1 overflow-y-auto p-6 max-h-[75vh]">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                      <h3 className="font-display text-lg font-bold text-[#2b5278]">
                        {activeCat.label}
                      </h3>
                      <Link
                        to={activeCat.to}
                        onClick={() => setCategoryMenuOpen(false)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#a52e45] hover:underline"
                      >
                        Xem tất cả
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-6 xl:grid-cols-3">
                      {activeCat.groups.map((grp) => (
                        <div key={grp.heading}>
                          <Link
                            to={grp.headingTo}
                            onClick={() => setCategoryMenuOpen(false)}
                            className="inline-flex items-center gap-1 text-[13px] font-bold text-[#2b5278] hover:text-[#a52e45]"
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
                                  className="block text-xs text-slate-600 transition-colors hover:text-[#a52e45]"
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
                )
              })()}
            </div>
          )}
        </div>

        {/* Center: Clean Horizontal Nav */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden items-center justify-center gap-1 lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const hasMega = Boolean(MEGA_MENUS[item.label])
            const isActive =
              pathname + search === item.to ||
              (item.to.indexOf('?') === -1 && pathname === item.to)
            const lightText = isTransparent && !activeMega && !searchOpen

            return (
              <div
                key={item.to}
                onMouseEnter={() => setActiveMega(hasMega ? item.label : null)}
                className="relative"
              >
                <NavLink
                  to={item.to}
                  onFocus={() => setActiveMega(hasMega ? item.label : null)}
                  className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap ${transitionClass} ${
                    lightText
                      ? isActive
                        ? 'bg-[#a52e45] text-white'
                        : 'text-white/95 hover:bg-white/15 hover:text-[#ead8b1]'
                      : isActive
                        ? 'text-[#a52e45]'
                        : 'text-slate-800 hover:bg-slate-100 hover:text-[#2b5278]'
                  }`}
                >
                  {item.label}
                  {hasMega && (
                    <ChevronDown
                      className={`h-3 w-3 opacity-70 transition-transform ${
                        activeMega === item.label ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </NavLink>
              </div>
            )
          })}
        </nav>

        {/* Right: Search, Cart, Account, Mobile Menu */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveMega(null)
              setSearchOpen((v) => !v)
            }}
            aria-label={searchOpen ? 'Đóng tìm kiếm' : 'Tìm kiếm'}
            aria-expanded={searchOpen}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full ${transitionClass} ${
              isTransparent && !activeMega && !searchOpen
                ? 'text-white hover:bg-white/15'
                : 'text-slate-800 hover:bg-slate-100'
            }`}
          >
            {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>

          <Link
            to="/gio-hang"
            aria-label={`Giỏ hàng, hiện có ${totalCount} sản phẩm`}
            className={`relative inline-flex h-10 items-center justify-center gap-1 rounded-full px-2.5 ${transitionClass} ${
              isTransparent && !activeMega && !searchOpen
                ? 'text-white hover:bg-white/15'
                : 'text-slate-800 hover:bg-slate-100'
            }`}
          >
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
            {totalCount > 0 && (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#a52e45] px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                {totalCount}
              </span>
            )}
          </Link>

          <div ref={accountRef} className="relative">
            <button
              type="button"
              onClick={() => setAccountOpen((v) => !v)}
              aria-expanded={accountOpen}
              aria-label="Tài khoản demo"
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full ${transitionClass} ${
                isTransparent && !activeMega && !searchOpen
                  ? 'text-white hover:bg-white/15'
                  : 'text-slate-800 hover:bg-slate-100'
              }`}
            >
              <User className="h-5 w-5" aria-hidden="true" />
            </button>

            {accountOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 text-slate-900 shadow-lg">
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#a52e45]" aria-hidden="true" />
                  <div className="text-xs leading-relaxed text-slate-600">
                    <p className="font-semibold text-slate-900">Tài khoản (Chế độ Demo)</p>
                    <p className="mt-1">
                      Tính năng đăng nhập và lịch sử đơn hàng chưa tích hợp backend trong bản demo này.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={mobileOpen}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full lg:hidden ${transitionClass} ${
              isTransparent && !activeMega && !searchOpen
                ? 'text-white hover:bg-white/15'
                : 'text-slate-800 hover:bg-slate-100'
            }`}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Editorial Mega-Menu (on hover/focus only) */}
      {megaData && !searchOpen && (
        <div className="hidden border-t border-slate-200 bg-white text-slate-900 shadow-lg lg:block">
          <div className="mx-auto grid max-w-7xl grid-cols-12 gap-8 px-6 py-7">
            <div className="col-span-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {megaData.title}
              </p>
              <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5">
                {megaData.links.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      onClick={() => setActiveMega(null)}
                      className="group block rounded-lg p-2 hover:bg-slate-50"
                    >
                      <span className="text-sm font-semibold text-slate-900 group-hover:text-[#a52e45]">
                        {link.label}
                      </span>
                      {link.note && (
                        <span className="mt-0.5 block text-xs text-slate-500">
                          {link.note}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-5 border-l border-slate-200 pl-8">
              <Link
                to={megaData.feature.to}
                onClick={() => setActiveMega(null)}
                className="group flex items-center gap-4 rounded-xl bg-slate-50 p-3 transition-colors hover:bg-slate-100"
              >
                <img
                  src={megaData.feature.image}
                  alt={megaData.feature.title}
                  className="h-24 w-32 shrink-0 rounded-lg object-cover"
                />
                <div>
                  <p className="font-display text-sm font-bold text-slate-900 group-hover:text-[#a52e45]">
                    {megaData.feature.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {megaData.feature.subtitle}
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-lg sm:px-6">
          <div className="mx-auto max-w-3xl">
            <form onSubmit={handleSearchSubmit} role="search" aria-label="Tìm kiếm sản phẩm">
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm CPU, RTX 4060, laptop sinh viên, đồng hồ, kính thông minh..."
                  className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 pl-10 pr-20 text-sm text-slate-900 placeholder:text-slate-500 focus:border-[#2b5278] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 rounded-md bg-[#a52e45] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#8c2438]"
                >
                  Tìm
                </button>
              </div>
            </form>

            {trimmed.length > 0 && (
              <div className="mt-2 overflow-hidden rounded-lg border border-slate-200 bg-white">
                {suggestions.length > 0 ? (
                  <ul className="divide-y divide-slate-100" role="listbox">
                    {suggestions.map((item) => (
                      <li key={item.id}>
                        <Link
                          to={`/san-pham/${item.id}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {item.name}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {getCategoryName(item.category)} • {item.shortSpec}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-semibold text-[#a52e45] tabular-nums">
                            {formatVnd(item.price)}
                          </span>
                        </Link>
                      </li>
                    ))}
                    <li>
                      <button
                        type="button"
                        onClick={handleSearchSubmit}
                        className="flex w-full items-center justify-center gap-1.5 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-[#a52e45] hover:bg-slate-100"
                      >
                        Xem tất cả kết quả cho “{query.trim()}”
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  </ul>
                ) : (
                  <p className="px-4 py-3 text-center text-sm text-slate-600">
                    Không tìm thấy sản phẩm mẫu khớp với “{query.trim()}”.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Menu di động"
          className="border-t border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-xl lg:hidden"
        >
          <ul className="divide-y divide-slate-100">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center justify-between py-2.5 text-sm font-semibold text-slate-900 hover:text-[#a52e45]"
                >
                  <span>{item.label}</span>
                  <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-5 border-t border-slate-200 pt-3 text-xs font-medium text-slate-600">
            <Link to="/ho-tro" onClick={() => setMobileOpen(false)} className="hover:text-[#a52e45]">
              Hỗ trợ
            </Link>
            <Link to="/ho-tro" onClick={() => setMobileOpen(false)} className="hover:text-[#a52e45]">
              Dành cho doanh nghiệp
            </Link>
          </div>
        </nav>
      )}
    </header>
  )
}
