import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Boxes, ChartNoAxesCombined, LogOut, ShoppingCart } from 'lucide-react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { initialCatalog, type Catalog } from './admin/catalog'
import { ImportAdmin, type ChangeCatalog } from './admin/CatalogPages'
import { BuildsAdmin, CampaignsAdmin, ContentAdmin, SupportAdmin, type ChangeOperations } from './admin/OperationsPages'
import { AdminOrdersView, AdminOverviewView, AdminReportsView } from './admin/AdminDashboardViews'
import { AdminInventoryView, AdminProductsView, AdminTaxonomyView } from './admin/AdminCatalogViews'
import { AdminAuditLogsView, AdminBannersView, AdminUsersView } from './admin/AdminGovernanceViews'
import { operationsKey, readOperations, saveOperations } from '../data/adminOperations'
import './admin.css'

const modules = [
  { path: 'don-hang', label: 'Đơn hàng', adminOnly: false },
  { path: 'san-pham', label: 'Sản phẩm', adminOnly: false },
  { path: 'danh-muc', label: 'Danh mục & Thông số', adminOnly: false },
  { path: 'kho-hang', label: 'Kho hàng', adminOnly: false },
  { path: 'banner', label: 'Banner', adminOnly: false },
  { path: 'bao-cao', label: 'Báo cáo', adminOnly: false },
  { path: 'nhan-vien', label: 'Khách & Nhân sự', adminOnly: true },
  { path: 'nhat-ky', label: 'Nhật ký hệ thống', adminOnly: true },
  { path: 'nhap-du-lieu', label: 'Nhập dữ liệu (Demo)', adminOnly: false },
  { path: 'bao-hanh', label: 'Bảo hành (Demo)', adminOnly: false },
  { path: 'dich-vu', label: 'Dịch vụ (Demo)', adminOnly: false },
  { path: 'cau-hinh', label: 'Build PC (Demo)', adminOnly: false },
  { path: 'khuyen-mai', label: 'Khuyến mãi (Demo)', adminOnly: false },
  { path: 'noi-dung', label: 'Bài viết (Demo)', adminOnly: false },
] as const

function AdminOnlyForbidden({ roleCode }: { roleCode: string }) {
  return (
    <section className="ja-panel p-8 text-center">
      <p className="text-xs font-extrabold uppercase tracking-widest text-jt-burgundy">403 Forbidden</p>
      <h1 className="mt-2 font-display text-2xl font-extrabold">Chỉ dành cho ADMIN</h1>
      <p className="mt-2 text-sm text-jt-slate">
        Tài khoản vai trò <strong>{roleCode}</strong> không có quyền truy cập mục quản lý người dùng hoặc nhật ký hệ thống.
      </p>
      <Link to="/admin" className="ja-button ja-primary mt-5 inline-flex">
        Về Tổng quan
      </Link>
    </section>
  )
}

