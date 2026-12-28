import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2, Truck } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { formatVnd } from '../utils/format'

export function CartPage() {
  const { items, totalCount, subtotal, updateQuantity, removeItem, clearCart } = useCart()

  return (
    <div className="min-h-[65vh] bg-jt-sand-tint/35">
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs text-jt-slate">
          <Link to="/" className="transition-colors hover:text-jt-burgundy">Trang chủ</Link>
          <span className="mx-2 text-jt-slate/50">/</span>
          <span aria-current="page" className="font-semibold text-jt-navy">Giỏ hàng</span>
        </nav>

        <header className="mt-5 flex flex-wrap items-end justify-between gap-4 border-b border-jt-slate/20 pb-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-jt-burgundy">JATech · Đơn hàng của bạn</p>
            <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-jt-navy sm:text-4xl">Giỏ hàng</h1>
            <p className="mt-1.5 text-sm text-jt-slate" aria-live="polite">
              {totalCount === 0 ? 'Chưa có sản phẩm nào được chọn.' : `${totalCount} sản phẩm đang có trong giỏ hàng.`}
            </p>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-jt-slate transition-colors hover:bg-jt-burgundy/5 hover:text-jt-burgundy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-burgundy"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Xóa toàn bộ
            </button>
          )}
        </header>

        {items.length === 0 ? (
          <section className="mx-auto mt-10 max-w-2xl border-y border-jt-slate/20 py-12 text-center sm:py-16" aria-labelledby="empty-cart-heading">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-jt-burgundy/5 text-jt-navy">
              <ShoppingBag className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 id="empty-cart-heading" className="mt-4 font-display text-2xl font-extrabold text-jt-navy">Giỏ hàng đang trống</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-jt-slate">
              Chọn sản phẩm bạn cần, hoặc dựng cấu hình riêng trong công cụ Build PC. Sản phẩm đã thêm sẽ xuất hiện tại đây.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to="/linh-kien-pc" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-jt-burgundy px-5 text-sm font-bold text-jt-sand transition-colors hover:bg-jt-burgundy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-burgundy focus-visible:ring-offset-2">
                Khám phá sản phẩm <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/build-pc" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-jt-navy/25 px-5 text-sm font-bold text-jt-navy transition-colors hover:bg-jt-burgundy/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-burgundy">
                Tự Build PC
              </Link>
            </div>
          </section>
        ) : (
          <div className="mt-6 grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_340px] md:gap-8 xl:gap-10">
            <section aria-labelledby="cart-items-heading" className="min-w-0">
              <div className="flex items-center justify-between border-b border-jt-slate/20 pb-3">
                <h2 id="cart-items-heading" className="font-display text-lg font-extrabold text-jt-navy">Sản phẩm đã chọn</h2>
                <span className="text-xs font-semibold text-jt-slate">Giá hiển thị theo từng sản phẩm</span>
              </div>

              <ul className="divide-y divide-jt-slate/20">
                {items.map((item) => (
                  <li key={item.key} className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-x-4 gap-y-3 py-5 md:grid-cols-[104px_minmax(0,1fr)_auto] md:gap-x-4 xl:grid-cols-[112px_minmax(0,1fr)_auto] xl:gap-x-5">
                    <Link to={item.href} aria-label={`Xem ${item.name}`} className="flex h-24 w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-jt-slate/5 p-2 md:h-24 md:w-[104px] xl:w-28">
                      <img src={item.image} alt={item.name} className="h-full w-full object-contain" />
                    </Link>

                    <div className="min-w-0">
                      <Link to={item.href} className="font-display text-base font-bold leading-6 text-jt-navy transition-colors hover:text-jt-burgundy">
                        {item.name}
                      </Link>
                      {item.variantLabel && <p className="mt-1 text-xs text-jt-slate">{item.variantLabel}</p>}
                      {item.buildSummary && item.buildSummary.length > 0 && (
                        <p className="mt-2 line-clamp-2 text-xs leading-5 text-jt-slate">{item.buildSummary.join(' · ')}</p>
                      )}
                      <p className="mt-2 text-sm font-bold tabular-nums text-jt-burgundy">{formatVnd(item.price)} <span className="font-normal text-jt-slate">/ sản phẩm</span></p>
                    </div>

                    <div className="col-span-2 flex items-center justify-between gap-3 md:col-span-1 md:flex-col md:items-end md:justify-center">
                      <div className="inline-flex h-10 items-center rounded-lg border border-jt-slate/25 bg-white" aria-label={`Số lượng ${item.name}`}>
                        <button type="button" aria-label={`Giảm số lượng ${item.name}`} onClick={() => updateQuantity(item.key, item.quantity - 1)} className="flex h-10 w-10 items-center justify-center rounded-l-lg text-jt-navy transition-colors hover:bg-jt-sand-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-jt-burgundy">
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="min-w-8 text-center text-sm font-bold tabular-nums text-jt-navy" aria-live="polite">{item.quantity}</span>
                        <button type="button" aria-label={`Tăng số lượng ${item.name}`} onClick={() => updateQuantity(item.key, item.quantity + 1)} className="flex h-10 w-10 items-center justify-center rounded-r-lg text-jt-navy transition-colors hover:bg-jt-sand-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-jt-burgundy">
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-display text-base font-extrabold tabular-nums text-jt-navy">{formatVnd(item.price * item.quantity)}</span>
                        <button type="button" aria-label={`Xóa ${item.name} khỏi giỏ hàng`} onClick={() => removeItem(item.key)} className="flex h-10 w-10 items-center justify-center rounded-lg text-jt-slate transition-colors hover:bg-jt-burgundy/5 hover:text-jt-burgundy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-burgundy">
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <Link to="/linh-kien-pc" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-jt-navy transition-colors hover:text-jt-burgundy">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Tiếp tục mua sắm
              </Link>
            </section>

            <aside aria-labelledby="order-summary-heading" className="lg:sticky lg:top-32">
              <div className="rounded-2xl border border-jt-slate/15 bg-white p-5 shadow-[0_10px_35px_rgba(20,35,50,0.06)] sm:p-6">
                <h2 id="order-summary-heading" className="font-display text-xl font-extrabold text-jt-navy">Tóm tắt đơn hàng</h2>
                <dl className="mt-5 space-y-3 border-b border-jt-slate/15 pb-4 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-jt-slate">Số lượng sản phẩm</dt>
                    <dd className="font-semibold tabular-nums text-jt-navy">{totalCount}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-jt-slate">Tạm tính</dt>
                    <dd className="font-semibold tabular-nums text-jt-navy">{formatVnd(subtotal)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-jt-slate">Giao hàng</dt>
                    <dd className="max-w-[55%] text-right text-xs leading-5 text-jt-slate">Xác nhận ở bước đặt hàng</dd>
                  </div>
                </dl>

                <div className="mt-4 flex items-end justify-between gap-3">
                  <span className="font-display text-base font-bold text-jt-navy">Tổng tạm tính</span>
                  <span className="text-xl font-extrabold tabular-nums text-jt-burgundy sm:text-2xl">{formatVnd(subtotal)}</span>
                </div>
                <p className="mt-2 text-xs leading-5 text-jt-slate">Phí giao hàng và ưu đãi (nếu có) sẽ được xác nhận trước khi đặt hàng.</p>

                <button type="button" disabled className="mt-5 inline-flex min-h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-jt-burgundy/45 px-4 text-sm font-bold text-jt-sand" aria-describedby="checkout-status">
                  Tiến hành đặt hàng <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <p id="checkout-status" className="mt-2 text-center text-[11px] leading-5 text-jt-slate">Chức năng đặt hàng sẽ hoạt động sau khi kết nối hệ thống backend.</p>

                <div className="mt-5 space-y-3 border-t border-jt-slate/15 pt-4 text-xs leading-5 text-jt-slate">
                  <p className="flex items-start gap-2"><Truck className="mt-0.5 h-4 w-4 shrink-0 text-jt-blue" aria-hidden="true" /> Chi phí và hình thức giao nhận cần được xác nhận theo đơn hàng.</p>
                  <p className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-jt-blue" aria-hidden="true" /> Xem <Link to="/bao-hanh" className="font-semibold text-jt-navy underline underline-offset-2 hover:text-jt-burgundy">chính sách bảo hành</Link> trước khi mua.</p>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  )
}
