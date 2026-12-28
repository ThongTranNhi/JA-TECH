import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { BUILD_PARTS, BUILD_SLOTS, checkBuildCompatibility, type BuildPreset, type BuildSlotId } from '../../data/buildPc'
import { PROMOTIONS, PROMOTION_GROUPS, type PromotionItem } from '../../data/promotions'
import { operationId, serviceStages, warrantyStages, type Operations, type Ticket, type Campaign, type Article } from '../../data/adminOperations'
import { formatVnd } from '../../utils/format'

export type ChangeOperations = (change: (data: Operations) => Operations, action: string) => boolean
type Props = { operations: Operations; change: ChangeOperations }
const text = (data: FormData, key: string) => String(data.get(key) ?? '').trim()
const stamp = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
const reportDay = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })

function EntryHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="ja-page-heading"><h1>{title}</h1>{children}</div>
}

export function SupportAdmin({ operations, change, appointment, orders }: Props & {
  appointment: boolean
  orders: { id: string; product: string }[]
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [selected, setSelected] = useState('')
  const [create, setCreate] = useState(false)
  const [message, setMessage] = useState('')
  const ticket = operations.tickets.find(({ id }) => id === selected)
  const visit = operations.appointments.find(({ id }) => id === selected)
  const stages = appointment ? serviceStages : warrantyStages
  const list = appointment
    ? operations.appointments.map((row) => ({ id: row.id, device: row.device, ref: row.location, date: row.date, status: row.status }))
    : operations.tickets.map((row) => ({ id: row.id, device: row.device, ref: row.serial, date: row.due, status: row.timeline.at(-1)?.stage ?? 0 }))
  const filtered = list.filter((row) => (filter === '' || row.status === Number(filter)) &&
    [row.id, row.device, row.ref].join(' ').toLowerCase().includes(query.trim().toLowerCase()))

  function createTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const orderId = text(form, 'order')
    const serial = text(form, 'serial').toUpperCase()
    const device = text(form, 'device') || orders.find(({ id }) => id === orderId)?.product || ''
    if (!serial || !device) { setMessage('Nhập serial và thiết bị hoặc chọn đơn hàng.'); return }
    if (operations.tickets.some((current) => current.serial === serial && current.timeline.at(-1)?.stage !== 3)) {
      setMessage('Serial này đã có phiếu đang xử lý.'); return
    }
    const id = operationId('BH')
    const entry: Ticket = { id, orderId, phone: text(form, 'phone').replace(/[\s.-]/g, ''), serial, device, due: text(form, 'due'), timeline: [{ stage: 0, at: new Date().toISOString(), note: text(form, 'note') }] }
    if (change((current) => ({ ...current, tickets: [entry, ...current.tickets] }), 'Tạo phiếu ' + id)) {
      setSelected(id); setCreate(false); setMessage('')
    }
  }

  return (
    <>
      <EntryHeading title="Bảo hành & dịch vụ">
        {appointment ? <Link className="ja-button ja-primary" to="/dich-vu-tan-nha#gui-yeu-cau">Mở biểu mẫu dịch vụ</Link>
          : <button className="ja-button ja-primary" onClick={() => { setCreate(!create); setMessage('') }}>{create ? 'Đóng biểu mẫu' : 'Tạo phiếu'}</button>}
      </EntryHeading>
      <nav className="ja-operation-tabs" aria-label="Bảo hành và dịch vụ">
        <Link to="/admin/bao-hanh" aria-current={!appointment ? 'page' : undefined}>Phiếu bảo hành</Link>
        <Link to="/admin/dich-vu" aria-current={appointment ? 'page' : undefined}>Lịch hỗ trợ tận nhà</Link>
      </nav>
      {message && <p className="ja-admin-message" role="status">{message}</p>}
      {!appointment && create && <form className="ja-panel ja-editor" onSubmit={createTicket}>
        <h2>Phiếu bảo hành mới</h2>
        <label>Đơn hàng<select name="order"><option value="">Tiếp nhận theo serial</option>{orders.map((order) => <option key={order.id} value={order.id}>{order.id} · {order.product}</option>)}</select></label>
        <label>Tên thiết bị<input name="device" placeholder="Điền khi tiếp nhận theo serial" maxLength={140} /></label>
        <label>Serial<input name="serial" required maxLength={80} /></label>
        <label>Số điện thoại mẫu để tra theo đơn<input name="phone" type="tel" maxLength={20} /></label>
        <label>Ngày hẹn trả<input name="due" type="date" /></label>
        <label className="ja-span">Tình trạng khi nhận<textarea name="note" rows={2} maxLength={600} /></label>
        <div className="ja-editor-actions"><button className="ja-button ja-primary">Lưu phiếu</button></div>
      </form>}
      <div className="ja-orders-grid">
        <section className="ja-panel">
          <div className="ja-panel-heading"><h2>{filtered.length} {appointment ? 'yêu cầu' : 'phiếu'}</h2></div>
          <div className="ja-filters">
            <input className="ja-button" type="search" aria-label="Tìm phiếu" placeholder={appointment ? 'Mã yêu cầu, thiết bị, khu vực' : 'Mã phiếu, thiết bị, serial'} value={query} onChange={(event) => setQuery(event.target.value)} />
            <select aria-label="Trạng thái" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="">Tất cả trạng thái</option>{stages.map((stage, index) => <option key={stage} value={index}>{stage}</option>)}</select>
          </div>
          {filtered.length ? <div className="ja-table-scroll" tabIndex={0} role="region" aria-label="Hồ sơ hỗ trợ">
            <table className="ja-table"><thead><tr><th>Mã</th><th>Thiết bị</th><th>{appointment ? 'Khu vực' : 'Serial'}</th><th>Trạng thái</th><th>Hẹn</th></tr></thead>
              <tbody>{filtered.map((row) => <tr key={row.id} className={selected === row.id ? 'ja-selected-row' : ''}><td><button className="ja-text-link" onClick={() => setSelected(row.id)}>{row.id}</button></td><td>{row.device}</td><td>{row.ref}</td><td><span className={'ja-status ja-status-' + row.status}>{stages[row.status]}</span></td><td>{row.date || 'Chưa hẹn'}</td></tr>)}</tbody>
            </table>
          </div> : <p className="ja-empty">{appointment ? 'Chưa có yêu cầu phù hợp. Yêu cầu demo gửi từ trang dịch vụ sẽ xuất hiện tại đây.' : 'Không có phiếu phù hợp.'}</p>}
        </section>
        <aside className="ja-panel">
          {!appointment && ticket ? <div key={ticket.id}>
            <div className="ja-panel-heading"><h2>Phiếu {ticket.id}</h2></div>
            <div className="ja-case"><strong>{ticket.device}</strong><p>Serial {ticket.serial}</p>{ticket.orderId && <Link className="ja-text-link" to={'/admin/don-hang?q=' + encodeURIComponent(ticket.orderId)}>{ticket.orderId}</Link>}</div>
            <ol className="ja-activity ja-case-timeline">{ticket.timeline.map((entry) => <li key={entry.at + entry.stage}><strong>{warrantyStages[entry.stage]}</strong><p>{entry.note}</p><small>{stamp.format(new Date(entry.at))}</small></li>)}</ol>
            <form key={ticket.id + ticket.timeline.length} className="ja-case ja-case-form" onSubmit={(event) => {
              event.preventDefault()
              const form = new FormData(event.currentTarget)
              const stage = Number(text(form, 'stage'))
              const due = text(form, 'due')
              const note = text(form, 'note')
              change((data) => ({ ...data, tickets: data.tickets.map((item) => item.id === ticket.id ? {
                ...item, due, timeline: [...item.timeline, { stage, note, at: new Date().toISOString() }],
              } : item) }), 'Cập nhật phiếu ' + ticket.id + ' · ' + warrantyStages[stage])
            }}>
              <label>Tiến độ<select name="stage" defaultValue={ticket.timeline.at(-1)?.stage ?? 0}>{warrantyStages.map((stage, index) => <option key={stage} value={index}>{stage}</option>)}</select></label>
              <label>Ngày hẹn trả<input type="date" name="due" defaultValue={ticket.due} /></label>
              <label>Ghi chú kỹ thuật<textarea name="note" rows={2} maxLength={600} /></label>
              <button className="ja-button ja-primary">Cập nhật tiến độ</button>
            </form>
          </div> : appointment && visit ? <div key={visit.id}>
            <div className="ja-panel-heading"><h2>Yêu cầu {visit.id}</h2></div>
            <div className="ja-case"><strong>{visit.name} · {visit.phone}</strong><p>{visit.category} · {visit.device}</p><p>{visit.location}</p><p>{visit.description}</p></div>
            <form className="ja-case ja-case-form" onSubmit={(event) => {
              event.preventDefault()
              const form = new FormData(event.currentTarget)
              const date = text(form, 'date')
              const status = Number(text(form, 'status'))
              if (status === 1 && !date) { setMessage('Chọn ngày giờ trước khi xác nhận lịch.'); return }
              if (change((data) => ({ ...data, appointments: data.appointments.map((item) => item.id === visit.id ? { ...item, date, status } : item) }), 'Cập nhật lịch ' + visit.id)) setMessage('Đã lưu trạng thái lịch.')
            }}>
              <label>Hẹn ngày giờ<input type="datetime-local" name="date" defaultValue={visit.date} /></label>
              <label>Trạng thái<select name="status" defaultValue={visit.status}>{serviceStages.map((stage, index) => <option key={stage} value={index}>{stage}</option>)}</select></label>
              <button className="ja-button ja-primary">Lưu lịch</button>
            </form>
          </div> : <p className="ja-empty">Chọn một hồ sơ để xem và cập nhật.</p>}
        </aside>
      </div>
    </>
  )
}