export function AdminPage() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const scrollProgressRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const [motionEnabled, setMotionEnabled] = useState(true)
  const motionEnabledRef = useRef(motionEnabled)
  motionEnabledRef.current = motionEnabled

  // Demo-only state for screens without backend APIs
  const [demoCatalog, setDemoCatalog] = useState<Catalog>(initialCatalog)
  const [operations, setOperations] = useState(readOperations)
  const [storageError, setStorageError] = useState('')

  const roleCode = user?.role?.code ?? 'CUSTOMER'
  const isAdmin = roleCode === 'ADMIN'

  useEffect(() => {
    const previousTitle = document.title
    document.title = 'JATech Admin'
    return () => {
      document.title = previousTitle
    }
  }, [])

  useEffect(() => {
    let frame = 0
    const updateProgress = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight
        const progress = maxScroll > 0 ? window.scrollY / maxScroll : 0
        if (scrollProgressRef.current) {
          scrollProgressRef.current.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`
        }
      })
    }
    updateProgress()
    window.addEventListener('scroll', updateProgress, { passive: true })
    window.addEventListener('resize', updateProgress)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', updateProgress)
      window.removeEventListener('resize', updateProgress)
    }
  }, [])

  useEffect(() => {
    const root = viewRef.current
    if (!root || !('IntersectionObserver' in window)) return
    window.scrollTo({ top: 0, behavior: motionEnabledRef.current ? 'smooth' : 'auto' })
    const panels = Array.from(
      root.querySelectorAll<HTMLElement>(
        '.ja-panel, .ja-kpis > div, .ja-page-heading, .ja-operation-tabs, .ja-editor, .ja-case',
      ),
    )
    const belowFold = panels.filter((panel) => panel.getBoundingClientRect().top > window.innerHeight * 0.88)
    belowFold.forEach((panel) => panel.classList.add('ja-reveal-pending'))
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove('ja-reveal-pending')
            entry.target.classList.add('ja-revealed')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.08, rootMargin: '0px 0px -5% 0px' },
    )
    belowFold.forEach((panel) => observer.observe(panel))
    return () => observer.disconnect()
  }, [location.pathname])

  useEffect(() => {
    const syncOperations = (event: StorageEvent) => {
      if (event.key === operationsKey || event.key === null) setOperations(readOperations())
    }
    window.addEventListener('storage', syncOperations)
    return () => window.removeEventListener('storage', syncOperations)
  }, [])

  const changeCatalog: ChangeCatalog = (update, message) => {
    const entry = {
      id: crypto.randomUUID(),
      action: `${message} · ${user?.fullName ?? roleCode}`,
      date: new Date().toISOString(),
    }
    setDemoCatalog((current) => ({
      ...update(current),
      history: [entry, ...current.history].slice(0, 250),
    }))
  }

  const changeOperations: ChangeOperations = (update, action) => {
    try {
      setOperations(saveOperations(update))
      changeCatalog((current) => current, action)
      setStorageError('')
      return true
    } catch {
      setStorageError('Trình duyệt không lưu được thay đổi demo.')
      return false
    }
  }

  const operationsProps = { operations, change: changeOperations }

  return (
    <div
      className={`ja-admin ${
        location.pathname === '/admin'
          ? 'ja-admin-overview'
          : location.pathname === '/admin/don-hang'
            ? 'ja-admin-orders'
            : ''
      } ${motionEnabled ? 'ja-motion-enabled' : ''}`}
    >
      <div className="ja-scroll-progress" ref={scrollProgressRef} aria-hidden="true" />
      <aside className="ja-sidebar">
        <Link to="/admin" className="ja-brand">
          JATech <span>Admin</span>
        </Link>
        <nav aria-label="Quản trị JATech">
          <NavLink to="/admin" end>
            <ChartNoAxesCombined size={20} aria-hidden="true" /> Tổng quan
          </NavLink>
          {modules
            .filter(({ adminOnly }) => !adminOnly || isAdmin)
            .map(({ path, label }) => (
              <NavLink key={path} to={`/admin/${path}`}>
                {path === 'don-hang' ? (
                  <ShoppingCart size={18} aria-hidden="true" />
                ) : (
                  <Boxes size={18} aria-hidden="true" />
                )}
                {label}
              </NavLink>
            ))}
        </nav>
        <Link to="/" className="ja-store-link">
          <ArrowLeft size={17} aria-hidden="true" /> Về cửa hàng
        </Link>
      </aside>

      <main className="ja-workspace">
        <div className="ja-demo">
          <span>{roleCode}</span>
          <strong>{user?.fullName}</strong> ({user?.email})
          {storageError && <span className="text-red-700">{storageError}</span>}
          <button
            className="ja-motion-toggle"
            type="button"
            aria-pressed={motionEnabled}
            onClick={() => setMotionEnabled((enabled) => !enabled)}
          >
            <span aria-hidden="true" />
            {motionEnabled ? 'Tắt hiệu ứng' : 'Bật hiệu ứng'}
          </button>
          <button
            type="button"
            className="ja-button inline-flex items-center gap-1.5"
            onClick={() => void logout()}
          >
            <LogOut size={14} aria-hidden="true" /> Đăng xuất
          </button>
        </div>

        <div className="ja-view" ref={viewRef} key={location.pathname}>
          <Routes>
            <Route index element={<AdminOverviewView />} />
            <Route path="don-hang" element={<AdminOrdersView />} />
            <Route path="san-pham" element={<AdminProductsView />} />
            <Route path="danh-muc" element={<AdminTaxonomyView />} />
            <Route path="kho-hang" element={<AdminInventoryView />} />
            <Route path="banner" element={<AdminBannersView />} />
            <Route path="bao-cao" element={<AdminReportsView />} />

            <Route
              path="nhan-vien"
              element={isAdmin ? <AdminUsersView /> : <AdminOnlyForbidden roleCode={roleCode} />}
            />
            <Route
              path="khach-hang"
              element={isAdmin ? <AdminUsersView /> : <AdminOnlyForbidden roleCode={roleCode} />}
            />
            <Route
              path="nhat-ky"
              element={isAdmin ? <AdminAuditLogsView /> : <AdminOnlyForbidden roleCode={roleCode} />}
            />

            {/* Demo-only shells (no backend endpoints yet) */}
            <Route
              path="nhap-du-lieu"
              element={<ImportAdmin catalog={demoCatalog} change={changeCatalog} reserved={new Map()} />}
            />
            <Route
              path="bao-hanh"
              element={<SupportAdmin key="warranty" {...operationsProps} orders={[]} appointment={false} />}
            />
            <Route
              path="dich-vu"
              element={<SupportAdmin key="service" {...operationsProps} orders={[]} appointment />}
            />
            <Route path="cau-hinh" element={<BuildsAdmin {...operationsProps} />} />
            <Route path="khuyen-mai" element={<CampaignsAdmin {...operationsProps} />} />
            <Route path="noi-dung" element={<ContentAdmin {...operationsProps} />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  )
}
