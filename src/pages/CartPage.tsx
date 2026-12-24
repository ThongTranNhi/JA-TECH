import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Info } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { formatVnd } from '../utils/format'

export function CartPage() {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart()

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="border-b border-jt-slate/25 pb-6">
        <nav aria-label="Breadcrumb" className="text-xs text-jt-slate">
          <Link to="/" className="hover:text-black">
            Trang chủ
          </Link>
          <span className="mx-2">/</span>
          <span className="font-medium text-black">Giỏ hàng</span>
        </nav>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-black sm:text-3xl">
            Giỏ hàng của bạn (Demo)
          </h1>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-semibold text-jt-slate hover:text-black"
            >
              Xóa toàn bộ giỏ hàng
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-jt-slate/25 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-jt-slate/10 text-jt-slate">
            <ShoppingBag className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-black">
            Giỏ hàng đang trống
          </h2>
          <p className="mt-1.5 text-sm text-jt-slate">
            Hãy khám phá linh kiện PC, laptop hoặc thử dựng một cấu hình bằng công cụ Build PC.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/linh-kien-pc"
              className="inline-flex items-center gap-2 rounded-xl bg-jt-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-jt-terracotta"
            >
              Khám phá linh kiện PC
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/build-pc"
              className="inline-flex items-center gap-2 rounded-xl border border-jt-slate/35 bg-white px-5 py-2.5 text-sm font-semibold text-black hover:bg-jt-sand/15"
            >
              Mở công cụ Build PC
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Items List */}
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => (
              <div
                key={item.key}
                className="flex flex-col gap-4 rounded-2xl border border-jt-slate/25 bg-white p-4 sm:flex-row sm:items-center"
              >
                <Link
                  to={item.href}
                  className="h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-jt-slate/10"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <Link
                    to={item.href}
                    className="font-display text-base font-bold text-black hover:text-black"
                  >
                    {item.name}
                  </Link>
                  {item.variantLabel && (
                    <p className="mt-0.5 text-xs text-jt-slate">{item.variantLabel}</p>
                  )}
                  {item.buildSummary && item.buildSummary.length > 0 && (
                    <ul className="mt-2 space-y-0.5 rounded-lg bg-jt-sand/15 p-2.5 text-[11px] text-jt-slate">
                      {item.buildSummary.map((line, idx) => (
                        <li key={idx}>• {line}</li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-2 text-sm font-bold text-jt-burgundy tabular-nums">
                    {formatVnd(item.price)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="inline-flex items-center rounded-lg border border-jt-slate/35 bg-white">
                    <button
                      type="button"
                      aria-label={`Giảm số lượng ${item.name}`}
                      onClick={() => updateQuantity(item.key, item.quantity - 1)}
                      className="flex h-9 w-9 items-center justify-center text-black hover:bg-jt-sand/15"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-8 text-center text-sm font-bold text-black tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Tăng số lượng ${item.name}`}
                      onClick={() => updateQuantity(item.key, item.quantity + 1)}
                      className="flex h-9 w-9 items-center justify-center text-black hover:bg-jt-sand/15"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-extrabold text-jt-burgundy tabular-nums">
                      {formatVnd(item.price * item.quantity)}
                    </span>
                    <button
                      type="button"
                      aria-label={`Xóa ${item.name}`}
                      onClick={() => removeItem(item.key)}
                      className="rounded-lg p-2 text-jt-slate/70 hover:bg-jt-navy/10 hover:text-black"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary */}
          <aside className="lg:col-span-4">
            <div className="sticky top-28 rounded-2xl border border-jt-slate/25 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-black">
                Tạm tính đơn hàng (Mẫu)
              </h2>
              <dl className="mt-4 space-y-2.5 border-b border-jt-slate/25 pb-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-jt-slate">Tạm tính (giá mẫu)</dt>
                  <dd className="font-semibold text-black tabular-nums">
                    {formatVnd(subtotal)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-jt-slate">Phí vận chuyển</dt>
                  <dd className="text-jt-slate">Tính khi vận hành thực tế</dd>
                </div>
              </dl>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="font-display text-base font-bold text-black">
                  Tổng cộng (Mẫu)
                </span>
                <span className="text-2xl font-extrabold text-jt-burgundy tabular-nums">
                  {formatVnd(subtotal)}
                </span>
              </div>

              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-jt-slate/40 bg-jt-sand/25 p-3.5 text-xs leading-relaxed text-black">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-black" aria-hidden="true" />
                <p>
                  <strong>Chưa tích hợp thanh toán thật:</strong> Đây là phiên bản demo giao diện.
                  Bạn có thể thử thêm/sửa/xóa sản phẩm để kiểm tra luồng giỏ hàng.
                </p>
              </div>

              <button
                type="button"
                disabled
                className="mt-4 min-h-[44px] w-full cursor-not-allowed rounded-xl bg-jt-slate/25 px-4 py-2.5 text-sm font-semibold text-jt-slate"
              >
                Thanh toán (Chưa kích hoạt trong Demo)
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
