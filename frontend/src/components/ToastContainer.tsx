import { AlertCircle, CheckCircle2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCart } from '../hooks/useCart'

export function ToastContainer() {
  const { toasts, dismissToast } = useCart()
  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 right-5 z-50 flex max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => {
        const isError = toast.variant === 'error'
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm text-white shadow-lg ${
              isError
                ? 'border-red-400/40 bg-jt-navy'
                : 'border-jt-slate/30 bg-jt-burgundy'
            }`}
          >
            {isError ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-jt-sand" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-jt-sand" aria-hidden="true" />
            )}
            <div className="flex-1">
              <p className="font-medium">{toast.text}</p>
              {!isError && (
                <Link
                  to="/gio-hang"
                  className="mt-1 inline-block text-xs font-semibold text-jt-sand underline underline-offset-2 hover:text-white"
                >
                  Xem giỏ hàng
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Đóng thông báo"
              className="rounded p-0.5 text-white/70 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
