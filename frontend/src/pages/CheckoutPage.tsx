import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react'
import { ApiError, apiRequest } from '../lib/apiClient'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { formatVndString } from '../utils/format'

export interface OrderItemDto {
  id: string
  productId: string
  productNameSnapshot: string
  productSkuSnapshot: string
  productImageSnapshot: string | null
  unitPriceSnapshot: string
  quantity: number
  lineTotal: string
}

export interface OrderStatusHistoryDto {
  id: string
  fromStatus: string | null
  toStatus: string
  changedBy: string | null
  note: string | null
  createdAt: string
}

export interface OrderDto {
  id: string
  orderCode: string
  userId: string
  status: string
  paymentMethod: string
  paymentStatus: string
  subtotal: string
  shippingFee: string
  totalAmount: string
  shippingName: string
  shippingPhone: string
  shippingAddress: string
  note: string | null
  cancelledReason: string | null
  createdAt: string
  updatedAt: string
  items?: OrderItemDto[]
  statusHistory?: OrderStatusHistoryDto[]
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `jt-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function CheckoutPage() {
  const { status: authStatus, user } = useAuth()
  const { items, subtotalStr, canCheckout, refreshCart } = useCart()
  const navigate = useNavigate()

  const [shippingName, setShippingName] = useState('')
  const [shippingPhone, setShippingPhone] = useState('')
  const [shippingAddress, setShippingAddress] = useState('')
  const [note, setNote] = useState('')
  const [prefilled, setPrefilled] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [createdOrder, setCreatedOrder] = useState<OrderDto | null>(null)

  // Keep the same Idempotency-Key across retries/timeouts for one checkout attempt.
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey())

  useEffect(() => {
    if (user && !prefilled) {
      setShippingName((prev) => prev || user.fullName || '')
      setShippingPhone((prev) => prev || user.phone || '')
      setPrefilled(true)
    }
  }, [user, prefilled])

  if (authStatus === 'loading') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-jt-slate">
        Đang kiểm tra phiên đăng nhập...
      </div>
    )
  }

  if (authStatus === 'anonymous') {
    return <Navigate to={`/dang-nhap?redirect=${encodeURIComponent('/dat-hang')}`} replace />
  }

  if (createdOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-jt-slate/25 bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-black">
            Đặt hàng COD thành công
          </h1>
          <p className="mt-2 text-sm text-jt-slate">
            Mã đơn hàng của bạn: <strong className="font-mono text-black">{createdOrder.orderCode}</strong>
          </p>

          <dl className="mt-6 space-y-2 rounded-xl border border-jt-slate/20 bg-jt-sand-tint/35 p-4 text-left text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-jt-slate">Trạng thái đơn</dt>
              <dd className="font-bold text-black">{createdOrder.status}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-jt-slate">Thanh toán</dt>
              <dd className="font-semibold text-black">
                {createdOrder.paymentMethod} ({createdOrder.paymentStatus})
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-jt-slate">Phí vận chuyển</dt>
              <dd className="font-semibold text-black tabular-nums">
                {formatVndString(createdOrder.shippingFee)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-jt-slate/20 pt-2">
              <dt className="font-bold text-black">Tổng thanh toán</dt>
              <dd className="font-extrabold text-jt-burgundy tabular-nums">
                {formatVndString(createdOrder.totalAmount)}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to={`/don-hang/${encodeURIComponent(createdOrder.orderCode)}`}
              className="inline-flex items-center gap-2 rounded-xl bg-jt-burgundy px-5 py-2.5 text-sm font-bold text-white hover:bg-jt-navy"
            >
              Xem chi tiết đơn hàng
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/don-hang"
              className="inline-flex items-center gap-2 rounded-xl border border-jt-slate/35 px-5 py-2.5 text-sm font-semibold text-black hover:bg-jt-sand/15"
            >
              Lịch sử đơn hàng
            </Link>
          </div>
        </div>
      </div>
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setErrorMsg(null)
    setSubmitting(true)

    try {
      const order = await apiRequest<OrderDto>('/orders', {
        method: 'POST',
        auth: true,
        headers: {
          'Idempotency-Key': idempotencyKeyRef.current,
        },
        body: {
          shippingName: shippingName.trim(),
          shippingPhone: shippingPhone.trim(),
          shippingAddress: shippingAddress.trim(),
          paymentMethod: 'COD',
          ...(note.trim() ? { note: note.trim() } : {}),
        },
      })

      setCreatedOrder(order)
      idempotencyKeyRef.current = generateIdempotencyKey()
      void refreshCart()
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'CART_EMPTY') {
          void refreshCart()
          navigate('/gio-hang', { replace: true })
          return
        }
        if (err.code === 'INSUFFICIENT_STOCK' || err.code === 'PRODUCT_UNAVAILABLE') {
          void refreshCart()
          setErrorMsg(
            `${err.message} Giỏ hàng đã được cập nhật lại, vui lòng kiểm tra trước khi đặt lại.`,
          )
        } else if (err.status === 429) {
          setErrorMsg('Bạn thao tác quá nhanh. Vui lòng chờ giây lát rồi thử lại.')
        } else {
          setErrorMsg(err.message)
        }
      } else {
        setErrorMsg(
          'Mất kết nối hoặc hết thời gian chờ. Bạn có thể bấm "Xác nhận đặt hàng COD" lại để gửi an toàn với cùng mã giao dịch.',
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="border-b border-jt-slate/25 pb-5">
        <Link to="/gio-hang" className="inline-flex items-center gap-1.5 text-xs font-semibold text-jt-navy hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Quay lại giỏ hàng
        </Link>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-black sm:text-3xl">
          Đặt hàng thanh toán khi nhận hàng (COD)
        </h1>
      </div>

      {!canCheckout ? (
        <div className="mt-8 rounded-2xl border border-jt-slate/25 bg-white p-8 text-center">
          <p className="text-sm text-jt-slate">
            Giỏ hàng hiện trống hoặc có sản phẩm chưa khả dụng để đặt hàng.
          </p>
          <Link
            to="/gio-hang"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-jt-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-jt-terracotta"
          >
            Kiểm tra giỏ hàng
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form
            className="space-y-4 rounded-2xl border border-jt-slate/25 bg-white p-6 lg:col-span-7"
            onSubmit={(e) => void handleSubmit(e)}
          >
            <h2 className="font-display text-lg font-bold text-black">
              Thông tin giao hàng
            </h2>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium leading-relaxed text-red-900"
              >
                {errorMsg}
              </div>
            )}

            <label className="block text-sm font-semibold text-black">
              Họ và tên người nhận *
              <input
                required
                maxLength={150}
                value={shippingName}
                onChange={(e) => setShippingName(e.target.value)}
                placeholder="Nguyễn Văn A"
                className="mt-1.5 h-11 w-full rounded-xl border border-jt-slate/30 bg-white px-3.5 text-sm font-normal text-black outline-none focus:border-jt-burgundy"
              />
            </label>

            <label className="block text-sm font-semibold text-black">
              Số điện thoại nhận hàng *
              <input
                required
                type="tel"
                maxLength={30}
                value={shippingPhone}
                onChange={(e) => setShippingPhone(e.target.value)}
                placeholder="0901234567"
                className="mt-1.5 h-11 w-full rounded-xl border border-jt-slate/30 bg-white px-3.5 text-sm font-normal text-black outline-none focus:border-jt-burgundy"
              />
            </label>

            <label className="block text-sm font-semibold text-black">
              Địa chỉ giao hàng *
              <textarea
                required
                rows={3}
                maxLength={500}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
                className="mt-1.5 w-full rounded-xl border border-jt-slate/30 bg-white p-3.5 text-sm font-normal text-black outline-none focus:border-jt-burgundy"
              />
            </label>

            <label className="block text-sm font-semibold text-black">
              Ghi chú đơn hàng (tùy chọn)
              <textarea
                rows={2}
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ví dụ: Gọi trước khi giao"
                className="mt-1.5 w-full rounded-xl border border-jt-slate/30 bg-white p-3.5 text-sm font-normal text-black outline-none focus:border-jt-burgundy"
              />
            </label>

            <div className="flex items-start gap-2.5 rounded-xl border border-jt-slate/25 bg-jt-sand-tint/35 p-3.5 text-xs text-jt-slate">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-jt-navy" aria-hidden="true" />
              <p>
                Phương thức thanh toán: <strong className="text-black">COD (Thanh toán khi nhận hàng)</strong>. Đơn hàng được bảo vệ chống trùng lặp bằng mã phiên duy nhất.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-jt-burgundy px-5 text-sm font-bold text-white transition-colors hover:bg-jt-navy disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Đang tạo đơn hàng...' : 'Xác nhận đặt hàng COD'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <aside className="lg:col-span-5">
            <div className="rounded-2xl border border-jt-slate/25 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-black">
                Sản phẩm trong đơn ({items.length})
              </h2>
              <ul className="mt-4 divide-y divide-jt-slate/15">
                {items.map((item) => (
                  <li key={item.key} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-black">{item.name}</p>
                      <p className="text-xs text-jt-slate">SL: {item.quantity}</p>
                    </div>
                    <span className="shrink-0 font-bold text-black tabular-nums">
                      {formatVndString(item.lineTotalStr)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-baseline justify-between border-t border-jt-slate/20 pt-4">
                <span className="font-display text-base font-bold text-black">Tạm tính</span>
                <span className="text-2xl font-extrabold text-jt-burgundy tabular-nums">
                  {formatVndString(subtotalStr)}
                </span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
