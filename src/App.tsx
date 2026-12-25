import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { CartProvider } from './context/CartContext'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { ToastContainer } from './components/ToastContainer'
import { HomePage } from './pages/HomePage'
import { CatalogPage } from './pages/CatalogPage'
import { DealsPage } from './pages/DealsPage'
import { ProductDetailPage } from './pages/ProductDetailPage'
import { BuildPcPage } from './pages/BuildPcPage'
import { CartPage } from './pages/CartPage'
import { SupportPage } from './pages/SupportPage'
import { NewsPage } from './pages/NewsPage'
import { WarrantyPage } from './pages/WarrantyPage'
import { HomeServicePage } from './pages/HomeServicePage'

function ScrollToTop() {
  const { pathname, search, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
    }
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
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/linh-kien-pc" element={<CatalogPage mode="pc-parts" />} />
          <Route path="/laptop-phu-kien" element={<CatalogPage mode="laptop-accessories" />} />
          <Route path="/tim-kiem" element={<CatalogPage mode="search" />} />
          <Route path="/uu-dai" element={<DealsPage />} />
          <Route path="/tin-tuc" element={<NewsPage />} />
          <Route path="/san-pham/:id" element={<ProductDetailPage />} />
          <Route path="/build-pc" element={<BuildPcPage />} />
          <Route path="/gio-hang" element={<CartPage />} />
          <Route path="/bao-hanh" element={<WarrantyPage />} />
          <Route path="/dich-vu-tan-nha" element={<HomeServicePage />} />
          <Route path="/ho-tro" element={<SupportRoute />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <ToastContainer />
    </div>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <CartProvider>
        <ScrollToTop />
        <AppShell />
      </CartProvider>
    </BrowserRouter>
  )
}

export default App
