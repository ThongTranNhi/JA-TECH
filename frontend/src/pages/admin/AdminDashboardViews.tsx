import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, RefreshCw } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  adminApi,
  type AdminOrderDto,
  type AdminOrderStatus,
  type OverviewReportDto,
  type RevenueReportDto,
} from '../../lib/adminApi'
import { ApiError } from '../../lib/apiClient'
import { formatVndString } from '../../utils/format'

const ORDER_STATUS_META: Record<AdminOrderStatus, { label: string; badgeClass: string }> = {
  PENDING: { label: 'Chờ xác nhận', badgeClass: 'ja-status ja-status-0' },
  CONFIRMED: { label: 'Đã xác nhận', badgeClass: 'ja-status ja-status-1' },
  SHIPPING: { label: 'Đang giao', badgeClass: 'ja-status ja-status-2' },
  DELIVERED: { label: 'Đã giao', badgeClass: 'ja-status ja-status-3' },
  CANCELLED: { label: 'Đã hủy', badgeClass: 'ja-status ja-status-0' },
}

const NEXT_TRANSITIONS: Record<AdminOrderStatus, { status: AdminOrderStatus; label: string; danger?: boolean }[]> = {
  PENDING: [
    { status: 'CONFIRMED', label: 'Xác nhận đơn' },
    { status: 'CANCELLED', label: 'Hủy đơn', danger: true },
  ],
  CONFIRMED: [
    { status: 'SHIPPING', label: 'Chuyển đang giao' },
    { status: 'CANCELLED', label: 'Hủy đơn', danger: true },
  ],
  SHIPPING: [{ status: 'DELIVERED', label: 'Đánh dấu đã giao' }],
  DELIVERED: [],
  CANCELLED: [],
}

function utcDateStr(offsetDays = 0): string {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() + offsetDays)
  return d.toISOString().slice(0, 10)
}

function OrderStatusBadge({ status }: { status: AdminOrderStatus }) {
  const meta = ORDER_STATUS_META[status] ?? { label: status, badgeClass: 'ja-status' }
  return <span className={meta.badgeClass}>{meta.label}</span>
}

