import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { formatVndString } from '../utils/format'

export function CartPage() {
  const { status: authStatus } = useAuth()
  const {
    items,
    subtotalStr,
    loading,
    cartError,
    pendingProductIds,
    canCheckout,
    refreshCart,
    updateQuantity,
    removeItem,
  } = useCart()

  const hasIssueItems = items.some((item) => item.status !== 'AVAILABLE')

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
            Giỏ hàng của bạn
          </h1>
          {authStatus === 'authenticated' && (
            <button
              type="button"
              onClick={() => void refreshCart()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-jt-slate/30 px-3 py-1.5 text-xs font-semibold text-black hover:bg-jt-sand/15 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              Làm mới giỏ
            </button>
          )}
        </div>
      </div>

      {authStatus === 'loading' ? (
        <div className="mt-10 rounded-2xl border border-jt-slate/25 bg-white px-6 py-16 text-center text-sm text-jt-slate">
          Đang kiểm tra phiên đăng nhập và tải giỏ hàng...
        </div>
      ) : authStatus === 'anonymous' ? (
        <div className="mt-10 rounded-2xl border border-jt-slate/25 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-jt-navy/10 text-jt-navy">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-black">
            Đăng nhập để xem giỏ hàng
          </h2>
          <p className="mt-1.5 text-sm text-jt-slate">
            Giỏ hàng được đồng bộ trực tiếp theo tài khoản khách hàng của bạn.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to={`/dang-nhap?redirect=${encodeURIComponent('/gio-hang')}`}
              className="inline-flex items-center gap-2 rounded-xl bg-jt-burgundy px-5 py-2.5 text-sm font-semibold text-white hover:bg-jt-navy"
            >
              Đăng nhập / Đăng ký
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/linh-kien-pc"
              className="inline-flex items-center gap-2 rounded-xl border border-jt-slate/35 bg-white px-5 py-2.5 text-sm font-semibold text-black hover:bg-jt-sand/15"
            >
              Xem sản phẩm
            </Link>
          </div>
        </div>
      ) : (
        <>
          {cartError && (
            <div
              role="alert"
              className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              <span>{cartError}</span>
              <button
                type="button"
                onClick={() => void refreshCart()}
                className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
              >
                Thử lại
              </button>
            </div>
          )}

          {loading && items.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-jt-slate/25 bg-white px-6 py-16 text-center text-sm text-jt-slate">
              Đang tải giỏ hàng từ máy chủ...
            </div>
          ) : items.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-jt-slate/25 bg-white px-6 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-jt-slate/10 text-jt-slate">
                <ShoppingBag className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-black">
                Giỏ hàng đang trống
              </h2>
              <p className="mt-1.5 text-sm text-jt-slate">
                Hãy khám phá linh kiện PC, laptop hoặc màn hình để thêm vào giỏ hàng của bạn.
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
                  to="/don-hang"
                  className="inline-flex items-center gap-2 rounded-xl border border-jt-slate/35 bg-white px-5 py-2.5 text-sm font-semibold text-black hover:bg-jt-sand/15"
                >
                  Xem đơn hàng đã đặt
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-6 grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-8">
                {items.map((item) => {
                  const isPending = pendingProductIds.has(item.productId)
                  const isUnavailable = item.status === 'UNAVAILABLE'
                  const isInsufficient = item.status === 'INSUFFICIENT_STOCK'

                  return (
                    <div
                      key={item.key}
                      className={`flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center ${
                        isUnavailable
                          ? 'border-red-300 bg-red-50/40'
                          : isInsufficient
                            ? 'border-amber-300 bg-amber-50/40'
                            : 'border-jt-slate/25 bg-white'
                      }`}
                    >
                      <Link
                        to={item.href}
                        className="flex h-24 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-jt-slate/10"
                      >
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-full w-full object-contain p-1.5"
                          />
                        ) : (
                          <ShoppingBag className="h-7 w-7 text-jt-slate/50" aria-hidden="true" />
                        )}
                      </Link>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={item.href}
                            className="font-display text-base font-bold text-black hover:underline"
                          >
                            {item.name}
                          </Link>
                          {isUnavailable && (
                            <span className="rounded bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-800">
                              Không khả dụng
                            </span>
                          )}
                          {isInsufficient && (
                            <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                              Tồn kho còn {item.availableQuantity}
                            </span>
                          )}
                        </div>

                        {item.sku && (
                          <p className="mt-0.5 text-xs text-jt-slate">SKU: {item.sku}</p>
                        )}

                        <p className="mt-2 text-sm font-bold text-jt-burgundy tabular-nums">
                          {item.unitPriceStr !== null
                            ? formatVndString(item.unitPriceStr)
                            : 'Sản phẩm hiện không khả dụng'}
                        </p>

                        {isInsufficient && (
                          <p className="mt-1 text-xs font-medium text-amber-800">
                            Vui lòng giảm số lượng xuống tối đa {item.availableQuantity} để đặt hàng.
                          </p>
                        )}
                        {isUnavailable && (
                          <p className="mt-1 text-xs font-medium text-red-700">
                            Sản phẩm này hiện ngừng kinh doanh hoặc không còn khả dụng. Hãy xóa khỏi giỏ để tiếp tục.
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                        <div className="inline-flex items-center rounded-lg border border-jt-slate/35 bg-white">
                          <button
                            type="button"
                            disabled={isPending}
                            aria-label={`Giảm số lượng ${item.name}`}
                            onClick={() => void updateQuantity(item.productId, item.quantity - 1)}
                            className="flex h-9 w-9 items-center justify-center text-black hover:bg-jt-sand/15 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-8 text-center text-sm font-bold text-black tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={isPending || isUnavailable}
                            aria-label={`Tăng số lượng ${item.name}`}
                            onClick={() => void updateQuantity(item.productId, item.quantity + 1)}
                            className="flex h-9 w-9 items-center justify-center text-black hover:bg-jt-sand/15 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-sm font-extrabold text-jt-burgundy tabular-nums">
                            {item.lineTotalStr !== null ? formatVndString(item.lineTotalStr) : '—'}
                          </span>
                          <button
                            type="button"
                            disabled={isPending}
                            aria-label={`Xóa ${item.name}`}
                            onClick={() => void removeItem(item.productId)}
                            className="rounded-lg p-2 text-jt-slate/70 hover:bg-jt-navy/10 hover:text-black disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              <aside className="lg:col-span-4">
                <div className="sticky top-28 rounded-2xl border border-jt-slate/25 bg-white p-6">
                  <h2 className="font-display text-lg font-bold text-black">
                    Tạm tính đơn hàng
                  </h2>
                  <dl className="mt-4 space-y-2.5 border-b border-jt-slate/25 pb-4 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-jt-slate">Tạm tính</dt>
                      <dd className="font-semibold text-black tabular-nums">
                        {formatVndString(subtotalStr)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-jt-slate">Phương thức</dt>
                      <dd className="font-medium text-black">Thanh toán khi nhận hàng (COD)</dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex items-baseline justify-between">
                    <span className="font-display text-base font-bold text-black">
                      Tổng cộng
                    </span>
                    <span className="text-2xl font-extrabold text-jt-burgundy tabular-nums">
                      {formatVndString(subtotalStr)}
                    </span>
                  </div>

                  {hasIssueItems && (
                    <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <p>
                        Giỏ hàng có sản phẩm không đủ tồn kho hoặc không khả dụng. Vui lòng điều chỉnh hoặc xóa bớt trước khi đặt COD.
                      </p>
                    </div>
                  )}

                  {canCheckout ? (
                    <Link
                      to="/dat-hang"
                      className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-jt-burgundy px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-jt-navy"
                    >
                      Tiến hành đặt hàng COD
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="mt-5 min-h-[44px] w-full cursor-not-allowed rounded-xl bg-jt-slate/25 px-4 py-2.5 text-sm font-semibold text-jt-slate"
                    >
                      Chưa thể đặt hàng
                    </button>
                  )}
                </div>
              </aside>
            </div>
          )}
        </>
      )}
    </div>
  )
}
