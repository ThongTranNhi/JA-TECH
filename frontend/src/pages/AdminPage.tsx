import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Boxes, ChartNoAxesCombined, ClipboardList, PackageCheck, Search, ShoppingCart, Truck } from 'lucide-react'
import { Link, Navigate, NavLink, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import { formatVnd } from '../utils/format'
import { initialCatalog, type Catalog, type Item, type Role } from './admin/catalog'
import { CategoriesAdmin, ImportAdmin, InventoryAdmin, ProductsAdmin, StaffAdmin, type ChangeCatalog } from './admin/CatalogPages'
import { BuildsAdmin, CampaignsAdmin, ContentAdmin, ReportsAdmin, SupportAdmin, type ChangeOperations } from './admin/OperationsPages'
import { operationsKey, readOperations, saveOperations } from '../data/adminOperations'
import './admin.css'

const stages = [
  { label: 'Chờ xác nhận', action: 'Xác nhận và chuyển đóng gói', icon: ClipboardList },
  { label: 'Đóng gói', action: 'Chuyển sang đang giao', icon: Boxes },
  { label: 'Đang giao', action: 'Đánh dấu hoàn tất', icon: Truck },
  { label: 'Hoàn tất', action: '', icon: PackageCheck },
] as const

const groups = [
  { label: 'PC', product: 'PC Gaming Core i5 / RTX 4060', price: 21490000 },
  { label: 'Laptop', product: 'ASUS ROG Strix G16', price: 34990000 },
  { label: 'Linh kiện', product: 'Kingston Fury 32GB DDR5', price: 2690000 },
] as const

type Order = {
  id: string
  customer: string
  group: number
  quantity: number
  date: string
  status: number
  payment?: 'Chưa thanh toán' | 'Đã thanh toán' | 'Đã hoàn tiền'
  sku?: string
  productName?: string
  unitPrice?: number
}

type Activity = { id: string; status: number; date: string; action?: string; actor?: string }
type AdminData = { orders: Order[]; activity: Activity[] }
type OrderAction = 'advance' | 'cancel' | 'return' | NonNullable<Order['payment']>

const storageKey = 'jatech-admin-demo-v1'
const dateLabel = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' })
const dateTimeLabel = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' })

function dayAt(offset: number) {
  const date = new Date()
  date.setDate(date.getDate() - offset)
  date.setHours(0, 0, 0, 0)
  return date
}

function initialData(): AdminData {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved) {
      const data = JSON.parse(saved) as AdminData
      if (Array.isArray(data.orders) && Array.isArray(data.activity)) return data
    }
  } catch {
    // The demo can run without browser storage.
  }

  const orders = Array.from({ length: 48 }, (_, index): Order => {
    const date = dayAt(Math.floor(index / 3))
    date.setHours(15 - index % 3, 20)
    return {
      id: `JA-${String(1048 - index).padStart(5, '0')}`,
      customer: `Khách mẫu ${String(index + 1).padStart(2, '0')}`,
      group: (index + Math.floor(index / 3)) % groups.length,
      quantity: 1 + Number(index % 5 === 0),
      date: date.toISOString(),
      status: index < 8 ? Math.floor(index / 2) : 3,
    }
  })
  return { orders, activity: [] }
}

function orderTotal(order: Order) {
  return (order.unitPrice ?? groups[order.group].price) * order.quantity
}

function orderProduct(order: Order) { return order.productName ?? groups[order.group].product }

function reservedStock(orders: Order[]) {
  const reserved = new Map<string, number>()
  for (const order of orders) {
    if (order.sku && order.status < 3) reserved.set(order.sku, (reserved.get(order.sku) ?? 0) + order.quantity)
  }
  return reserved
}

function Status({ status }: { status: number }) {
  const label = status === 4 ? 'Đã hủy' : status === 5 ? 'Đã trả hàng' : stages[status].label
  return <span className={`ja-status ja-status-${status > 3 ? 0 : status}`}>{label}</span>
}