const purposes = {
  'office-study': 'Học tập và văn phòng',
  gaming: 'Gaming',
  creator: 'Đồ họa và sáng tạo',
}

const newPreset: BuildPreset = { id: '', label: '', purpose: 'gaming', budgetTier: '', description: '', parts: {} }

export function BuildsAdmin({ operations, change }: Props) {
  const [draft, setDraft] = useState<BuildPreset>()
  const chosen = draft ? Object.fromEntries(BUILD_SLOTS.flatMap(({ id }) => {
    const part = BUILD_PARTS.find((item) => item.id === draft.parts[id] && item.slot === id)
    return part ? [[id, part]] : []
  })) : {}
  const issues = checkBuildCompatibility(chosen)
  const missing = BUILD_SLOTS.some(({ id, required }) => required && !draft?.parts[id])

  function save(event: FormEvent) {
    event.preventDefault()
    if (!draft || !draft.label.trim() || !draft.budgetTier.trim() || !draft.description.trim() || missing || issues.some(({ level }) => level === 'error')) return
    const preset = { ...draft, id: draft.id || operationId('PC'), label: draft.label.trim() }
    if (change((data) => ({ ...data, presets: [preset, ...data.presets.filter(({ id }) => id !== preset.id)] }), 'Lưu cấu hình ' + preset.label)) setDraft(undefined)
  }

  return <>
    <EntryHeading title="Cấu hình Build PC"><button className="ja-button ja-primary" onClick={() => setDraft(newPreset)}>Thêm cấu hình</button></EntryHeading>
    {draft && <form className="ja-panel ja-editor" onSubmit={save}>
      <label>Tên cấu hình<input required value={draft.label} onChange={(event) => setDraft({ ...draft, label: event.target.value })} /></label>
      <label>Nhu cầu<select value={draft.purpose} onChange={(event) => setDraft({ ...draft, purpose: event.target.value as BuildPreset['purpose'] })}>{Object.entries(purposes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label>Mức ngân sách<input required value={draft.budgetTier} onChange={(event) => setDraft({ ...draft, budgetTier: event.target.value })} placeholder="Ví dụ: 18 – 25 triệu" /></label>
      <label>Mô tả<input required value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
      {BUILD_SLOTS.map(({ id, label, required }) => <label key={id}>{label}<select required={required} value={draft.parts[id] ?? ''} onChange={(event) => {
        const parts = { ...draft.parts }
        if (event.target.value) parts[id as BuildSlotId] = event.target.value
        else delete parts[id as BuildSlotId]
        setDraft({ ...draft, parts })
      }}><option value="">Chọn linh kiện</option>{BUILD_PARTS.filter((part) => part.slot === id).map((part) => <option key={part.id} value={part.id}>{part.name} · {formatVnd(part.price)}</option>)}</select></label>)}
      <div className="ja-span"><strong>Tạm tính {formatVnd(Object.values(chosen).reduce((total, part) => total + part.price, 0))}</strong>
        {issues.map((issue) => <p key={issue.title} className="ja-operation-warning">{issue.title} · {issue.detail}</p>)}
      </div>
      <div className="ja-editor-actions"><button className="ja-button ja-primary" disabled={missing || issues.some(({ level }) => level === 'error')}>Lưu cấu hình</button><button type="button" className="ja-button" onClick={() => setDraft(undefined)}>Đóng</button></div>
    </form>}
    <section className="ja-panel"><div className="ja-panel-heading"><h2>Cấu hình tạo từ admin</h2><Link className="ja-text-link" to="/build-pc">Xem trang Build PC</Link></div>
      {operations.presets.length ? <ul className="ja-stock">{operations.presets.map((preset) => <li key={preset.id}><span><strong>{preset.label}</strong><small>{purposes[preset.purpose]} · {preset.budgetTier}</small></span><div className="ja-editor-actions"><button className="ja-text-link" onClick={() => setDraft(preset)}>Sửa</button><button className="ja-text-link" onClick={() => { if (window.confirm('Gỡ cấu hình này khỏi Build PC?')) { change((data) => ({ ...data, presets: data.presets.filter(({ id }) => id !== preset.id) }), 'Gỡ cấu hình ' + preset.label); if (draft?.id === preset.id) setDraft(undefined) } }}>Gỡ</button></div></li>)}</ul> : <p className="ja-empty">Chưa có cấu hình bổ sung.</p>}
    </section>
  </>
}

export function CampaignsAdmin({ operations, change }: Props) {
  const [editing, setEditing] = useState<Campaign | null>()
  const [error, setError] = useState('')
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const title = text(data, 'title')
    const summary = text(data, 'summary')
    const start = text(data, 'start')
    const end = text(data, 'end')
    if (!title || !summary || !start || !end || end < start) { setError('Nhập nội dung và ngày kết thúc từ ngày bắt đầu trở đi.'); return }
    const group = text(data, 'group') as PromotionItem['group']
    const id = editing?.item.id ?? operationId('KM')
    const categoryReference = PROMOTIONS.find((promotion) => promotion.group === group)
    const item: PromotionItem = {
      id, group, title, summary,
      groupLabel: PROMOTION_GROUPS.find((entry) => entry.id === group)?.label ?? group,
      badge: text(data, 'badge') as PromotionItem['badge'],
      highlight: text(data, 'highlight'), period: start.split('-').reverse().join('/') + ' – ' + end.split('-').reverse().join('/'),
      image: categoryReference?.image ?? '/images/hero-jatech-centered.png',
      targetRoute: categoryReference?.targetRoute ?? '/tim-kiem', targetLabel: 'Khám phá sản phẩm',
      matchCategories: categoryReference?.matchCategories ?? [], highlights: [],
    }
    const campaign = { item, start, end, active: data.has('active') }
    if (change((current) => ({ ...current, campaigns: [campaign, ...current.campaigns.filter((entry) => entry.item.id !== id)] }), 'Lưu khuyến mãi ' + title)) { setEditing(undefined); setError('') }
  }
  return <>
    <EntryHeading title="Khuyến mãi"><button className="ja-button ja-primary" onClick={() => { setEditing(null); setError('') }}>Tạo chương trình</button></EntryHeading>
    {editing !== undefined && <form key={editing?.item.id ?? 'new'} className="ja-panel ja-editor" onSubmit={save}>
      <label>Tên chương trình<input required name="title" defaultValue={editing?.item.title} /></label>
      <label>Danh mục<select name="group" defaultValue={editing?.item.group ?? 'components'}>{PROMOTION_GROUPS.filter(({ id }) => id !== 'all').map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label>Loại ưu đãi<select name="badge" defaultValue={editing?.item.badge}>{['Giảm giá', 'Quà tặng', 'Combo ưu đãi', 'HSSV'].map((value) => <option key={value}>{value}</option>)}</select></label>
      <label>Điểm nổi bật<input required name="highlight" defaultValue={editing?.item.highlight} /></label>
      <label>Bắt đầu<input type="date" required name="start" defaultValue={editing?.start} /></label>
      <label>Kết thúc<input type="date" required name="end" defaultValue={editing?.end} /></label>
      <label className="ja-span">Nội dung<textarea required name="summary" rows={3} defaultValue={editing?.item.summary} /></label>
      <label className="ja-check"><input name="active" type="checkbox" defaultChecked={editing?.active ?? true} /> Hiển thị trong thời gian áp dụng</label>
      {error && <p className="ja-span" role="alert">{error}</p>}
      <div className="ja-editor-actions"><button className="ja-button ja-primary">Lưu chương trình</button><button type="button" className="ja-button" onClick={() => setEditing(undefined)}>Đóng</button></div>
    </form>}
    <section className="ja-panel"><div className="ja-panel-heading"><h2>Chương trình tạo từ admin</h2><Link className="ja-text-link" to="/uu-dai">Xem trang ưu đãi</Link></div>
      {operations.campaigns.length ? <ul className="ja-stock">{operations.campaigns.map((entry) => <li key={entry.item.id}><span><strong>{entry.item.title}</strong><small>{entry.item.period} · {entry.active ? 'Đã bật lịch' : 'Bản nháp'}</small></span><button className="ja-text-link" onClick={() => { setEditing(entry); setError('') }}>Chỉnh sửa</button></li>)}</ul> : <p className="ja-empty">Chưa có chương trình bổ sung.</p>}
    </section>
  </>
}

export function ContentAdmin({ operations, change }: Props) {
  const [editing, setEditing] = useState<Article | null>()
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const article: Article = { id: editing?.id ?? operationId('TIN'), title: text(form, 'title'), body: text(form, 'body'), published: form.has('published') }
    if (!article.title || !article.body) return
    if (change((data) => ({ ...data, articles: [article, ...data.articles.filter(({ id }) => id !== article.id)] }), (article.published ? 'Hiển thị bài ' : 'Lưu nháp bài ') + article.title)) setEditing(undefined)
  }
  return <>
    <EntryHeading title="Nội dung JATech"><button className="ja-button ja-primary" onClick={() => setEditing(null)}>Soạn bài</button></EntryHeading>
    {editing !== undefined && <form key={editing?.id ?? 'new'} className="ja-panel ja-editor" onSubmit={save}>
      <label className="ja-span">Tiêu đề<input name="title" required maxLength={160} defaultValue={editing?.title} /></label>
      <label className="ja-span">Nội dung<textarea name="body" required rows={8} maxLength={12000} defaultValue={editing?.body} /></label>
      <label className="ja-check"><input name="published" type="checkbox" defaultChecked={editing?.published} /> Hiển thị trên trang Tin tức</label>
      <div className="ja-editor-actions"><button className="ja-button ja-primary">Lưu bài</button><button type="button" className="ja-button" onClick={() => setEditing(undefined)}>Đóng</button></div>
    </form>}
    <section className="ja-panel"><div className="ja-panel-heading"><h2>Bài viết nội bộ</h2><Link className="ja-text-link" to="/tin-tuc">Xem trang tin tức</Link></div>
      {operations.articles.length ? <ul className="ja-stock">{operations.articles.map((article) => <li key={article.id}><span><strong>{article.title}</strong><small>{article.published ? 'Đang hiển thị' : 'Bản nháp'}</small></span><button className="ja-text-link" onClick={() => setEditing(article)}>Chỉnh sửa</button></li>)}</ul> : <p className="ja-empty">Chưa có bài viết.</p>}
    </section>
  </>
}

export function ReportsAdmin({ orders, lowStock, operations }: {
  orders: { date: string; status: number; amount: number }[]
  lowStock: number
  operations: Operations
}) {
  const [days, setDays] = useState(7)
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - days + 1)
  const summary = new Map<string, { issued: number; complete: number; returned: number; revenue: number }>()
  for (const order of orders) {
    if (new Date(order.date) < start) continue
    const date = reportDay.format(new Date(order.date))
    const row = summary.get(date) ?? { issued: 0, complete: 0, returned: 0, revenue: 0 }
    row.issued++
    if (order.status === 3) { row.complete++; row.revenue += order.amount }
    if (order.status === 5) row.returned++
    summary.set(date, row)
  }
  const rows = [...summary.entries()]
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const overdue = operations.tickets.filter(({ due, timeline }) => due && new Date(due + 'T00:00') < today && timeline.at(-1)?.stage !== 3).length

  function download() {
    const csv = ['Ngày,Đơn trong kỳ,Hoàn tất,Trả hàng,Doanh thu VND', ...rows.map(([date, row]) => [date, row.issued, row.complete, row.returned, row.revenue].join(','))].join('\r\n')
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'jatech-bao-cao-' + days + '-ngay.csv'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <>
    <EntryHeading title="Báo cáo vận hành"><div className="ja-editor-actions"><select aria-label="Kỳ báo cáo" value={days} onChange={(event) => setDays(Number(event.target.value))}><option value={7}>7 ngày qua</option><option value={30}>30 ngày qua</option></select><button className="ja-button ja-primary" onClick={download}>Xuất CSV</button></div></EntryHeading>
    <dl className="ja-kpis">
      <div><dt>Doanh thu đơn hoàn tất</dt><dd>{formatVnd(rows.reduce((sum, [, row]) => sum + row.revenue, 0))}</dd></div>
      <div><dt>SKU cần bổ sung</dt><dd>{lowStock}</dd></div>
      <div><dt>Phiếu bảo hành quá hẹn</dt><dd>{overdue}</dd></div>
      <div><dt>Yêu cầu chờ liên hệ</dt><dd>{operations.appointments.filter(({ status }) => status === 0).length}</dd></div>
    </dl>
    <section className="ja-panel">
      <div className="ja-panel-heading"><h2>Tổng hợp theo ngày đặt</h2></div>
      <div className="ja-table-scroll" role="region" tabIndex={0} aria-label="Bảng báo cáo"><table className="ja-table"><thead><tr><th>Ngày</th><th>Đơn trong kỳ</th><th>Hoàn tất</th><th>Trả hàng</th><th>Doanh thu</th></tr></thead>
        <tbody>{rows.map(([date, row]) => <tr key={date}><td>{date}</td><td>{row.issued}</td><td>{row.complete}</td><td>{row.returned}</td><td>{formatVnd(row.revenue)}</td></tr>)}</tbody>
      </table></div>
      {!rows.length && <p className="ja-empty">Chưa có dữ liệu cho khoảng thời gian này.</p>}
    </section>
  </>
}
