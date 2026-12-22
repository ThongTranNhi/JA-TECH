import { CheckCircle2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCart } from '../hooks/useCart'

export function ToastContainer() {
  const { toasts, dismissToast } = useCart()
  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="flex items-start gap-2.5 rounded-xl border border-[#61787b]/30 bg-[#2b5278] px-4 py-3 text-sm text-white shadow-lg"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#ead8b1]" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-medium">{toast.text}</p>
            <Link
              to="/gio-hang"
              className="mt-1 inline-block text-xs font-semibold text-[#ead8b1] underline underline-offset-2 hover:text-white"
            >
              Xem giỏ hàng
            </Link>
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Đóng thông báo"
            className="rounded p-0.5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