function OrderTable({ orders, onSelect }: { orders: Order[]; onSelect?: (order: Order) => void }) {
  if (!orders.length) return <p className="ja-empty">Không có đơn hàng phù hợp.</p>

  return (
    <div className="ja-table-scroll" tabIndex={0} role="region" aria-label="Bảng đơn hàng">
      <table className="ja-table">
        <thead><tr><th scope="col">Mã đơn</th><th scope="col">Khách hàng</th><th scope="col">Sản phẩm</th><th scope="col">Tổng tiền</th><th scope="col">Trạng thái</th></tr></thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>{onSelect ? (
                <button className="ja-text-link" onClick={() => onSelect(order)}>{order.id}</button>
              ) : (
                <Link className="ja-text-link" to={`/admin/don-hang?q=${encodeURIComponent(order.id)}`}>{order.id}</Link>
              )}<small>{dateLabel.format(new Date(order.date))}</small></td>
              <td>{order.customer}</td>
              <td>{orderProduct(order)}</td>
              <td className="ja-money">{formatVnd(orderTotal(order))}</td>
              <td><Status status={order.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Overview({ orders, stockCount }: { orders: Order[]; stockCount: number }) {
  const [period, setPeriod] = useState(7)
  const scoped = orders.filter((order) => new Date(order.date) >= dayAt(period - 1))
  const completed = scoped.filter((order) => order.status === 3)
  const totals = groups.map((_, index) => completed.filter((order) => order.group === index).reduce((sum, order) => sum + orderTotal(order), 0))
  const interval = period === 7 ? 1 : 5
  const days = Array.from({ length: period / interval }, (_, index) => {
    const offset = period - (index + 1) * interval
    const start = dayAt(offset + interval - 1)
    const end = dayAt(offset - 1)
    const rangeOrders = completed.filter(({ date }) => new Date(date) >= start && new Date(date) < end)
    const values = groups.map((_, group) => rangeOrders.filter((order) => order.group === group).reduce((sum, order) => sum + orderTotal(order), 0))
    const label = interval === 1 ? dateLabel.format(start) : `${dateLabel.format(start)}–${dateLabel.format(dayAt(offset))}`
    return { label, values, total: values.reduce((sum, value) => sum + value, 0) }
  })
  const maxDay = Math.max(1, ...days.map(({ total }) => total))
  const maxGroup = Math.max(1, ...totals)

  return (
    <>
      <div className="ja-page-heading">
        <h1>Tổng quan bán hàng</h1>
        <label className="ja-period">
          <span>Khoảng thời gian</span>
          <select value={period} onChange={(event) => setPeriod(Number(event.target.value))}>
            <option value={7}>7 ngày qua</option><option value={30}>30 ngày qua</option>
          </select>
        </label>
      </div>
      <dl className="ja-kpis">
        <div><dt>Doanh thu đơn hoàn tất</dt><dd>{formatVnd(totals.reduce((sum, total) => sum + total, 0))}</dd></div>
        <div><dt>Đơn hàng trong kỳ</dt><dd>{scoped.length}</dd></div>
        <div><dt>Đơn chờ xác nhận</dt><dd><Link to="/admin/don-hang?trang-thai=0">{orders.filter(({ status }) => status === 0).length}</Link></dd></div>
        <div><dt>SKU cần bổ sung</dt><dd><Link to="/admin/don-hang#ton-kho">{stockCount}</Link></dd></div>
      </dl>
      <div className="ja-overview-grid">
        <section className="ja-panel" aria-labelledby="revenue-title">
          <div className="ja-panel-heading"><h2 id="revenue-title">{interval === 1 ? 'Doanh thu theo ngày' : 'Doanh thu theo từng 5 ngày'}</h2></div>
          <ul className="ja-legend">{groups.map((group, index) => <li key={group.label}><span className={`ja-series-${index}`} />{group.label}</li>)}</ul>
          <ul className="ja-chart">
            {days.map(({ label, values, total }) => (
              <li key={label} tabIndex={0} aria-label={`${label}: ${formatVnd(total)}`}>
                <span className="ja-chart-tip">{formatVnd(total)}</span>
                <div className="ja-bar-stack" aria-hidden="true">
                  {values.map((value, index) => <span key={groups[index].label} className={`ja-series-${index}`} style={{ height: `${100 * value / maxDay}%` }} />)}
                </div>
                <span className="ja-chart-date">{label}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="ja-panel" aria-labelledby="group-title">
          <div className="ja-panel-heading"><h2 id="group-title">Doanh thu theo danh mục</h2></div>
          <ul className="ja-ranking">
            {totals.map((value, index) => ({ value, index })).sort((a, b) => b.value - a.value).map(({ value, index }) => (
              <li key={index}>
                <div><strong>{groups[index].label}</strong><span>{formatVnd(value)}</span></div>
                <div className="ja-ranking-track" aria-hidden="true"><span className={`ja-series-${index}`} style={{ width: `${100 * value / maxGroup}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className="ja-panel" aria-labelledby="recent-title">
        <div className="ja-panel-heading"><h2 id="recent-title">Đơn hàng gần đây</h2><Link className="ja-text-link" to="/admin/don-hang">Xem tất cả <ArrowRight size={16} /></Link></div>
        <OrderTable orders={scoped.slice(0, 5)} />
      </section>
    </>
  )
}

function OrderDetails({ order, onClose, update }: { order: Order; onClose: () => void; update: (action: OrderAction) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <dialog className="ja-dialog" ref={dialog} aria-labelledby="order-title" onClose={onClose}>
      <div className="ja-panel-heading"><h2 id="order-title">Đơn {order.id}</h2><button className="ja-button" onClick={() => dialog.current?.close()}>Đóng</button></div>
      <dl>
        <dt>Khách hàng</dt><dd>{order.customer}</dd>
        <dt>Ngày đặt</dt><dd>{dateTimeLabel.format(new Date(order.date))}</dd>
        <dt>Sản phẩm</dt><dd>{orderProduct(order)} × {order.quantity}</dd>
        <dt>Tổng tiền</dt><dd>{formatVnd(orderTotal(order))}</dd>
        <dt>Trạng thái</dt><dd aria-live="polite"><Status status={order.status} /></dd>
        <dt>Thanh toán</dt><dd><select aria-label="Trạng thái thanh toán" value={order.payment ?? 'Chưa thanh toán'} onChange={(event) => update(event.target.value as NonNullable<Order['payment']>)}>
          <option>Chưa thanh toán</option><option>Đã thanh toán</option><option>Đã hoàn tiền</option>
        </select></dd>
      </dl>
      <div className="ja-editor-actions">
        {stages[order.status]?.action && <button className="ja-button ja-primary" onClick={() => update('advance')}>{stages[order.status].action}</button>}
        {order.status < 2 && <button className="ja-button" onClick={() => { if (window.confirm('Hủy đơn ' + order.id + '?')) update('cancel') }}>Hủy đơn</button>}
        {order.status === 3 && <button className="ja-button" onClick={() => { if (window.confirm('Xác nhận đã nhận lại hàng và có thể nhập kho?')) update('return') }}>Nhận hàng trả</button>}
      </div>
    </dialog>
  )
}

function Orders({ data, stock, items, update, create }: {
  data: AdminData; stock: Item[]; items: Item[]
  update: (id: string, action: OrderAction) => void
  create: (customer: string, sku: string, quantity: number) => boolean
}) {
  const [params, setParams] = useSearchParams()
  const [selectedId, setSelectedId] = useState('')
  const [limit, setLimit] = useState(10)
  const [showCreate, setShowCreate] = useState(false)
  const [newCustomer, setNewCustomer] = useState('')
  const [newSku, setNewSku] = useState('')
  const [newQuantity, setNewQuantity] = useState(1)
  const [createError, setCreateError] = useState('')
  const reserved = reservedStock(data.orders)
  const available = items.filter((item) => item.active && item.stock > (reserved.get(item.sku) ?? 0))
  const query = params.get('q') ?? ''
  const stage = params.get('trang-thai') ?? ''
  const selectedOrder = data.orders.find(({ id }) => id === selectedId)
  const normalizedQuery = query.trim().toLocaleLowerCase('vi')
  const filtered = data.orders.filter((order) => (
    (stage === '' || String(order.status) === stage) &&
    `${order.id} ${order.customer} ${orderProduct(order)}`.toLocaleLowerCase('vi').includes(normalizedQuery)
  ))

  function updateFilter(key: string, value: string) {
    setLimit(10)
    setParams((previous) => {
      const next = new URLSearchParams(previous)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    }, { replace: true, preventScrollReset: true })
  }

  return (
    <>
      <div className="ja-page-heading"><h1>Điều hành đơn hàng</h1><button className="ja-button ja-primary" onClick={() => setShowCreate(!showCreate)}>{showCreate ? 'Đóng biểu mẫu' : 'Tạo đơn mẫu'}</button></div>
      {showCreate && <form className="ja-panel ja-editor" onSubmit={(event) => {
        event.preventDefault()
        if (create(newCustomer, newSku, newQuantity)) {
          setShowCreate(false); setNewCustomer(''); setNewSku(''); setNewQuantity(1); setCreateError('')
          setParams({ 'trang-thai': '0' })
        } else setCreateError('Kiểm tra tên khách mẫu và số lượng có thể bán của SKU.')
      }}>
        <h2>Tạo đơn từ SKU có thể bán</h2>
        <label>Tên khách mẫu<input required maxLength={100} value={newCustomer} onChange={(event) => setNewCustomer(event.target.value)} /></label>
        <label>Sản phẩm<select required value={newSku} onChange={(event) => setNewSku(event.target.value)}>
          <option value="">Chọn SKU</option>{available.map((item) => <option key={item.sku} value={item.sku}>{item.name} · {item.sku} · Còn {item.stock - (reserved.get(item.sku) ?? 0)}</option>)}
        </select></label>
        <label>Số lượng<input required type="number" min="1" step="1" value={newQuantity} onChange={(event) => setNewQuantity(event.target.valueAsNumber)} /></label>
        <div className="ja-editor-actions"><button className="ja-button ja-primary" disabled={!available.length}>Tạo và giữ hàng</button></div>
        {!available.length && <p className="ja-span">Hãy cập nhật tồn kho để có SKU có thể bán.</p>}
        {createError && <p className="ja-span" role="alert">{createError}</p>}
      </form>}
      <div className="ja-orders-grid">
        <div className="ja-orders-main">
          <section className="ja-panel" aria-labelledby="workflow-title">
            <div className="ja-panel-heading"><h2 id="workflow-title">Quy trình xử lý đơn hàng</h2></div>
            <div className="ja-stages">
              {stages.map(({ label, icon: Icon }, index) => {
                const active = stage === String(index)
                return (
                  <button key={label} aria-pressed={active} onClick={() => updateFilter('trang-thai', active ? '' : String(index))}>
                    <Icon size={19} aria-hidden="true" /><span>{label}</span><strong>{data.orders.filter(({ status }) => status === index).length}</strong>
                  </button>
                )
              })}
            </div>
          </section>
          <section className="ja-panel" aria-labelledby="orders-title">
            <div className="ja-panel-heading"><h2 id="orders-title">Danh sách đơn hàng</h2><span role="status">{filtered.length} đơn</span></div>
            <div className="ja-filters">
              <label className="ja-search"><Search size={17} aria-hidden="true" /><input type="search" aria-label="Tìm đơn hàng" placeholder="Mã đơn, khách hàng, sản phẩm…" value={query} onChange={(event) => updateFilter('q', event.target.value)} /></label>
              <select aria-label="Lọc theo trạng thái" value={stage} onChange={(event) => updateFilter('trang-thai', event.target.value)}>
                <option value="">Tất cả trạng thái</option>
                {stages.map(({ label }, index) => <option key={label} value={index}>{label}</option>)}
                <option value="4">Đã hủy</option>
                <option value="5">Đã trả hàng</option>
              </select>
            </div>
            <OrderTable orders={filtered.slice(0, limit)} onSelect={({ id }) => setSelectedId(id)} />
            {filtered.length > limit && <button className="ja-button ja-more" onClick={() => setLimit((current) => current + 10)}>Xem thêm đơn hàng</button>}
          </section>
        </div>
        <aside className="ja-orders-aside" aria-label="Theo dõi vận hành">
          <section id="ton-kho" className="ja-panel" aria-labelledby="stock-title">
            <div className="ja-panel-heading"><h2 id="stock-title">Tồn kho cần lưu ý</h2></div>
            <ul className="ja-stock">
              {stock.slice(0, 5).map(({ sku, name, stock: quantity }) => (
                <li key={sku}><span><strong>{name}</strong><small>{sku}</small></span><span className="ja-stock-count">{quantity === 0 ? 'Hết hàng' : `Còn ${quantity}`}</span></li>
              ))}
              {!stock.length && <li>Không có SKU sắp hết.</li>}
            </ul>
            <Link className="ja-text-link ja-more" to="/admin/kho-hang?loc=sap-het">Xem tồn kho</Link>
          </section>
          <section className="ja-panel" aria-labelledby="activity-title">
            <div className="ja-panel-heading"><h2 id="activity-title">Nhật ký hoạt động</h2></div>
            {data.activity.length ? (
              <ol className="ja-activity">
                {data.activity.slice(0, 6).map(({ id, status, date, action, actor }, index) => (
                  <li key={`${id}-${date}-${index}`}><strong>{id}</strong> · {action ?? stages[status]?.label}<small>{actor && `${actor} · `}{dateTimeLabel.format(new Date(date))}</small></li>
                ))}
              </ol>
            ) : <p className="ja-empty">Chưa có cập nhật trạng thái đơn hàng.</p>}
          </section>
        </aside>
      </div>
      {selectedOrder && <OrderDetails order={selectedOrder} update={(action) => update(selectedOrder.id, action)} onClose={() => setSelectedId('')} />}
    </>
  )
}

const modules: { path: string; label: string; allowed: Role[] }[] = [
  { path: 'san-pham', label: 'Sản phẩm', allowed: ['Nội dung'] },
  { path: 'danh-muc', label: 'Danh mục', allowed: ['Nội dung'] },
  { path: 'nhap-du-lieu', label: 'Nhập dữ liệu', allowed: ['Nội dung'] },
  { path: 'kho-hang', label: 'Kho hàng', allowed: ['Kho'] },
  { path: 'don-hang', label: 'Đơn hàng', allowed: ['Bán hàng'] },
  { path: 'khach-hang', label: 'Khách hàng', allowed: ['Bán hàng'] },
  { path: 'bao-hanh', label: 'Bảo hành', allowed: ['Kỹ thuật', 'Bán hàng'] },
  { path: 'dich-vu', label: 'Dịch vụ tận nhà', allowed: ['Kỹ thuật', 'Bán hàng'] },
  { path: 'cau-hinh', label: 'Cấu hình Build PC', allowed: ['Kỹ thuật'] },
  { path: 'khuyen-mai', label: 'Khuyến mãi', allowed: ['Nội dung'] },
  { path: 'noi-dung', label: 'Nội dung', allowed: ['Nội dung'] },
  { path: 'bao-cao', label: 'Báo cáo', allowed: ['Bán hàng', 'Kho'] },
  { path: 'nhan-vien', label: 'Nhân viên', allowed: [] },
  { path: 'nhat-ky', label: 'Nhật ký', allowed: ['Nội dung', 'Kho', 'Bán hàng'] },
]

function Customers({ orders }: { orders: Order[] }) {
  const [query, setQuery] = useState('')
  const customers = [...new Set(orders.map(({ customer }) => customer))].filter((customer) => customer.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <>
      <div className="ja-page-heading"><h1>Khách hàng</h1></div>
      <section className="ja-panel">
        <div className="ja-panel-heading"><h2>{customers.length} khách mẫu</h2><input className="ja-button" type="search" placeholder="Tìm tên khách hàng" aria-label="Tìm khách hàng" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
        <ul className="ja-stock">{customers.map((customer) => <li key={customer}><strong>{customer}</strong><Link className="ja-text-link" to={'/admin/don-hang?q=' + encodeURIComponent(customer)}>Xem đơn hàng</Link></li>)}</ul>
        {!customers.length && <p className="ja-empty">Không có khách hàng phù hợp.</p>}
      </section>
    </>
  )
}

const workspaceKey = 'jatech-admin-workspace-v1'

function loadWorkspace(): { data: AdminData; catalog: Catalog } {
  try {
    const value = localStorage.getItem(workspaceKey)
    if (value) {
      const saved = JSON.parse(value) as { data: AdminData; catalog: Catalog }
      if (Array.isArray(saved.data?.orders) && Array.isArray(saved.catalog?.items)) return saved
    }
  } catch {
    // Fall back to the previous demo data or bundled catalog.
  }
  return { data: initialData(), catalog: initialCatalog() }
}

export function AdminPage() {
  const location = useLocation()
  const scrollProgressRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const [motionEnabled, setMotionEnabled] = useState(true)
  const motionEnabledRef = useRef(motionEnabled)
  motionEnabledRef.current = motionEnabled
  const [workspace, setWorkspace] = useState(loadWorkspace)
  const [operations, setOperations] = useState(readOperations)
  const { data, catalog } = workspace
  const [staffId, setStaffId] = useState('demo-admin')
  const [storageError, setStorageError] = useState('')
  const activeStaff = catalog.staff.find(({ id, active }) => id === staffId && active) ?? catalog.staff[0]
  const allowed = (path: string) => activeStaff.role === 'Quản trị' || Boolean(modules.find((item) => item.path === path)?.allowed.includes(activeStaff.role))
  const reserved = reservedStock(data.orders)
  const stock = catalog.items
    .filter((item) => item.active)
    .map((item) => ({ ...item, stock: item.stock - (reserved.get(item.sku) ?? 0) }))
    .filter((item) => item.stock <= 5)

  useEffect(() => {
    const previousTitle = document.title
    document.title = 'JATech Admin'
    return () => { document.title = previousTitle }
  }, [])

  useEffect(() => {
    let frame = 0
    const updateProgress = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight
        const progress = maxScroll > 0 ? window.scrollY / maxScroll : 0
        if (scrollProgressRef.current) scrollProgressRef.current.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`
      })
    }
    updateProgress()
    window.addEventListener('scroll', updateProgress, { passive: true })
    window.addEventListener('resize', updateProgress)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', updateProgress)
      window.removeEventListener('resize', updateProgress)
    }
  }, [])

  useEffect(() => {
    const root = viewRef.current
    if (!root || !('IntersectionObserver' in window)) return
    window.scrollTo({ top: 0, behavior: motionEnabledRef.current ? 'smooth' : 'auto' })
    const panels = Array.from(root.querySelectorAll<HTMLElement>(
      '.ja-panel, .ja-kpis > div, .ja-page-heading, .ja-operation-tabs, .ja-editor, .ja-case',
    ))
    const belowFold = panels.filter((panel) => panel.getBoundingClientRect().top > window.innerHeight * 0.88)
    belowFold.forEach((panel) => panel.classList.add('ja-reveal-pending'))
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.remove('ja-reveal-pending')
          entry.target.classList.add('ja-revealed')
          observer.unobserve(entry.target)
        }
      })
    }, { threshold: 0.08, rootMargin: '0px 0px -5% 0px' })
    belowFold.forEach((panel) => observer.observe(panel))
    const charts = Array.from(root.querySelectorAll<HTMLElement>('.ja-chart'))
    const chartObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('ja-chart-ready')
          chartObserver.unobserve(entry.target)
        }
      })
    }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' })
    charts.forEach((chart) => chartObserver.observe(chart))
    return () => {
      observer.disconnect()
      chartObserver.disconnect()
    }
  }, [location.pathname])

  useEffect(() => {
    try {
      localStorage.setItem(workspaceKey, JSON.stringify(workspace))
    } catch {
      setStorageError('Trình duyệt không lưu được các thay đổi.')
    }
  }, [workspace])

  const changeCatalog: ChangeCatalog = (update, message) => {
    const entry = { id: crypto.randomUUID(), action: message + ' · ' + activeStaff.name, date: new Date().toISOString() }
    setWorkspace((current) => ({ ...current, catalog: { ...update(current.catalog), history: [entry, ...current.catalog.history].slice(0, 250) } }))
  }

  useEffect(() => {
    const syncOperations = (event: StorageEvent) => {
      if (event.key === operationsKey || event.key === null) setOperations(readOperations())
    }
    window.addEventListener('storage', syncOperations)
    return () => window.removeEventListener('storage', syncOperations)
  }, [])

  const changeOperations: ChangeOperations = (update, action) => {
    try {
      setOperations(saveOperations(update))
      changeCatalog((current) => current, action)
      setStorageError('')
      return true
    } catch {
      setStorageError('Trình duyệt không lưu được thay đổi vận hành.')
      return false
    }
  }
  const operationsProps = { operations, change: changeOperations }
  const supportOrders = data.orders.map((order) => ({ id: order.id, product: orderProduct(order) }))

  function createOrder(customer: string, sku: string, quantity: number) {
    const item = catalog.items.find((product) => product.sku === sku && product.active)
    if (!allowed('don-hang') || !item || !customer.trim() || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > item.stock - (reserved.get(sku) ?? 0)) return false
    const id = 'JA-' + crypto.randomUUID().slice(0, 8).toUpperCase()
    const date = new Date().toISOString()
    const category = item.category.toLocaleLowerCase('vi')
    const group = category.includes('laptop') ? 1 : category.includes('pc gaming') ? 0 : 2
    const order: Order = { id, date, status: 0, customer: customer.trim(), group, quantity, sku, productName: item.name, unitPrice: item.price }
    setWorkspace((current) => ({ ...current, data: { orders: [order, ...current.data.orders], activity: [{ id, date, status: 0, action: 'Tạo đơn và giữ hàng', actor: activeStaff.name }, ...current.data.activity].slice(0, 250) } }))
    return true
  }

  function updateOrder(id: string, action: OrderAction) {
    if (!allowed('don-hang')) return
    const date = new Date().toISOString()
    setWorkspace((current) => {
      const order = current.data.orders.find((item) => item.id === id)
      if (!order || action === 'advance' && order.status >= 3 || action === 'cancel' && order.status >= 2 || action === 'return' && order.status !== 3) return current
      const status = action === 'advance' ? order.status + 1 : action === 'cancel' ? 4 : action === 'return' ? 5 : order.status
      const payment = action === 'advance' || action === 'cancel' || action === 'return' ? order.payment : action
      const label = action === 'advance' ? stages[status].label : action === 'cancel' ? 'Đã hủy' : action === 'return' ? 'Đã nhận hàng trả' : action
      const stockDelta = action === 'return' ? order.quantity : action === 'advance' && status === 3 ? -order.quantity : 0
      const catalog = stockDelta && order.sku
        ? { ...current.catalog, items: current.catalog.items.map((item) => item.sku === order.sku ? { ...item, stock: item.stock + stockDelta } : item) }
        : current.catalog
      return {
        catalog,
        data: {
          orders: current.data.orders.map((item) => item.id === id ? { ...item, status, payment } : item),
          activity: [{ id, status, date, action: label, actor: activeStaff.name }, ...current.data.activity].slice(0, 250),
        },
      }
    })
  }

  return (
    <div className={`ja-admin ${location.pathname === '/admin' ? 'ja-admin-overview' : location.pathname === '/admin/don-hang' ? 'ja-admin-orders' : ''} ${motionEnabled ? 'ja-motion-enabled' : ''}`}>
      <div className="ja-scroll-progress" ref={scrollProgressRef} aria-hidden="true" />
      <aside className="ja-sidebar">
        <Link to="/admin" className="ja-brand">JATech <span>Admin</span></Link>
        <nav aria-label="Quản trị JATech">
          <NavLink to="/admin" end><ChartNoAxesCombined size={20} aria-hidden="true" /> Tổng quan</NavLink>
          {modules.filter(({ path }) => allowed(path)).map(({ path, label }) => (
            <NavLink key={path} to={'/admin/' + path}>{path === 'don-hang' ? <ShoppingCart size={18} aria-hidden="true" /> : <Boxes size={18} aria-hidden="true" />}{label}</NavLink>
          ))}
        </nav>
        <Link to="/" className="ja-store-link"><ArrowLeft size={17} aria-hidden="true" /> Về cửa hàng</Link>
      </aside>
      <main className="ja-workspace">
        <div className="ja-demo"><span>Dữ liệu minh họa</span> {storageError || 'Thay đổi được lưu trên trình duyệt này.'}
          <label className="ja-demo-profile">Thử vai trò <select value={activeStaff.id} onChange={(event) => setStaffId(event.target.value)}>
            {catalog.staff.filter(({ active }) => active).map((member) => <option key={member.id} value={member.id}>{member.name} · {member.role}</option>)}
          </select></label>
          <button className="ja-motion-toggle" type="button" aria-pressed={motionEnabled} onClick={() => setMotionEnabled((enabled) => !enabled)}>
            <span aria-hidden="true" />{motionEnabled ? 'Tắt hiệu ứng' : 'Bật hiệu ứng'}
          </button>
        </div>
        <div className="ja-view" ref={viewRef} key={location.pathname}>
        <Routes>
          <Route index element={<Overview orders={data.orders} stockCount={stock.length} />} />
          <Route path="san-pham" element={allowed('san-pham') ? <ProductsAdmin catalog={catalog} change={changeCatalog} /> : <Navigate to="/admin" replace />} />
          <Route path="danh-muc" element={allowed('danh-muc') ? <CategoriesAdmin catalog={catalog} change={changeCatalog} /> : <Navigate to="/admin" replace />} />
          <Route path="nhap-du-lieu" element={allowed('nhap-du-lieu') ? <ImportAdmin catalog={catalog} change={changeCatalog} reserved={reserved} /> : <Navigate to="/admin" replace />} />
          <Route path="kho-hang" element={allowed('kho-hang') ? <InventoryAdmin catalog={catalog} change={changeCatalog} reserved={reserved} /> : <Navigate to="/admin" replace />} />
          <Route path="don-hang" element={allowed('don-hang') ? <Orders data={data} stock={stock} items={catalog.items} update={updateOrder} create={createOrder} /> : <Navigate to="/admin" replace />} />
          <Route path="khach-hang" element={allowed('khach-hang') ? <Customers orders={data.orders} /> : <Navigate to="/admin" replace />} />
          <Route path="bao-hanh" element={allowed('bao-hanh') ? <SupportAdmin key="warranty" {...operationsProps} orders={supportOrders} appointment={false} /> : <Navigate to="/admin" replace />} />
          <Route path="dich-vu" element={allowed('dich-vu') ? <SupportAdmin key="service" {...operationsProps} orders={supportOrders} appointment /> : <Navigate to="/admin" replace />} />
          <Route path="cau-hinh" element={allowed('cau-hinh') ? <BuildsAdmin {...operationsProps} /> : <Navigate to="/admin" replace />} />
          <Route path="khuyen-mai" element={allowed('khuyen-mai') ? <CampaignsAdmin {...operationsProps} /> : <Navigate to="/admin" replace />} />
          <Route path="noi-dung" element={allowed('noi-dung') ? <ContentAdmin {...operationsProps} /> : <Navigate to="/admin" replace />} />
          <Route path="bao-cao" element={allowed('bao-cao') ? <ReportsAdmin operations={operations} lowStock={stock.length} orders={data.orders.map((order) => ({ date: order.date, status: order.status, amount: orderTotal(order) }))} /> : <Navigate to="/admin" replace />} />
          <Route path="nhan-vien" element={allowed('nhan-vien') ? <StaffAdmin catalog={catalog} change={changeCatalog} activeId={activeStaff.id} /> : <Navigate to="/admin" replace />} />
          <Route path="nhat-ky" element={allowed('nhat-ky') ? <AdminLog catalog={catalog} activity={data.activity} /> : <Navigate to="/admin" replace />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
        </div>
      </main>
    </div>
  )
}

function AdminLog({ catalog, activity }: { catalog: Catalog; activity: Activity[] }) {
  const rows = [
    ...catalog.history,
    ...activity.map((entry, index) => ({ id: entry.id + '-' + index, date: entry.date, action: [entry.id, entry.action ?? stages[entry.status]?.label, entry.actor].filter(Boolean).join(' · ') })),
  ].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <>
      <div className="ja-page-heading"><h1>Nhật ký vận hành</h1></div>
      <section className="ja-panel">
        {rows.length ? <ul className="ja-activity">{rows.map((row) => <li key={row.id}>{row.action}<small>{dateTimeLabel.format(new Date(row.date))}</small></li>)}</ul> : <p className="ja-empty">Chưa có thao tác nào được ghi lại.</p>}
      </section>
    </>
  )
}
