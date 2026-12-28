import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, Package } from 'lucide-react'
import { ApiError, apiRequest, getSessionVersion } from '../lib/apiClient'
import { useAuth } from '../hooks/useAuth'
import { formatVndString } from '../utils/format'
import type { OrderDto } from './CheckoutPage'

export function OrderDetailPage() {
  const { orderCode = '' } = useParams<{ orderCode: string }>()
  const { status: authStatus, sessionVersion } = useAuth()

  const [order, setOrder] = useState<OrderDto | null>(null)
  const [loading, setLoading] = useState(false)
  const [errorStatus, setErrorStatus] = useState<number | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    if (authStatus !== 'authenticated' || !orderCode) return
    let active = true
    const versionAtStart = getSessionVersion()
    setLoading(true)
    setErrorMsg(null)
    setErrorStatus(null)

    void apiRequest<OrderDto>(`/orders/${encodeURIComponent(orderCode)}`, { auth: true })
      .then((data) => {
        if (!active || getSessionVersion() !== versionAtStart) return
        setOrder(data)
      })
      .catch((err) => {
        if (!active || getSessionVersion() !== versionAtStart) return
        if (err instanceof ApiError) {
          setErrorStatus(err.status)
          setErrorMsg(
            err.status === 404
              ? 'Không tìm thấy đơn hàng hoặc bạn không có quyền xem đơn hàng này.'
              : err.message,
          )
        } else {
          setErrorMsg('Không thể tải chi tiết đơn hàng.')
        }
      })
      .finally(() => {
        if (active && getSessionVersion() === versionAtStart) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [authStatus, orderCode, sessionVersion])

  if (authStatus === 'loading') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-jt-slate">
        Đang kiểm tra phiên đăng nhập...
      </div>
    )
  }

  if (authStatus === 'anonymous') {
    return (
      <Navigate
        to={`/dang-nhap?redirect=${encodeURIComponent(`/don-hang/${orderCode}`)}`}
        replace
      />
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link
        to="/don-hang"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-jt-navy hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Quay lại danh sách đơn hàng
      </Link>

      {loading ? (
        <div className="mt-6 rounded-2xl border border-jt-slate/25 bg-white p-12 text-center text-sm text-jt-slate">
          Đang tải chi tiết đơn hàng...
        </div>
      ) : errorMsg || !order ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-red-800">
            {errorMsg || 'Không tìm thấy đơn hàng.'}
            {errorStatus === 404 ? ' (404)' : ''}
          </p>
          <Link
            to="/don-hang"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-jt-navy px-4 py-2 text-xs font-semibold text-white"
          >
            Xem đơn hàng của tôi
          </Link>
        </div>
      ) : (
        <div className="mt-4 space-y-6">
          <div className="rounded-2xl border border-jt-slate/25 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-jt-slate/15 pb-4">
              <div>
                <p className="text-xs text-jt-slate">Mã đơn hàng</p>
                <h1 className="font-mono text-xl font-extrabold text-black">{order.orderCode}</h1>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-jt-sand-tint px-3 py-1 text-xs font-bold text-jt-navy">
                  {order.status}
                </span>
                <span className="rounded-full bg-jt-slate/10 px-3 py-1 text-xs font-semibold text-black">
                  {order.paymentMethod} · {order.paymentStatus}
                </span>
              </div>
            </div>

            <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-jt-slate">
                  Thông tin người nhận
                </p>
                <p className="mt-1 font-bold text-black">{order.shippingName}</p>
                <p className="text-jt-slate">{order.shippingPhone}</p>
                <p className="text-jt-slate">{order.shippingAddress}</p>
                {order.note && <p className="mt-1 text-xs text-jt-slate">Ghi chú: {order.note}</p>}
              </div>
              <div className="space-y-1.5 sm:text-right">
                <p className="text-xs text-jt-slate">
                  Tạm tính: <strong className="text-black tabular-nums">{formatVndString(order.subtotal)}</strong>
                </p>
                <p className="text-xs text-jt-slate">
                  Phí vận chuyển: <strong className="text-black tabular-nums">{formatVndString(order.shippingFee)}</strong>
                </p>
                <p className="text-lg font-extrabold text-jt-burgundy tabular-nums">
                  Tổng: {formatVndString(order.totalAmount)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-jt-slate/25 bg-white p-6">
            <h2 className="font-display text-lg font-bold text-black">
              Sản phẩm trong đơn
            </h2>
            <ul className="mt-4 divide-y divide-jt-slate/15">
              {(order.items ?? []).map((item) => (
                <li key={item.id} className="flex items-center gap-4 py-3.5">
                  <div className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-jt-slate/10">
                    {item.productImageSnapshot ? (
                      <img
                        src={item.productImageSnapshot}
                        alt={item.productNameSnapshot}
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <Package className="h-6 w-6 text-jt-slate/50" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-black">{item.productNameSnapshot}</p>
                    <p className="text-xs text-jt-slate">
                      SKU: {item.productSkuSnapshot} · Đơn giá: {formatVndString(item.unitPriceSnapshot)} · SL: {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 font-bold text-jt-burgundy tabular-nums">
                    {formatVndString(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
