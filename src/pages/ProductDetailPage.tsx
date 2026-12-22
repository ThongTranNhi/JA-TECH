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
import { getProductById, getCategoryName, PRODUCTS } from '../data/products'
import { calcDiscountPercent, formatVnd } from '../utils/format'
import { useCart } from '../hooks/useCart'
import { ProductCard } from '../components/ProductCard'

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const product = id ? getProductById(id) : undefined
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
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Không tìm thấy sản phẩm mẫu
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Sản phẩm bạn tìm không tồn tại trong dữ liệu demo hiện tại.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#a52e45] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#8c2438]"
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

  const related = PRODUCTS.filter(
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
        href: `/san-pham/${product.id}`,
      },
      quantity
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
        <Link to="/" className="hover:text-[#a52e45]">
          Trang chủ
        </Link>
        <span className="mx-2">/</span>
        <Link
          to={product.categoryGroup === 'pc-parts' ? '/linh-kien-pc' : '/laptop-phu-kien'}
          className="hover:text-[#a52e45]"
        >
          {getCategoryName(product.category)}
        </Link>
        <span className="mx-2">/</span>
        <span className="font-medium text-slate-800">{product.name}</span>
      </nav>

      {/* Main Product Section */}
      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <img
              src={product.image}
              alt={product.name}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700">
                {product.brand} • {getCategoryName(product.category)}
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-slate-700 tabular-nums">
                <Star className="h-4 w-4 fill-[#bf5c45] text-[#bf5c45]" aria-hidden="true" />
                {product.rating.toFixed(1)} ({product.reviewCount} đánh giá mẫu)
              </span>
            </div>

            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {product.name}
            </h1>
            <p className="mt-2 text-sm text-slate-600">{product.shortSpec}</p>

            {/* Price */}
            <div className="mt-5 flex flex-wrap items-baseline gap-3 rounded-xl bg-slate-50 p-4">
              <span className="text-3xl font-extrabold text-[#2b5278] tabular-nums">
                {formatVnd(finalPrice)}
              </span>
              {product.originalPrice && product.originalPrice > finalPrice && (
                <>
                  <span className="text-sm text-slate-400 line-through tabular-nums">
                    {formatVnd(product.originalPrice)}
                  </span>
                  {discount !== null && (
                    <span className="rounded-full bg-[#ead8b1] px-2.5 py-0.5 text-xs font-bold text-[#2b5278]">
                      Giảm {discount}% (mẫu)
                    </span>
                  )}
                </>
              )}
            </div>

            <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#61787b]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {product.stockStatus}
            </p>

            {/* Variants */}
            {product.variants && product.variants.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-700">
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
                            ? 'border-[#a52e45] bg-[#ead8b1]/25 text-[#a52e45]'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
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
              <div className="inline-flex items-center rounded-xl border border-slate-300 bg-white">
                <button
                  type="button"
                  aria-label="Giảm số lượng"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-11 w-11 items-center justify-center text-slate-700 hover:bg-slate-50"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-10 text-center text-sm font-bold text-slate-900 tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Tăng số lượng"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="flex h-11 w-11 items-center justify-center text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#a52e45] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#8c2438]"
              >
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                Thêm vào giỏ hàng (Mẫu)
              </button>
            </div>

            {/* Warranty placeholder */}
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <p>{product.warrantyPlaceholder}</p>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-700">
              {product.description}
            </p>
          </div>
        </div>
      </div>

      {/* Specs & Sample Reviews */}
      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Thông số kỹ thuật (Minh họa)
          </h2>
          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            {Object.entries(product.specs).map(([key, value]) => (
              <div key={key} className="grid grid-cols-2 gap-4 py-2.5">
                <dt className="font-medium text-slate-600">{key}</dt>
                <dd className="font-semibold text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Đánh giá mẫu từ người dùng
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Nội dung nhận xét bên dưới là dữ liệu mẫu phục vụ minh họa bố cục.
          </p>
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900">Minh Quân (Sinh viên IT — Mẫu)</span>
                <span className="font-semibold text-[#bf5c45]">5.0 / 5</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Thông số rõ ràng, dễ đối chiếu với nhu cầu học tập và lập trình hằng ngày.
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900">Lan Anh (Nhân viên văn phòng — Mẫu)</span>
                <span className="font-semibold text-[#bf5c45]">4.8 / 5</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Giao diện chọn phiên bản trực quan, dễ xem giá và kiểm tra nhanh trước khi đặt.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-xl font-bold text-slate-900">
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
