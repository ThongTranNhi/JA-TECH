import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Star,
  CheckCircle2,
  ShoppingCart,
  ShieldAlert,
  ArrowLeft,
  Minus,
  Plus,
} from 'lucide-react'
import { calcDiscountPercent, formatVnd } from '../utils/format'
import { useCart } from '../hooks/useCart'
import { useCatalog } from '../hooks/useCatalog'
import { ProductCard } from '../components/ProductCard'

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { snapshot: { products, categories } } = useCatalog()
  const product = products.find((item) => item.slug === id) ?? products.find((item) => item.id === id)
  const { addItem } = useCart()

  const [selectedVariantId, setSelectedVariantId] = useState<string>('')
  const [quantity, setQuantity] = useState<number>(1)

  useEffect(() => {
    if (product?.variants && product.variants.length > 0) {
      setSelectedVariantId(product.variants[0].id)
    } else {
      setSelectedVariantId('')
    }
    setQuantity(1)
  }, [product])

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-2xl font-bold text-black">
          Không tìm thấy sản phẩm mẫu
        </h1>
        <p className="mt-2 text-sm text-jt-slate">
          Sản phẩm bạn tìm không tồn tại trong dữ liệu demo hiện tại.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-jt-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-jt-terracotta"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Về trang chủ
        </Link>
      </div>
    )
  }

  const activeVariant = product.variants?.find((v) => v.id === selectedVariantId)
  const finalPrice = product.price + (activeVariant?.priceDelta ?? 0)
  const discount = calcDiscountPercent(finalPrice, product.originalPrice)
  const category = categories.find((entry) => entry.id === product.category)

  const related = products.filter(
    (p) => p.id !== product.id && (p.category === product.category || p.categoryGroup === product.categoryGroup)
  ).slice(0, 4)

  function handleAddToCart() {
    if (!product) return
    addItem(
      {
        key: activeVariant ? `${product.id}::${activeVariant.id}` : product.id,
        productId: product.id,
        name: product.name,
        variantLabel: activeVariant?.label,
        price: finalPrice,
        image: product.image,
        href: `/san-pham/${product.slug}`,
      },
      quantity
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-xs text-jt-slate">
        <Link to="/" className="hover:text-black">
          Trang chủ
        </Link>
        <span className="mx-2">/</span>
        <Link
          to={category?.route ?? '/tim-kiem'}
          className="hover:text-black"
        >
          {product.categoryName}
        </Link>
        <span className="mx-2">/</span>
        <span className="font-medium text-black">{product.name}</span>
      </nav>

      {/* Main Product Section */}
      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-jt-slate/25 bg-white">
            <img
              src={product.imageLarge || product.image || undefined}
              alt={product.name}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-jt-slate/25 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="rounded-full bg-jt-slate/10 px-3 py-1 font-semibold text-black">
                {product.brand} • {product.categoryName}
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-black tabular-nums">
                <Star className="h-4 w-4 fill-jt-terracotta text-jt-terracotta" aria-hidden="true" />
                {product.rating.toFixed(1)} ({product.reviewCount} đánh giá mẫu)
              </span>
            </div>

            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-black sm:text-3xl">
              {product.name}
            </h1>
            <p className="mt-2 text-sm text-jt-slate">{product.shortSpec}</p>

            {/* Price */}
            <div className="mt-5 flex flex-wrap items-baseline gap-3 rounded-xl bg-jt-sand/15 p-4">
              <span className="text-3xl font-extrabold text-jt-burgundy tabular-nums">
                {formatVnd(finalPrice)}
              </span>
              {product.originalPrice && product.originalPrice > finalPrice && (
                <>
                  <span className="text-sm text-jt-slate/70 line-through tabular-nums">
                    {formatVnd(product.originalPrice)}
                  </span>
                  {discount !== null && (
                    <span className="rounded-full bg-jt-sand px-2.5 py-0.5 text-xs font-bold text-black">
                      Giảm {discount}% (mẫu)
                    </span>
                  )}
                </>
              )}
            </div>

            <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-jt-slate">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {product.stockStatus}
            </p>
            <p className="mt-2 text-xs text-jt-slate" role="note">
              Giá và tồn kho là dữ liệu minh họa. Website chưa nhận đơn hoặc thanh toán thật.
            </p>

            {/* Variants */}
            {product.variants && product.variants.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-black">
                  Chọn phiên bản (Mẫu)
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const active = variant.id === selectedVariantId
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariantId(variant.id)}
                        className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-jt-navy bg-jt-sand/25 text-black'
                            : 'border-jt-slate/35 bg-white text-black hover:bg-jt-sand/15'
                        }`}
                      >
                        {variant.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Quantity & Add to Cart */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-xl border border-jt-slate/35 bg-white">
                <button
                  type="button"
                  aria-label="Giảm số lượng"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-11 w-11 items-center justify-center text-black hover:bg-jt-sand/15"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-10 text-center text-sm font-bold text-black tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Tăng số lượng"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="flex h-11 w-11 items-center justify-center text-black hover:bg-jt-sand/15"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-jt-navy px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-jt-terracotta"
              >
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                Thêm vào giỏ hàng (Mẫu)
              </button>
            </div>

            {/* Warranty placeholder */}
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-jt-slate/25 bg-jt-sand/15 p-3.5 text-xs text-jt-slate">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-jt-slate" aria-hidden="true" />
              <p>{product.warrantyPlaceholder}</p>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-black">
              {product.description}
            </p>
          </div>
        </div>
      </div>

      {/* Specs & Sample Reviews */}
      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        <section className="lg:col-span-6 rounded-2xl border border-jt-slate/25 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-black">
            Thông số kỹ thuật (Minh họa)
          </h2>
          <dl className="mt-4 divide-y divide-jt-slate/10 text-sm">
            {Object.entries(product.specs).map(([key, value]) => (
              <div key={key} className="grid grid-cols-2 gap-4 py-2.5">
                <dt className="font-medium text-jt-slate">{key}</dt>
                <dd className="font-semibold text-black">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="lg:col-span-6 rounded-2xl border border-jt-slate/25 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-black">
            Đánh giá mẫu từ người dùng
          </h2>
          <p className="mt-1 text-xs text-jt-slate">
            Nội dung nhận xét bên dưới là dữ liệu mẫu phục vụ minh họa bố cục.
          </p>
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-jt-slate/10 bg-jt-sand/15 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-black">Minh Quân (Sinh viên IT — Mẫu)</span>
                <span className="font-semibold text-jt-terracotta">5.0 / 5</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-jt-slate">
                Thông số rõ ràng, dễ đối chiếu với nhu cầu học tập và lập trình hằng ngày.
              </p>
            </div>
            <div className="rounded-xl border border-jt-slate/10 bg-jt-sand/15 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-black">Lan Anh (Nhân viên văn phòng — Mẫu)</span>
                <span className="font-semibold text-jt-terracotta">4.8 / 5</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-jt-slate">
                Giao diện chọn phiên bản trực quan, dễ xem giá và kiểm tra nhanh trước khi đặt.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-xl font-bold text-black">
            Sản phẩm liên quan (Mẫu)
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
