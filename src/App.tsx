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

function ScrollToTop() {
  const { pathname, search } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname, search])
  return null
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
        <ScrollToTop />
        <AppShell />
      </CartProvider>
    </BrowserRouter>
  )
}

export default App
