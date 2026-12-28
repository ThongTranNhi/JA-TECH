import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Minus, Plus, ShoppingCart, Trash2, X } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { formatVnd } from '../utils/format'

export function ToastContainer() {
  const { items, totalCount, subtotal, cartPreviewOpen, closeCartPreview, updateQuantity, removeItem } = useCart()

  useEffect(() => {
    if (!cartPreviewOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeCartPreview()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [cartPreviewOpen, closeCartPreview])

  if (!cartPreviewOpen) return null

  return (
    <div className="fixed inset-0 z-[100]">
      <button type="button" aria-label="Đóng xem nhanh giỏ hàng" onClick={closeCartPreview} className="absolute inset-0 cursor-default bg-black/45" />
      <aside role="dialog" aria-modal="true" aria-labelledby="cart-preview-heading" className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-jt-slate/15 px-5 py-4">
          <div className="flex items-center gap-2.5 text-jt-navy">
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
            <h2 id="cart-preview-heading" className="font-display text-lg font-extrabold">Giỏ hàng của bạn</h2>
            <span className="rounded-full bg-jt-burgundy px-2 py-0.5 text-xs font-bold text-jt-sand">{totalCount}</span>
          </div>
          <button type="button" onClick={closeCartPreview} aria-label="Đóng giỏ hàng" className="flex h-10 w-10 items-center justify-center rounded-full text-jt-slate hover:bg-jt-slate/10 hover:text-jt-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-burgundy">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <ShoppingCart className="h-10 w-10 text-jt-slate/50" aria-hidden="true" />
            <p className="mt-3 font-semibold text-jt-navy">Giỏ hàng đang trống</p>
          </div>
        ) : (
          <>
            <ul className="flex-1 space-y-3 overflow-y-auto p-4">
              {items.map((item) => (
                <li key={item.key} className="flex gap-3 rounded-xl border border-jt-slate/15 p-3">
                  <Link to={item.href} onClick={closeCartPreview} className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-jt-slate/5 p-1.5">
                    <img src={item.image} alt={item.name} className="h-full w-full object-contain" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link to={item.href} onClick={closeCartPreview} className="line-clamp-2 text-sm font-bold leading-5 text-jt-navy hover:text-jt-burgundy">{item.name}</Link>
                      <button type="button" onClick={() => removeItem(item.key)} aria-label={`Xóa ${item.name}`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-jt-slate hover:bg-jt-burgundy/5 hover:text-jt-burgundy">
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    {item.variantLabel && <p className="mt-0.5 text-xs text-jt-slate">{item.variantLabel}</p>}
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold tabular-nums text-jt-burgundy">{formatVnd(item.price * item.quantity)}</span>
                      <div className="inline-flex h-8 items-center rounded-lg border border-jt-slate/20">
                        <button type="button" aria-label={`Giảm số lượng ${item.name}`} onClick={() => updateQuantity(item.key, item.quantity - 1)} className="flex h-8 w-8 items-center justify-center rounded-l-lg text-jt-navy hover:bg-jt-sand-tint"><Minus className="h-3.5 w-3.5" aria-hidden="true" /></button>
                        <span className="min-w-6 text-center text-xs font-bold tabular-nums text-jt-navy">{item.quantity}</span>
                        <button type="button" aria-label={`Tăng số lượng ${item.name}`} onClick={() => updateQuantity(item.key, item.quantity + 1)} className="flex h-8 w-8 items-center justify-center rounded-r-lg text-jt-navy hover:bg-jt-sand-tint"><Plus className="h-3.5 w-3.5" aria-hidden="true" /></button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <footer className="border-t border-jt-slate/15 bg-white p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-3 text-sm">
                <span className="text-jt-slate">Tạm tính ({totalCount} sản phẩm)</span>
                <strong className="font-display text-lg tabular-nums text-jt-burgundy">{formatVnd(subtotal)}</strong>
              </div>
              <Link to="/gio-hang" onClick={closeCartPreview} className="flex min-h-12 w-full items-center justify-center rounded-xl bg-jt-burgundy px-4 text-sm font-bold text-jt-sand transition-colors hover:bg-jt-burgundy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-burgundy focus-visible:ring-offset-2">
                Xem giỏ hàng · {formatVnd(subtotal)}
              </Link>
            </footer>
          </>
        )}
      </aside>
    </div>
  )
}
