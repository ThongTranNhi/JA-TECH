import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { formatVnd } from '../../utils/format'
import { importCatalog, roles, safeImage, type Catalog, type Item, type Role } from './catalog'

export type ChangeCatalog = (update: (current: Catalog) => Catalog, message: string) => void

const emptyItem: Item = { sku: '', name: '', brand: '', category: '', price: 0, stock: 0, image: '', description: '', specs: '', active: true }

export function ProductsAdmin({ catalog, change }: { catalog: Catalog; change: ChangeCatalog }) {
  const [draft, setDraft] = useState<Item | null>(null)
  const [originalSku, setOriginalSku] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [limit, setLimit] = useState(20)
  const [message, setMessage] = useState('')
  const matching = catalog.items.filter((item) => (!category || item.category === category) && (item.name + ' ' + item.sku + ' ' + item.brand).toLowerCase().includes(query.trim().toLowerCase()))

  function edit(item: Item) {
    setDraft(item)
    setOriginalSku(item.sku)
    setMessage('')
  }

  function save(event: FormEvent) {
    event.preventDefault()
    if (!draft) return
    const item = { ...draft, sku: draft.sku.trim(), name: draft.name.trim(), image: safeImage(draft.image.trim()) }
    if (!item.sku || !item.name || !item.image || !Number.isSafeInteger(item.price) || item.price < 0) {
      setMessage('Kiểm tra SKU, tên, giá và đường dẫn ảnh.'); return
    }
    if (!originalSku && catalog.items.some(({ sku }) => sku.toLowerCase() === item.sku.toLowerCase())) {
      setMessage('SKU này đã tồn tại.'); return
    }
    change((current) => ({
      ...current, items: originalSku ? current.items.map((old) => old.sku === originalSku ? item : old) : [item, ...current.items],
    }), (originalSku ? 'Cập nhật sản phẩm ' : 'Thêm sản phẩm ') + item.sku)
    setDraft(null)
    setMessage('Đã lưu ' + item.sku + '.')
  }

  return (
    <>
      <div className="ja-page-heading"><h1>Sản phẩm</h1><button className="ja-button ja-primary" onClick={() => { edit(emptyItem); setDraft({ ...emptyItem, category: catalog.categories[0] ?? '' }) }}>Thêm sản phẩm</button></div>
      {message && <p className="ja-admin-message" role="status">{message}</p>}
      {draft && (
        <form className="ja-panel ja-editor" onSubmit={save}>
          <h2>{originalSku ? 'Chỉnh sửa SKU ' + originalSku : 'Tạo SKU'}</h2>
          <label>SKU<input required value={draft.sku} readOnly={Boolean(originalSku)} onChange={(event) => setDraft({ ...draft, sku: event.target.value })} /></label>
          <label>Tên sản phẩm<input required value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
          <label>Thương hiệu<input value={draft.brand} onChange={(event) => setDraft({ ...draft, brand: event.target.value })} /></label>
          <label>Danh mục<select required value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>{catalog.categories.map((name) => <option key={name}>{name}</option>)}</select></label>
          <label>Giá bán (đ)<input required type="number" min="0" step="1" value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.valueAsNumber })} /></label>
          <label>Đường dẫn ảnh<input required value={draft.image} placeholder="/images/… hoặc https://…" onChange={(event) => setDraft({ ...draft, image: event.target.value })} /></label>
          <label>Mô tả<textarea rows={3} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
          <label>Thông số<textarea rows={3} value={draft.specs} onChange={(event) => setDraft({ ...draft, specs: event.target.value })} /></label>
          <label className="ja-check"><input type="checkbox" checked={draft.active} onChange={(event) => setDraft({ ...draft, active: event.target.checked })} /> Hiển thị trong danh mục admin</label>
          <div className="ja-editor-actions"><button className="ja-button ja-primary">Lưu sản phẩm</button><button type="button" className="ja-button" onClick={() => setDraft(null)}>Đóng</button></div>
        </form>
      )}
      <section className="ja-panel">
        <div className="ja-panel-heading"><h2>{matching.length} SKU</h2><Link className="ja-text-link" to="/admin/nhap-du-lieu">Nhập dữ liệu</Link></div>
        <div className="ja-filters">
          <input className="ja-button" type="search" aria-label="Tìm sản phẩm" placeholder="Tên, thương hiệu hoặc SKU" value={query} onChange={(event) => { setQuery(event.target.value); setLimit(20) }} />
          <select aria-label="Danh mục sản phẩm" value={category} onChange={(event) => { setCategory(event.target.value); setLimit(20) }}>
            <option value="">Tất cả danh mục</option>{catalog.categories.map((name) => <option key={name}>{name}</option>)}
          </select>
        </div>
        <div className="ja-table-scroll" tabIndex={0} role="region" aria-label="Bảng sản phẩm">
          <table className="ja-table">
            <thead><tr><th>SKU</th><th>Sản phẩm</th><th>Danh mục</th><th>Giá bán</th><th>Hiển thị</th><th>Thao tác</th></tr></thead>
            <tbody>{matching.slice(0, limit).map((item) => (
              <tr key={item.sku}>
                <td>{item.sku}</td><td className="ja-item-name">{item.image && <img src={item.image} alt="" loading="lazy" />}<span>{item.name}<small>{item.brand}</small></span></td>
                <td>{item.category}</td><td>{formatVnd(item.price)}</td><td>{item.active ? 'Hiện' : 'Ẩn'}</td>
                <td><button className="ja-text-link" onClick={() => edit(item)}>Chỉnh sửa</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        {!matching.length && <p className="ja-empty">Không có sản phẩm phù hợp.</p>}
        {matching.length > limit && <button className="ja-button ja-more" onClick={() => setLimit(limit + 20)}>Xem thêm</button>}
      </section>
    </>
  )
}

export function ImportAdmin({ catalog, change, reserved }: { catalog: Catalog; change: ChangeCatalog; reserved: Map<string, number> }) {
  const [file, setFile] = useState<File>()
  const [preview, setPreview] = useState<ReturnType<typeof importCatalog>>()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function read() {
    if (!file || file.size > 10_000_000 || !/\.(csv|json)$/i.test(file.name)) {
      setMessage('Chọn tệp CSV hoặc JSON dưới 10 MB.'); return
    }
    setPreview(undefined); setMessage(''); setBusy(true)
    try {
      const result = importCatalog(await file.text(), /\.json$/i.test(file.name), catalog.items)
      result.items.forEach((item) => {
        const held = reserved.get(item.sku) ?? 0
        if (item.stock < held) result.errors.push(item.sku + ': tồn kho thấp hơn ' + held + ' sản phẩm đang giữ.')
      })
      setPreview(result)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không đọc được tệp.')
    } finally {
      setBusy(false)
    }
  }

  function apply() {
    if (!preview?.items.length || preview.errors.length) return
    const incoming = preview.items
    change((current) => {
      const items = new Map(current.items.map((item) => [item.sku.toLowerCase(), item]))
      incoming.forEach((item) => items.set(item.sku.toLowerCase(), item))
      return { ...current, items: [...items.values()], categories: [...new Set([...current.categories, ...incoming.map(({ category }) => category)])] }
    }, 'Nhập dữ liệu cho ' + incoming.length + ' SKU')
    setPreview(undefined)
    setMessage('Đã nhập ' + incoming.length + ' SKU.')
  }

  return (
    <>
      <div className="ja-page-heading"><h1>Nhập dữ liệu</h1></div>
      <div className="ja-panel ja-editor">
        <p className="ja-span">Dùng tệp danh mục bàn giao hoặc CSV với cột sku, name, category, price, image. Cột stock dùng để cập nhật tồn kho.</p>
        <label>Tệp sản phẩm<input type="file" accept=".csv,.json" disabled={busy} onChange={(event) => { setFile(event.target.files?.[0]); setPreview(undefined); setMessage('') }} /></label>
        <div className="ja-editor-actions"><button className="ja-button" disabled={!file || busy} onClick={read}>{busy ? 'Đang đọc…' : 'Xem trước'}</button></div>
        {message && <p role="status" className="ja-span">{message}</p>}
        {preview && <div className="ja-span">
          <h2>{preview.items.length - preview.updates} SKU mới · {preview.updates} cập nhật</h2>
          {preview.errors.length > 0 && <ul className="ja-import-list" role="alert">{preview.errors.map((error, index) => <li key={index}>{error}</li>)}</ul>}
          <ul className="ja-import-list">{preview.items.slice(0, 10).map((item) => <li key={item.sku}>{item.sku} · {item.name} · {formatVnd(item.price)}</li>)}</ul>
          <button className="ja-button ja-primary" disabled={!preview.items.length || Boolean(preview.errors.length)} onClick={apply}>Xác nhận nhập</button>
        </div>}
      </div>
    </>
  )
}

export function CategoriesAdmin({ catalog, change }: { catalog: Catalog; change: ChangeCatalog }) {
  const [value, setValue] = useState('')
  const [editing, setEditing] = useState('')
  const [error, setError] = useState('')
  function save(event: FormEvent) {
    event.preventDefault()
    const name = value.trim()
    if (!name || catalog.categories.some((old) => old !== editing && old.toLowerCase() === name.toLowerCase())) {
      setError('Nhập tên danh mục chưa được sử dụng.'); return
    }
    change((current) => ({
      ...current,
      categories: editing ? current.categories.map((old) => old === editing ? name : old) : [...current.categories, name],
      items: editing ? current.items.map((item) => item.category === editing ? { ...item, category: name } : item) : current.items,
    }), (editing ? 'Đổi tên danh mục thành ' : 'Tạo danh mục ') + name)
    setEditing(''); setValue(''); setError('')
  }
  return (
    <>
      <div className="ja-page-heading"><h1>Danh mục</h1></div>
      <form className="ja-panel ja-editor" onSubmit={save}>
        <label>{editing ? 'Đổi tên ' + editing : 'Tên danh mục mới'}<input required value={value} onChange={(event) => setValue(event.target.value)} /></label>
        <div className="ja-editor-actions"><button className="ja-button ja-primary">{editing ? 'Lưu tên' : 'Thêm danh mục'}</button>{editing && <button type="button" className="ja-button" onClick={() => { setValue(''); setEditing(''); setError('') }}>Hủy chỉnh sửa</button>}</div>
        {error && <p role="alert">{error}</p>}
      </form>
      <ul className="ja-panel ja-stock">{catalog.categories.map((name) => <li key={name}><span><strong>{name}</strong><small>{catalog.items.filter((item) => item.category === name).length} SKU</small></span><button className="ja-text-link" onClick={() => { setEditing(name); setValue(name) }}>Đổi tên</button></li>)}</ul>
    </>
  )
}

export function InventoryAdmin({ catalog, change, reserved }: { catalog: Catalog; change: ChangeCatalog; reserved: Map<string, number> }) {
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [sku, setSku] = useState('')
  const [quantity, setQuantity] = useState(0)
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState('')
  const [limit, setLimit] = useState(20)
  const low = params.get('loc') === 'sap-het'
  const list = catalog.items.filter((item) => (!low || item.active && item.stock - (reserved.get(item.sku) ?? 0) <= 5) && (item.sku + ' ' + item.name).toLowerCase().includes(query.trim().toLowerCase()))

  function save(event: FormEvent) {
    event.preventDefault()
    const old = catalog.items.find((item) => item.sku === sku)
    if (!old || !Number.isSafeInteger(quantity) || quantity < 0 || !reason.trim()) return
    if (quantity < (reserved.get(sku) ?? 0)) {
      setMessage('Tồn kho mới phải đủ cho số lượng đang giữ.'); return
    }
    change((current) => ({ ...current, items: current.items.map((item) => item.sku === sku ? { ...item, stock: quantity } : item) }), 'Kho ' + sku + ': ' + old.stock + ' → ' + quantity + ' · ' + reason.trim())
    setMessage('Đã cập nhật tồn kho ' + sku + '.')
    setSku(''); setReason('')
  }

  return (
    <>
      <div className="ja-page-heading"><h1>Kho hàng</h1><Link className="ja-text-link" to="/admin/nhat-ky">Xem lịch sử</Link></div>
      {message && <p className="ja-admin-message" role="status">{message}</p>}
      {sku && <form className="ja-panel ja-editor" onSubmit={save}>
        <h2>Điều chỉnh {sku}</h2>
        <label>Tồn kho mới<input required min={reserved.get(sku) ?? 0} step="1" type="number" value={quantity} onChange={(event) => setQuantity(event.target.valueAsNumber)} /></label>
        <label>Lý do<input required value={reason} onChange={(event) => setReason(event.target.value)} /></label>
        <div className="ja-editor-actions"><button className="ja-button ja-primary">Lưu tồn kho</button><button type="button" className="ja-button" onClick={() => setSku('')}>Đóng</button></div>
      </form>}
      <div className="ja-panel">
        <div className="ja-panel-heading"><h2>{list.length} SKU</h2></div>
        <div className="ja-filters"><input className="ja-button" aria-label="Tìm SKU trong kho" type="search" value={query} placeholder="Tên hoặc SKU" onChange={(event) => { setQuery(event.target.value); setLimit(20) }} /><label className="ja-check"><input type="checkbox" checked={low} onChange={(event) => { setParams(event.target.checked ? { loc: 'sap-het' } : {}, { replace: true }); setLimit(20) }} /> Hết hoặc còn tối đa 5</label></div>
        <div className="ja-table-scroll" tabIndex={0} role="region" aria-label="Bảng tồn kho"><table className="ja-table">
          <thead><tr><th>SKU</th><th>Sản phẩm</th><th>Tồn kho</th><th>Đang giữ</th><th>Có thể bán</th><th>Thao tác</th></tr></thead>
          <tbody>{list.slice(0, limit).map((item) => {
            const held = reserved.get(item.sku) ?? 0
            return <tr key={item.sku}><td>{item.sku}</td><td>{item.name}</td><td>{item.stock}</td><td>{held}</td><td>{item.stock - held}</td><td><button className="ja-text-link" onClick={() => { setSku(item.sku); setQuantity(item.stock); setMessage(''); setReason('') }}>Điều chỉnh</button></td></tr>
          })}</tbody>
        </table></div>
        {!list.length && <p className="ja-empty">Không có SKU phù hợp.</p>}
        {list.length > limit && <button className="ja-button ja-more" onClick={() => setLimit(limit + 20)}>Xem thêm</button>}
      </div>
    </>
  )
}

export function StaffAdmin({ catalog, change, activeId }: { catalog: Catalog; change: ChangeCatalog; activeId: string }) {
  const [name, setName] = useState('')
  const [role, setRole] = useState<Role>('Nội dung')
  return (
    <>
      <div className="ja-page-heading"><h1>Nhân viên</h1></div>
      <form className="ja-panel ja-editor" onSubmit={(event) => {
        event.preventDefault()
        if (!name.trim()) return
        const member = { id: crypto.randomUUID(), name: name.trim(), role, active: true }
        change((current) => ({ ...current, staff: [...current.staff, member] }), 'Thêm hồ sơ ' + member.name)
        setName('')
      }}>
        <label>Tên hồ sơ mẫu<input required value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label>Vai trò<select value={role} onChange={(event) => setRole(event.target.value as Role)}>{roles.map((value) => <option key={value}>{value}</option>)}</select></label>
        <div className="ja-editor-actions"><button className="ja-button ja-primary">Thêm nhân viên</button></div>
      </form>
      <div className="ja-panel ja-table-scroll" tabIndex={0} role="region" aria-label="Bảng nhân viên"><table className="ja-table">
        <thead><tr><th>Họ tên</th><th>Vai trò</th><th>Đang hoạt động</th></tr></thead>
        <tbody>{catalog.staff.map((member) => <tr key={member.id}><td>{member.name}</td>
          <td><select aria-label={'Vai trò ' + member.name} disabled={member.id === 'demo-admin' || member.id === activeId} value={member.role} onChange={(event) => {
            const role = event.target.value as Role
            change((current) => ({ ...current, staff: current.staff.map((item) => item.id === member.id ? { ...item, role } : item) }), 'Đổi vai trò của ' + member.name + ' thành ' + role)
          }}>{roles.map((value) => <option key={value}>{value}</option>)}</select></td>
          <td><input type="checkbox" aria-label={'Kích hoạt ' + member.name} disabled={member.id === 'demo-admin' || member.id === activeId} checked={member.active} onChange={(event) => {
            const active = event.target.checked
            change((current) => ({ ...current, staff: current.staff.map((item) => item.id === member.id ? { ...item, active } : item) }), (active ? 'Kích hoạt ' : 'Vô hiệu hóa ') + member.name)
          }} /></td>
        </tr>)}</tbody>
      </table></div>
    </>
  )
}
