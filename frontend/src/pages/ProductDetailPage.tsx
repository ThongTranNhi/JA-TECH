import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
} from 'lucide-react'
import { getCategoryName, PRODUCTS } from '../data/products'
import { calcDiscountPercent, formatVnd } from '../utils/format'
import { useCart } from '../hooks/useCart'
import { useCatalog } from '../hooks/useCatalog'
import { ProductCard } from '../components/ProductCard'

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { snapshot: { products } } = useCatalog()
  const catalogList = products.length > 0 ? products : PRODUCTS
  const product = id
    ? catalogList.find((item) => item.slug === id) ?? catalogList.find((item) => item.id === id)
    : undefined
  const { addProduct, pendingProductIds } = useCart()
  const [selectedVariantId, setSelectedVariantId] = useState('')
  const [quantity, setQuantity] = useState(1)

  useEffect(() => {
    setSelectedVariantId(product?.variants?.[0]?.id ?? '')
    setQuantity(1)
  }, [product])

  if (!product) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-20 text-center sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-jt-burgundy">JATech · Cửa hàng công nghệ</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-black">Không tìm thấy sản phẩm</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-jt-slate">Sản phẩm này chưa có trong danh mục hiện tại.</p>
        <Link to="/" className="mt-7 inline-flex items-center gap-2 rounded-full bg-jt-burgundy px-5 py-3 text-sm font-bold text-white transition hover:brightness-95">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Về trang chủ
        </Link>
      </main>
    )
  }

  const activeVariant = product.variants?.find((variant) => variant.id === selectedVariantId)
  const finalPrice = product.price + (activeVariant?.priceDelta ?? 0)
  const discount = calcDiscountPercent(finalPrice, product.originalPrice)
  const isPending = Boolean(product.dbId && pendingProductIds.has(product.dbId))
  const isOutOfStock = product.stockStatus === 'Hết hàng'
  const related = catalogList.filter(
    (item) => item.id !== product.id && (item.category === product.category || item.categoryGroup === product.categoryGroup),
  ).slice(0, 4)

  function handleAddToCart() {
    if (!product) return
    void addProduct(product, quantity)
  }

  return (
    <main className="mx-auto max-w-[1320px] px-4 pb-16 pt-5 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-jt-slate sm:text-sm">
        <Link to="/" className="transition hover:text-jt-burgundy">Trang chủ</Link>
        <ChevronRight className="h-3.5 w-3.5 text-jt-slate/50" aria-hidden="true" />
        <Link to={product.categoryGroup === 'pc-parts' ? '/linh-kien-pc' : '/laptop-phu-kien'} className="transition hover:text-jt-burgundy">
          {getCategoryName(product.category)}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-jt-slate/50" aria-hidden="true" />
        <span className="max-w-[48vw] truncate font-semibold text-black" aria-current="page">{product.name}</span>
      </nav>

      <section className="mt-5 grid gap-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(390px,0.9fr)] lg:items-start lg:gap-10" aria-labelledby="product-title">
        <div>
          <div className="relative grid min-h-[340px] place-items-center overflow-hidden rounded-[26px] border border-jt-slate/15 bg-[#f4f4f1] p-6 sm:min-h-[480px] sm:p-12">
            <div className="pointer-events-none absolute inset-0 opacity-50" style={{ backgroundImage: 'radial-gradient(#d7d9d6 0.75px, transparent 0.75px)', backgroundSize: '18px 18px' }} />
            <img
              src={product.image}
              alt={product.name}
              fetchPriority="high"
              decoding="async"
              className="relative z-[1] max-h-[420px] w-full object-contain drop-shadow-[0_24px_22px_rgba(23,32,36,0.12)]"
            />
            <span className="absolute bottom-4 left-4 z-[1] inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/90 px-3.5 py-2 text-[11px] font-semibold text-jt-slate shadow-sm backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-jt-burgundy" /> Hình ảnh sản phẩm minh họa
            </span>
            {discount !== null && discount > 0 && (
              <span className="absolute left-4 top-4 z-[1] rounded-full bg-jt-burgundy px-3 py-1.5 text-xs font-extrabold text-white">-{discount}%</span>
            )}
          </div>
          <div className="mt-4 flex items-center justify-between border-b border-jt-slate/20 pb-3 text-xs text-jt-slate">
            <span className="font-semibold text-black">{product.brand} <span className="mx-1 text-jt-slate/50">/</span> {getCategoryName(product.category)}</span>
            <span>Ảnh và thông tin theo dữ liệu sản phẩm mẫu</span>
          </div>
        </div>

        <div className="lg:sticky lg:top-24">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <span className="rounded-full bg-jt-sand/70 px-3 py-1.5 font-bold uppercase tracking-[0.12em] text-jt-navy">JATech chọn lọc</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-jt-slate">
              <Star className="h-4 w-4 fill-jt-burgundy text-jt-burgundy" aria-hidden="true" />
              {product.rating.toFixed(1)} <span className="font-normal">({product.reviewCount} lượt đánh giá mẫu)</span>
            </span>
          </div>
          <h1 id="product-title" className="mt-4 font-display text-[30px] font-extrabold leading-[1.12] tracking-[-0.035em] text-black sm:text-[38px]">
            {product.name}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-jt-slate">{product.shortSpec}</p>

          <div className="mt-6 flex flex-wrap items-end gap-x-3 gap-y-1 border-y border-jt-slate/20 py-5">
            <span className="font-display text-[32px] font-extrabold leading-none tracking-tight text-jt-burgundy tabular-nums sm:text-[38px]">{formatVnd(finalPrice)}</span>
            {product.originalPrice && product.originalPrice > finalPrice && (
              <>
                <span className="pb-0.5 text-sm text-jt-slate/70 line-through tabular-nums">{formatVnd(product.originalPrice)}</span>
                {discount !== null && <span className="mb-0.5 rounded-md bg-jt-burgundy/10 px-2 py-1 text-[11px] font-bold text-jt-burgundy">Tiết kiệm {formatVnd(product.originalPrice - finalPrice)}</span>}
              </>
            )}
          </div>

          <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-[#34735e]">
            <CheckCircle2 className="h-[18px] w-[18px]" aria-hidden="true" /> {product.stockStatus}
          </div>

          {product.variants && product.variants.length > 0 && (
            <fieldset className="mt-5">
              <legend className="text-sm font-bold text-black">Phiên bản <span className="font-normal text-jt-slate">· chọn cấu hình</span></legend>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const selected = variant.id === selectedVariantId
                  return (
                    <button key={variant.id} type="button" aria-pressed={selected} onClick={() => setSelectedVariantId(variant.id)}
                      className={`min-h-10 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${selected ? 'border-jt-burgundy bg-jt-burgundy/5 text-jt-burgundy ring-1 ring-jt-burgundy' : 'border-jt-slate/25 bg-white text-black hover:border-jt-slate/60'}`}>
                      {variant.label}
                    </button>
                  )
                })}
              </div>
            </fieldset>
          )}

          <div className="mt-6 flex gap-3">
            <div className="inline-flex h-12 shrink-0 items-center rounded-xl border border-jt-slate/25 bg-white">
              <button type="button" aria-label="Giảm số lượng" onClick={() => setQuantity((value) => Math.max(1, value - 1))} className="grid h-11 w-10 place-items-center text-jt-slate transition hover:text-jt-burgundy"><Minus className="h-4 w-4" /></button>
              <span className="min-w-8 text-center text-sm font-bold tabular-nums text-black">{quantity}</span>
              <button type="button" aria-label="Tăng số lượng" onClick={() => setQuantity((value) => value + 1)} className="grid h-11 w-10 place-items-center text-jt-slate transition hover:text-jt-burgundy"><Plus className="h-4 w-4" /></button>
            </div>
            <button
              type="button"
              disabled={isPending || isOutOfStock}
              onClick={handleAddToCart}
              className="group inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-jt-burgundy px-5 text-sm font-bold text-white shadow-[0_8px_18px_rgba(168,43,69,0.18)] transition hover:-translate-y-0.5 hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-burgundy"
            >
              <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
              {isPending ? 'Đang thêm vào giỏ...' : isOutOfStock ? 'Hết hàng' : 'Thêm vào giỏ hàng'}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-2 text-[11px] leading-5 text-jt-slate">Giá và tồn kho được đồng bộ trực tiếp theo tài khoản khách hàng khi thêm vào giỏ.</p>

          <div className="mt-5 border-y border-jt-slate/20">
            <div className="flex items-start gap-3 py-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-jt-navy" aria-hidden="true" />
              <div><p className="text-sm font-bold text-black">Bảo hành & hỗ trợ</p><p className="mt-1 text-xs leading-5 text-jt-slate">{product.warrantyPlaceholder}</p></div>
            </div>
            <div className="flex items-start gap-3 border-t border-jt-slate/15 py-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-jt-navy" aria-hidden="true" />
              <div><p className="text-sm font-bold text-black">Thông tin rõ ràng</p><p className="mt-1 text-xs leading-5 text-jt-slate">Thông số, giá và trạng thái hiển thị từ catalog hiện tại của JATech.</p></div>
            </div>
          </div>
        </div>
      </section>

      <nav aria-label="Nội dung sản phẩm" className="mt-12 flex gap-6 overflow-x-auto border-b border-jt-slate/20 text-sm font-bold">
        <a href="#mo-ta" className="whitespace-nowrap border-b-2 border-jt-burgundy pb-3 text-jt-burgundy">Tổng quan</a>
        <a href="#thong-so" className="whitespace-nowrap pb-3 text-jt-slate transition hover:text-jt-burgundy">Thông số kỹ thuật</a>
        {related.length > 0 && <a href="#lien-quan" className="whitespace-nowrap pb-3 text-jt-slate transition hover:text-jt-burgundy">Sản phẩm liên quan</a>}
      </nav>

      <section id="mo-ta" className="grid gap-10 py-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-jt-burgundy">Thông tin sản phẩm</p>
          <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-black">Tổng quan</h2>
        </div>
        <p className="max-w-3xl text-sm leading-7 text-jt-slate">{product.description}</p>
      </section>

      <section id="thong-so" className="scroll-mt-24 border-t border-jt-slate/20 py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-[11px] font-bold uppercase tracking-[0.2em] text-jt-burgundy">Chi tiết cấu hình</p><h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-black">Thông số kỹ thuật</h2></div>
          <span className="text-xs text-jt-slate">Dữ liệu catalog mẫu</span>
        </div>
        <dl className="mt-5 max-w-4xl divide-y divide-jt-slate/15 border-y border-jt-slate/20">
          {Object.entries(product.specs).map(([label, value]) => (
            <div key={label} className="grid gap-1 py-3.5 text-sm sm:grid-cols-[minmax(170px,0.7fr)_minmax(0,1.3fr)] sm:gap-6">
              <dt className="font-semibold text-jt-slate">{label}</dt><dd className="font-medium text-black">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {related.length > 0 && (
        <section id="lien-quan" className="scroll-mt-24 border-t border-jt-slate/20 pt-8">
          <div className="flex items-end justify-between gap-4">
            <div><p className="text-[11px] font-bold uppercase tracking-[0.2em] text-jt-burgundy">Khám phá thêm</p><h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-black">Sản phẩm liên quan</h2></div>
            <Link to={product.categoryGroup === 'pc-parts' ? '/linh-kien-pc' : '/laptop-phu-kien'} className="inline-flex items-center gap-1 text-xs font-bold text-jt-navy transition hover:text-jt-burgundy">Xem danh mục <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{related.map((item) => <ProductCard key={item.id} product={item} />)}</div>
        </section>
      )}
    </main>
  )
}