export function AdminOverviewView() {
  const [days, setDays] = useState<7 | 30>(7)
  const [overview, setOverview] = useState<OverviewReportDto | null>(null)
  const [revenue, setRevenue] = useState<RevenueReportDto | null>(null)
  const [recentOrders, setRecentOrders] = useState<AdminOrderDto[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    const to = utcDateStr(0)
    const from = utcDateStr(-(days - 1))
    try {
      const [ov, rev, ord] = await Promise.all([
        adminApi.getOverview(),
        adminApi.getRevenue(from, to),
        adminApi.listOrders({ page: 1, pageSize: 5 }),
      ])
      setOverview(ov)
      setRevenue(rev)
      setRecentOrders(ord.data)
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Không thể tải dữ liệu tổng quan.')
    } finally {
      setLoading(false)
    }
  }, [days])

  useEffect(() => {
    void load()
  }, [load])

  const daily = revenue?.daily ?? []
  const maxRev = Math.max(1, ...daily.map((d) => Number(d.revenue) || 0))
  const statusEntries = overview
    ? (Object.entries(overview.ordersByStatus) as [AdminOrderStatus, number][])
    : []
  const maxStatusCount = Math.max(1, ...statusEntries.map(([, c]) => c))

  return (
    <>
      <div className="ja-page-heading">
        <h1>Tổng quan bán hàng</h1>
        <div className="flex flex-wrap items-center gap-2">
          <label className="ja-period">
            <span>Khoảng thời gian (UTC)</span>
            <select value={days} onChange={(e) => setDays(Number(e.target.value) === 30 ? 30 : 7)}>
              <option value={7}>7 ngày qua</option>
              <option value={30}>30 ngày qua</option>
            </select>
          </label>
          <button type="button" className="ja-button" onClick={() => void load()} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
          </button>
        </div>
      </div>

      {errorMsg && (
        <p role="alert" className="ja-admin-message">
          {errorMsg}
        </p>
      )}

      <dl className="ja-kpis">
        <div>
          <dt>Doanh thu COD ({days} ngày UTC)</dt>
          <dd>{revenue ? formatVndString(revenue.totalRevenue) : loading ? '...' : '0 ₫'}</dd>
        </div>
        <div>
          <dt>Tổng sản phẩm</dt>
          <dd>{overview ? overview.totalProducts : loading ? '...' : 0}</dd>
        </div>
        <div>
          <dt>Đơn chờ xác nhận</dt>
          <dd>
            <Link to="/admin/don-hang?status=PENDING">
              {overview ? overview.ordersByStatus.PENDING : loading ? '...' : 0}
            </Link>
          </dd>
        </div>
        <div>
          <dt>SKU sắp hết hàng</dt>
          <dd>
            <Link to="/admin/kho-hang?lowStock=true">
              {overview ? overview.lowStockProducts : loading ? '...' : 0}
            </Link>
          </dd>
        </div>
      </dl>

      <div className="ja-overview-grid">
        <section className="ja-panel" aria-labelledby="revenue-title">
          <div className="ja-panel-heading">
            <h2 id="revenue-title">Doanh thu theo ngày (UTC)</h2>
            <span>
              {revenue ? `${revenue.from} → ${revenue.to}` : ''}
            </span>
          </div>
          {daily.length === 0 ? (
            <p className="ja-empty">{loading ? 'Đang tải biểu đồ...' : 'Chưa có dữ liệu doanh thu trong kỳ.'}</p>
          ) : (
            <ul className="ja-chart ja-chart-ready">
              {daily.map((point) => {
                const num = Number(point.revenue) || 0
                const pct = Math.max(num > 0 ? 4 : 0, Math.round((100 * num) / maxRev))
                return (
                  <li
                    key={point.date}
                    tabIndex={0}
                    aria-label={`${point.date}: ${formatVndString(point.revenue)} (${point.orderCount} đơn)`}
                  >
                    <span className="ja-chart-tip">
                      {formatVndString(point.revenue)} · {point.orderCount} đơn
                    </span>
                    <div className="ja-bar-stack" aria-hidden="true">
                      <span className="ja-series-0" style={{ height: `${pct}%` }} />
                    </div>
                    <span className="ja-chart-date">{point.date.slice(5)}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="ja-panel" aria-labelledby="group-title">
          <div className="ja-panel-heading">
            <h2 id="group-title">Đơn hàng theo trạng thái</h2>
            <span>Khách hàng: {overview?.totalCustomers ?? 0}</span>
          </div>
          <ul className="ja-ranking">
            {statusEntries.map(([st, count], idx) => (
              <li key={st}>
                <div>
                  <strong>{ORDER_STATUS_META[st]?.label ?? st}</strong>
                  <span>{count} đơn</span>
                </div>
                <div className="ja-ranking-track" aria-hidden="true">
                  <span
                    className={`ja-series-${idx % 3}`}
                    style={{ width: `${Math.round((100 * count) / maxStatusCount)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="ja-panel" aria-labelledby="recent-title">
        <div className="ja-panel-heading">
          <h2 id="recent-title">Đơn hàng gần đây</h2>
          <Link className="ja-text-link" to="/admin/don-hang">
            Xem tất cả <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="ja-empty">{loading ? 'Đang tải đơn hàng...' : 'Chưa có đơn hàng nào.'}</p>
        ) : (
          <div className="ja-table-scroll">
            <table className="ja-table">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Người nhận</th>
                  <th>Thanh toán</th>
                  <th>Tổng tiền</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((ord) => (
                  <tr key={ord.id}>
                    <td>
                      <Link className="ja-text-link font-mono" to={`/admin/don-hang?code=${encodeURIComponent(ord.orderCode)}`}>
                        {ord.orderCode}
                      </Link>
                    </td>
                    <td>{ord.shippingName}</td>
                    <td>{ord.paymentMethod} · {ord.paymentStatus}</td>
                    <td className="ja-money">{formatVndString(ord.totalAmount)}</td>
                    <td><OrderStatusBadge status={ord.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}

export function AdminReportsView() {
  const [from, setFrom] = useState(() => utcDateStr(-13))
  const [to, setTo] = useState(() => utcDateStr(0))
  const [overview, setOverview] = useState<OverviewReportDto | null>(null)
  const [revenue, setRevenue] = useState<RevenueReportDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const [ov, rev] = await Promise.all([
        adminApi.getOverview(),
        adminApi.getRevenue(from, to),
      ])
      setOverview(ov)
      setRevenue(rev)
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Không thể tải báo cáo.')
    } finally {
      setLoading(false)
    }
  }, [from, to])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <>
      <div className="ja-page-heading">
        <h1>Báo cáo doanh thu (UTC)</h1>
        <div className="flex flex-wrap items-center gap-2">
          <label className="ja-period">
            <span>Từ</span>
            <input type="date" className="ja-button" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="ja-period">
            <span>Đến</span>
            <input type="date" className="ja-button" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <button type="button" className="ja-button ja-primary" onClick={() => void load()} disabled={loading}>
            Xem báo cáo
          </button>
        </div>
      </div>

      {errorMsg && <p role="alert" className="ja-admin-message">{errorMsg}</p>}

      <dl className="ja-kpis">
        <div>
          <dt>Tổng doanh thu kỳ chọn</dt>
          <dd>{revenue ? formatVndString(revenue.totalRevenue) : '...'}</dd>
        </div>
        <div>
          <dt>Tổng khách hàng</dt>
          <dd>{overview ? overview.totalCustomers : '...'}</dd>
        </div>
        <div>
          <dt>Đơn đã giao</dt>
          <dd>{overview ? overview.ordersByStatus.DELIVERED : '...'}</dd>
        </div>
        <div>
          <dt>SKU sắp hết hàng</dt>
          <dd>{overview ? overview.lowStockProducts : '...'}</dd>
        </div>
      </dl>

      <section className="ja-panel">
        <div className="ja-panel-heading">
          <h2>Chi tiết doanh thu theo ngày UTC</h2>
          <span>{revenue ? `${revenue.from} → ${revenue.to}` : ''}</span>
        </div>
        <div className="ja-table-scroll">
          <table className="ja-table">
            <thead>
              <tr>
                <th>Ngày (UTC)</th>
                <th>Số đơn hoàn tất</th>
                <th>Doanh thu COD đã thanh toán</th>
              </tr>
            </thead>
            <tbody>
              {(revenue?.daily ?? []).map((row) => (
                <tr key={row.date}>
                  <td className="font-mono">{row.date}</td>
                  <td>{row.orderCount}</td>
                  <td className="ja-money">{formatVndString(row.revenue)}</td>
                </tr>
              ))}
              {!loading && (revenue?.daily?.length ?? 0) === 0 && (
                <tr>
                  <td colSpan={3} className="ja-empty">Không có dữ liệu trong khoảng thời gian này.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

export function AdminOrdersView() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialStatus = searchParams.get('status') ?? ''
  const initialCode = searchParams.get('code') ?? ''

  const [statusFilter, setStatusFilter] = useState(initialStatus)
  const [page, setPage] = useState(1)
  const [orders, setOrders] = useState<AdminOrderDto[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [selectedOrder, setSelectedOrder] = useState<AdminOrderDto | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [noteInput, setNoteInput] = useState('')
  const [transitioning, setTransitioning] = useState(false)
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)

  const loadOrders = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await adminApi.listOrders({
        page,
        pageSize: 20,
        status: statusFilter || undefined,
      })
      setOrders(res.data)
      setTotal(res.meta.total)
      setTotalPages(Math.max(1, res.meta.totalPages))
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Không thể tải danh sách đơn hàng.')
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter])

  useEffect(() => {
    void loadOrders()
  }, [loadOrders])

  const openOrderDetail = useCallback(async (orderCode: string) => {
    setDetailLoading(true)
    setActionMessage(null)
    setNoteInput('')
    try {
      const detail = await adminApi.getOrder(orderCode)
      setSelectedOrder(detail)
      dialogRef.current?.showModal()
    } catch (err) {
      setActionMessage(err instanceof ApiError ? err.message : 'Không thể tải chi tiết đơn.')
    } finally {
      setDetailLoading(false)
    }
  }, [])

  useEffect(() => {
    if (initialCode) {
      void openOrderDetail(initialCode)
    }
  }, [initialCode, openOrderDetail])

  async function handleTransition(nextStatus: AdminOrderStatus) {
    if (!selectedOrder || transitioning) return
    setTransitioning(true)
    setActionMessage(null)
    try {
      const updated = await adminApi.transitionOrderStatus(selectedOrder.orderCode, {
        status: nextStatus,
        ...(noteInput.trim() ? { note: noteInput.trim() } : {}),
      })
      setSelectedOrder(updated)
      setNoteInput('')
      setActionMessage(`Đã chuyển đơn ${updated.orderCode} sang ${ORDER_STATUS_META[updated.status]?.label ?? updated.status}.`)
      await loadOrders()
    } catch (err) {
      if (err instanceof ApiError && (err.status === 422 || err.code === 'INVALID_STATUS_TRANSITION')) {
        setActionMessage(`${err.message} Đã tải lại trạng thái mới nhất của đơn.`)
        const latest = await adminApi.getOrder(selectedOrder.orderCode).catch(() => null)
        if (latest) setSelectedOrder(latest)
        await loadOrders()
      } else {
        setActionMessage(err instanceof ApiError ? err.message : 'Không thể cập nhật trạng thái đơn.')
      }
    } finally {
      setTransitioning(false)
    }
  }

  return (
    <>
      <div className="ja-page-heading">
        <h1>Quản lý đơn hàng ({total})</h1>
        <button type="button" className="ja-button" onClick={() => void loadOrders()} disabled={loading}>
          Làm mới
        </button>
      </div>

      {errorMsg && <p role="alert" className="ja-admin-message">{errorMsg}</p>}
      {actionMessage && <p role="status" className="ja-admin-message">{actionMessage}</p>}

      <section className="ja-panel">
        <div className="ja-filters" style={{ paddingTop: 14 }}>
          {(['', 'PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED', 'CANCELLED'] as const).map((st) => (
            <button
              key={st || 'ALL'}
              type="button"
              className={`ja-button ${statusFilter === st ? 'ja-primary' : ''}`}
              onClick={() => {
                setStatusFilter(st)
                setPage(1)
                if (st) setSearchParams({ status: st }, { replace: true })
                else setSearchParams({}, { replace: true })
              }}
            >
              {st ? ORDER_STATUS_META[st].label : 'Tất cả'}
            </button>
          ))}
        </div>

        <div className="ja-table-scroll">
          <table className="ja-table">
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Người nhận</th>
                <th>SĐT</th>
                <th>Thanh toán</th>
                <th>Tổng tiền</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((ord) => (
                <tr key={ord.id}>
                  <td className="font-mono font-bold">{ord.orderCode}</td>
                  <td>{ord.shippingName}</td>
                  <td>{ord.shippingPhone}</td>
                  <td>{ord.paymentMethod} · {ord.paymentStatus}</td>
                  <td className="ja-money">{formatVndString(ord.totalAmount)}</td>
                  <td><OrderStatusBadge status={ord.status} /></td>
                  <td>{new Date(ord.createdAt).toLocaleString('vi-VN')}</td>
                  <td>
                    <button
                      type="button"
                      className="ja-button"
                      disabled={detailLoading}
                      onClick={() => void openOrderDetail(ord.orderCode)}
                    >
                      Chi tiết
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && orders.length === 0 && (
                <tr>
                  <td colSpan={8} className="ja-empty">Không có đơn hàng nào phù hợp.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 p-4">
            <button
              type="button"
              className="ja-button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Trang trước
            </button>
            <span className="text-xs font-semibold">Trang {page} / {totalPages}</span>
            <button
              type="button"
              className="ja-button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Trang sau
            </button>
          </div>
        )}
      </section>

      <dialog
        ref={dialogRef}
        className="ja-dialog"
        onClose={() => {
          setSelectedOrder(null)
          if (initialCode) setSearchParams(statusFilter ? { status: statusFilter } : {}, { replace: true })
        }}
      >
        {selectedOrder && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 border-b pb-3">
              <div>
                <h2 className="font-mono text-lg font-extrabold">{selectedOrder.orderCode}</h2>
                <p className="text-xs text-jt-slate">
                  {selectedOrder.paymentMethod} · {selectedOrder.paymentStatus}
                </p>
              </div>
              <OrderStatusBadge status={selectedOrder.status} />
            </div>

            <div className="text-xs space-y-1">
              <p><strong>Người nhận:</strong> {selectedOrder.shippingName} — {selectedOrder.shippingPhone}</p>
              <p><strong>Địa chỉ:</strong> {selectedOrder.shippingAddress}</p>
              {selectedOrder.note && <p><strong>Ghi chú:</strong> {selectedOrder.note}</p>}
              <p><strong>Tổng tiền:</strong> <span className="ja-money">{formatVndString(selectedOrder.totalAmount)}</span></p>
            </div>

            {selectedOrder.items && selectedOrder.items.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide mb-2">Sản phẩm</h3>
                <ul className="space-y-1.5 text-xs">
                  {selectedOrder.items.map((it) => (
                    <li key={it.id} className="flex justify-between gap-2 border-t pt-1.5">
                      <span>{it.productNameSnapshot} ({it.productSkuSnapshot}) × {it.quantity}</span>
                      <strong className="ja-money">{formatVndString(it.lineTotal)}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {NEXT_TRANSITIONS[selectedOrder.status].length > 0 && (
              <div className="space-y-2 border-t pt-3">
                <label className="block text-xs font-semibold">
                  Ghi chú chuyển trạng thái (tùy chọn)
                  <input
                    className="ja-button mt-1 w-full"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Ví dụ: Đã gọi xác nhận với khách"
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  {NEXT_TRANSITIONS[selectedOrder.status].map((tr) => (
                    <button
                      key={tr.status}
                      type="button"
                      disabled={transitioning}
                      onClick={() => void handleTransition(tr.status)}
                      className={`ja-button ${tr.danger ? '' : 'ja-primary'}`}
                    >
                      {transitioning ? 'Đang xử lý...' : tr.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedOrder.statusHistory && selectedOrder.statusHistory.length > 0 && (
              <div className="border-t pt-3">
                <h3 className="text-xs font-bold uppercase tracking-wide mb-1.5">Lịch sử trạng thái</h3>
                <ul className="space-y-1 text-xs text-jt-slate">
                  {selectedOrder.statusHistory.map((h) => (
                    <li key={h.id}>
                      {h.fromStatus ?? 'START'} → <strong>{h.toStatus}</strong> · {new Date(h.createdAt).toLocaleString('vi-VN')}
                      {h.note ? ` (${h.note})` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex justify-end border-t pt-3">
              <button type="button" className="ja-button" onClick={() => dialogRef.current?.close()}>
                Đóng
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  )
}
