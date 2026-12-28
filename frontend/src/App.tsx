import { Suspense, lazy, useEffect, useRef } from 'react'
import { BrowserRouter, Routes, Route, useLocation, Navigate, Outlet } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { CatalogProvider } from './context/CatalogContext'
import { CartProvider } from './context/CartContext'
import { useCatalog } from './hooks/useCatalog'
import { CatalogStatus } from './components/CatalogStatus'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { ToastContainer } from './components/ToastContainer'
import { HomePage } from './pages/HomePage'

const CatalogPage = lazy(() => import('./pages/CatalogPage').then((m) => ({ default: m.CatalogPage })))
const DealsPage = lazy(() => import('./pages/DealsPage').then((m) => ({ default: m.DealsPage })))
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage })))
const BuildPcPage = lazy(() => import('./pages/BuildPcPage').then((m) => ({ default: m.BuildPcPage })))
const CartPage = lazy(() => import('./pages/CartPage').then((m) => ({ default: m.CartPage })))
const SupportPage = lazy(() => import('./pages/SupportPage').then((m) => ({ default: m.SupportPage })))
const NewsPage = lazy(() => import('./pages/NewsPage').then((m) => ({ default: m.NewsPage })))
const WarrantyPage = lazy(() => import('./pages/WarrantyPage').then((m) => ({ default: m.WarrantyPage })))
const HomeServicePage = lazy(() => import('./pages/HomeServicePage').then((m) => ({ default: m.HomeServicePage })))
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })))
const CheckoutPage = lazy(() => import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })))
const OrdersPage = lazy(() => import('./pages/OrdersPage').then((m) => ({ default: m.OrdersPage })))
const OrderDetailPage = lazy(() => import('./pages/OrderDetailPage').then((m) => ({ default: m.OrderDetailPage })))
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })))
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })))

/** Waits for the public staging catalog before resolving listing and detail routes. */
function CatalogRoutes() {
  const { status } = useCatalog()
  return status === 'ready' ? <Outlet /> : <CatalogStatus />
}

function ScrollToTop() {
  const { pathname, search, hash } = useLocation()
  const previousPath = useRef('')

  useEffect(() => {
    const samePage = previousPath.current === pathname
    previousPath.current = pathname
    if (hash) {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
    }
    if (samePage && pathname.startsWith('/admin/') && !hash) return
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname, search, hash])

  useEffect(() => {
    const handleSameRouteClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement | null)?.closest('a')
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return
      const href = anchor.getAttribute('href')
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return

      try {
        const url = new URL(anchor.href, window.location.origin)
        if (url.origin !== window.location.origin) return
        if (url.pathname === pathname && url.search === search && !url.hash) {
          window.scrollTo({ top: 0, behavior: 'smooth' })
          window.dispatchEvent(new CustomEvent('jatech:reset-page'))
        }
      } catch {
        // Ignore malformed URLs
      }
    }

    document.addEventListener('click', handleSameRouteClick)
    return () => document.removeEventListener('click', handleSameRouteClick)
  }, [pathname, search])

  return null
}

function SupportRoute() {
  const { hash } = useLocation()

  if (hash === '#bao-hanh') {
    return <Navigate to="/bao-hanh#tra-cuu" replace />
  }

  if (hash === '#dich-vu') {
    return <Navigate to="/dich-vu-tan-nha#quy-trinh" replace />
  }

  return <SupportPage />
}

function AppShell() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'

  return (
    <div className="flex min-h-screen flex-col bg-white text-black">
      <Header />
      <main className={`flex-1 ${isHome ? '' : 'pt-[68px] lg:pt-[112px]'}`}>
        <Suspense
          fallback={
            <div className="flex min-h-[50vh] items-center justify-center text-sm font-medium text-jt-slate">
              Đang tải nội dung...
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route element={<CatalogRoutes />}>
              <Route path="/linh-kien-pc" element={<CatalogPage mode="pc-parts" />} />
              <Route path="/laptop-phu-kien" element={<CatalogPage mode="laptop-accessories" />} />
              <Route path="/tim-kiem" element={<CatalogPage mode="search" />} />
              <Route path="/san-pham/:id" element={<ProductDetailPage />} />
            </Route>
            <Route path="/uu-dai" element={<DealsPage />} />
            <Route path="/tin-tuc" element={<NewsPage />} />
            <Route path="/build-pc" element={<BuildPcPage />} />
            <Route path="/gio-hang" element={<CartPage />} />
            <Route path="/dat-hang" element={<CheckoutPage />} />
            <Route path="/don-hang" element={<OrdersPage />} />
            <Route path="/don-hang/:orderCode" element={<OrderDetailPage />} />
            <Route path="/dang-nhap" element={<AuthPage />} />
            <Route path="/bao-hanh" element={<WarrantyPage />} />
            <Route path="/dich-vu-tan-nha" element={<HomeServicePage />} />
            <Route path="/ho-tro" element={<SupportRoute />} />
            <Route path="/gioi-thieu" element={<AboutPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <ToastContainer />
    </div>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CatalogProvider>
          <CartProvider>
            <ScrollToTop />
            <Routes>
              <Route path="/admin/*" element={
                <Suspense fallback={<p role="status" className="p-6">Đang tải trang quản trị…</p>}>
                  <AdminPage />
                </Suspense>
              } />
              <Route path="*" element={<AppShell />} />
            </Routes>
          </CartProvider>
        </CatalogProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
