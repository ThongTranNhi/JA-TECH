import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation, Navigate, Outlet } from 'react-router-dom'
import { CartProvider } from './context/CartContext'
import { CatalogProvider } from './context/CatalogContext'
import { useCatalog } from './hooks/useCatalog'
import { CatalogStatus } from './components/CatalogStatus'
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

function ScrollToTop() {
  const { pathname, search } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname, search])
  return null
}

/** Waits for the catalog before resolving listing and detail routes. */
function CatalogRoutes() {
  const { status } = useCatalog()
  return status === 'ready' ? <Outlet /> : <CatalogStatus />
}

function AppShell() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'

  return (
    <div className="flex min-h-screen flex-col bg-white text-black">
      <Header />
      <main className={`flex-1 ${isHome ? '' : 'pt-[72px]'}`}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route element={<CatalogRoutes />}>
            <Route path="/linh-kien-pc" element={<CatalogPage mode="pc-parts" />} />
            <Route path="/laptop-phu-kien" element={<CatalogPage mode="laptop-accessories" />} />
            <Route path="/tim-kiem" element={<CatalogPage mode="search" />} />
            <Route path="/uu-dai" element={<DealsPage />} />
            <Route path="/san-pham/:id" element={<ProductDetailPage />} />
          </Route>
          <Route path="/build-pc" element={<BuildPcPage />} />
          <Route path="/gio-hang" element={<CartPage />} />
          <Route path="/ho-tro" element={<SupportPage />} />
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
        <CatalogProvider>
          <ScrollToTop />
          <AppShell />
        </CatalogProvider>
      </CartProvider>
    </BrowserRouter>
  )
}

export default App
