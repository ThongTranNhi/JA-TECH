import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ArrowRight, Package, RefreshCw } from 'lucide-react'
import { ApiError, apiRequest, getSessionVersion } from '../lib/apiClient'
import { useAuth } from '../hooks/useAuth'
import { formatVndString } from '../utils/format'
import type { OrderDto } from './CheckoutPage'

interface OrdersListResponse {
  items?: OrderDto[]
  data?: OrderDto[]
  meta?: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export function OrdersPage() {
  const { status: authStatus, sessionVersion } = useAuth()
  const [page, setPage] = useState(1)
  const [orders, setOrders] = useState<OrderDto[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true
    const versionAtStart = getSessionVersion()
    setLoading(true)
    setErrorMsg(null)

    void apiRequest<OrderDto[] | OrdersListResponse>(`/orders?page=${page}&pageSize=20`, {
      auth: true,
    })
      .then((res) => {
        if (!active || getSessionVersion() !== versionAtStart) return
        if (Array.isArray(res)) {
          setOrders(res)
          setTotalPages(1)
        } else {
          const list = Array.isArray(res.items) ? res.items : Array.isArray(res.data) ? res.data : []
          setOrders(list)
          setTotalPages(Math.max(1, res.meta?.totalPages ?? 1))
        }
      })
      .catch((err) => {
        if (!active || getSessionVersion() !== versionAtStart) return
        setErrorMsg(err instanceof ApiError ? err.message : 'Không thể tải danh sách đơn hàng.')
      })
      .finally(() => {
        if (active && getSessionVersion() === versionAtStart) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [authStatus, page, sessionVersion, attempt])

  if (authStatus === 'loading') {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-jt-slate">
        Đang kiểm tra phiên đăng nhập...
      </div>
    )
  }

  if (authStatus === 'anonymous') {
    return <Navigate to={`/dang-nhap?redirect=${encodeURIComponent('/don-hang')}`} replace />
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-jt-slate/25 pb-5">
        <div>
          <nav aria-label="Breadcrumb" className="text-xs text-jt-slate">
            <Link to="/" className="hover:text-black">Trang chủ</Link>
            <span className="mx-2">/</span>
            <span className="font-medium text-black">Đơn hàng của tôi</span>
          </nav>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-black sm:text-3xl">
            Lịch sử đơn hàng
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setAttempt((a) => a + 1)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-jt-slate/30 px-3 py-1.5 text-xs font-semibold text-black hover:bg-jt-sand/15 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Làm mới
        </button>
      </div>

      {errorMsg && (
        <div role="alert" className="mt-6 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {errorMsg}
        </div>
      )}

      {loading && orders.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-jt-slate/25 bg-white p-12 text-center text-sm text-jt-slate">
          Đang tải danh sách đơn hàng...
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-jt-slate/25 bg-white p-12 text-center">
          <Package className="mx-auto h-10 w-10 text-jt-slate/60" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-bold text-black">
            Bạn chưa có đơn hàng nào
          </h2>
          <Link
            to="/linh-kien-pc"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-jt-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-jt-terracotta"
          >
            Khám phá sản phẩm
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/don-hang/${encodeURIComponent(order.orderCode)}`}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-jt-slate/25 bg-white p-5 transition-colors hover:border-jt-burgundy sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-black">{order.orderCode}</span>
                  <span className="rounded-full bg-jt-sand-tint px-2.5 py-0.5 text-xs font-bold text-jt-navy">
                    {order.status}
                  </span>
                  <span className="rounded-full bg-jt-slate/10 px-2.5 py-0.5 text-xs font-semibold text-black">
                    {order.paymentMethod} · {order.paymentStatus}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-jt-slate">
                  Người nhận: {order.shippingName} · {order.shippingPhone}
                </p>
                <p className="mt-0.5 text-xs text-jt-slate">
                  Ngày đặt: {new Date(order.createdAt).toLocaleString('vi-VN')}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                <span className="text-lg font-extrabold text-jt-burgundy tabular-nums">
                  {formatVndString(order.totalAmount)}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-jt-navy">
                  Xem chi tiết
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-jt-slate/30 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              >
                Trang trước
              </button>
              <span className="text-xs font-semibold text-jt-slate">
                Trang {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-jt-slate/30 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              >
                Trang sau
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
