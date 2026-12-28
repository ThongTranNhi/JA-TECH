import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  adminApi,
  type AdminBannerDto,
  type AdminRoleDto,
  type AdminUserDto,
  type AuditLogDto,
  type BannerPosition,
} from '../../lib/adminApi'
import { ApiError } from '../../lib/apiClient'

function toIsoOrNull(localDateTime: string): string | null {
  if (!localDateTime.trim()) return null
  const d = new Date(localDateTime)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

function toLocalDateTimeInput(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const offsetMs = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16)
}

export function AdminBannersView() {
  const [banners, setBanners] = useState<AdminBannerDto[]>([])
  const [positionFilter, setPositionFilter] = useState<'' | BannerPosition>('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [errMsg, setErrMsg] = useState<string | null>(null)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [storageKey, setStorageKey] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [position, setPosition] = useState<BannerPosition>('HOME_HERO')
  const [sortOrder, setSortOrder] = useState(0)
  const [isActive, setIsActive] = useState(true)
  const [startsAt, setStartsAt] = useState('')
  const [endsAt, setEndsAt] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setErrMsg(null)
    try {
      const res = await adminApi.listBanners({
        page: 1,
        pageSize: 50,
        position: positionFilter || undefined,
      })
      setBanners(res.data)
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Không thể tải danh sách banner.')
    } finally {
      setLoading(false)
    }
  }, [positionFilter])

  useEffect(() => {
    void load()
  }, [load])

  function openCreate() {
    setEditingId(null)
    setTitle(''); setSubtitle(''); setStorageKey(''); setPreviewUrl(''); setLinkUrl('')
    setPosition('HOME_HERO'); setSortOrder(0); setIsActive(true); setStartsAt(''); setEndsAt('')
    setShowForm(true); setMsg(null); setErrMsg(null)
  }

  function openEdit(b: AdminBannerDto) {
    setEditingId(b.id)
    setTitle(b.title); setSubtitle(b.subtitle ?? ''); setStorageKey(b.storageKey)
    setPreviewUrl(b.imageUrl ?? ''); setLinkUrl(b.linkUrl ?? ''); setPosition(b.position)
    setSortOrder(b.sortOrder); setIsActive(b.isActive)
    setStartsAt(toLocalDateTimeInput(b.startsAt)); setEndsAt(toLocalDateTimeInput(b.endsAt))
    setShowForm(true); setMsg(null); setErrMsg(null)
  }

  async function handleUpload(files: FileList | null) {
    if (!files || !files[0] || uploading) return
    setUploading(true); setErrMsg(null)
    try {
      const res = await adminApi.uploadImage(files[0])
      setStorageKey(res.storageKey)
      setPreviewUrl(res.urls.banner || res.urls.large)
      setMsg('Đã tải ảnh banner WebP lên thành công.')
    } catch (err) {
      if (err instanceof ApiError && err.status === 503) {
        setErrMsg(`Máy chủ bận, thử lại sau ${err.retryAfterSeconds ?? 2} giây.`)
      } else {
        setErrMsg(err instanceof ApiError ? err.message : 'Không thể tải ảnh banner.')
      }
    } finally {
      setUploading(false)
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    if (saving || !storageKey.trim()) {
      if (!storageKey.trim()) setErrMsg('Vui lòng upload ảnh banner trước khi lưu.')
      return
    }
    setSaving(true); setErrMsg(null); setMsg(null)
    const body = {
      title: title.trim(),
      subtitle: subtitle.trim() || null,
      storageKey: storageKey.trim(),
      linkUrl: linkUrl.trim() || null,
      position,
      sortOrder,
      isActive,
      startsAt: toIsoOrNull(startsAt),
      endsAt: toIsoOrNull(endsAt),
    }
    try {
      if (editingId) {
        await adminApi.updateBanner(editingId, body)
        setMsg('Đã cập nhật banner.')
      } else {
        await adminApi.createBanner(body)
        setMsg('Đã tạo banner mới.')
      }
      setShowForm(false)
      await load()
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Không thể lưu banner.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="ja-page-heading">
        <h1>Banner trang chủ ({banners.length})</h1>
        <button type="button" className="ja-button ja-primary" onClick={openCreate}>
          Thêm banner
        </button>
      </div>

      {msg && <p className="ja-admin-message" role="status">{msg}</p>}
      {errMsg && <p className="ja-admin-message" role="alert">{errMsg}</p>}

      {showForm && (
        <form className="ja-panel ja-editor" onSubmit={(e) => void handleSave(e)}>
          <h2>{editingId ? 'Sửa banner' : 'Tạo banner mới'}</h2>
          <label>Tiêu đề *<input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label>Phụ đề<input maxLength={300} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} /></label>
          <label>Vị trí
            <select value={position} onChange={(e) => setPosition(e.target.value as BannerPosition)}>
              <option value="HOME_HERO">HOME_HERO</option>
              <option value="HOME_PROMO">HOME_PROMO</option>
            </select>
          </label>
          <label>Đường dẫn khi bấm<input maxLength={500} value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="/uu-dai hoặc https://..." /></label>
          <label>Thứ tự<input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value) || 0)} /></label>
          <label>Bắt đầu<input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} /></label>
          <label>Kết thúc<input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} /></label>
          <label className="ja-check"><input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Đang kích hoạt</label>
          <label>
            Upload ảnh banner (JPEG/PNG/WebP ≤ 5 MB)
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(e) => void handleUpload(e.target.files)} />
          </label>
          {previewUrl && <img src={previewUrl} alt={title || 'Banner preview'} className="max-h-36 rounded border object-cover" />}
          {storageKey && <p className="font-mono text-xs text-jt-slate">storageKey: {storageKey}</p>}
          <div className="ja-editor-actions">
            <button type="submit" className="ja-button ja-primary" disabled={saving || uploading}>{saving ? 'Đang lưu...' : 'Lưu banner'}</button>
            <button type="button" className="ja-button" onClick={() => setShowForm(false)}>Đóng</button>
          </div>
        </form>
      )}

      <section className="ja-panel">
        <div className="ja-filters" style={{ paddingTop: 14 }}>
          <select value={positionFilter} onChange={(e) => setPositionFilter(e.target.value as '' | BannerPosition)}>
            <option value="">Tất cả vị trí</option>
            <option value="HOME_HERO">HOME_HERO</option>
            <option value="HOME_PROMO">HOME_PROMO</option>
          </select>
        </div>
        <div className="ja-table-scroll">
          <table className="ja-table">
            <thead>
              <tr>
                <th>Tiêu đề</th>
                <th>Vị trí</th>
                <th>Trạng thái</th>
                <th>Thứ tự</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {banners.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.title}</strong></td>
                  <td className="font-mono">{b.position}</td>
                  <td>{b.isActive ? 'Hiển thị' : 'Ẩn'}</td>
                  <td>{b.sortOrder}</td>
                  <td>
                    <div className="flex gap-1.5">
                      <button type="button" className="ja-button" onClick={() => openEdit(b)}>Sửa</button>
                      <button
                        type="button"
                        className="ja-button"
                        onClick={() => {
                          if (window.confirm(`Xóa banner "${b.title}"?`)) {
                            void adminApi.deleteBanner(b.id).then(load).catch((e) => setErrMsg(e.message))
                          }
                        }}
                      >
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && banners.length === 0 && (
                <tr><td colSpan={5} className="ja-empty">Chưa có banner nào.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

export function AdminUsersView() {
  const [users, setUsers] = useState<AdminUserDto[]>([])
  const [roles, setRoles] = useState<AdminRoleDto[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [errMsg, setErrMsg] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true); setErrMsg(null)
    try {
      const [u, r] = await Promise.all([adminApi.listUsers(page, 20), adminApi.listRoles()])
      setUsers(u.data)
      setTotalPages(Math.max(1, u.meta.totalPages))
      setRoles(r)
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Không thể tải danh sách tài khoản.')
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => {
    void load()
  }, [load])

  async function toggleActive(u: AdminUserDto) {
    if (busyId) return
    setBusyId(u.id); setErrMsg(null); setMsg(null)
    try {
      const updated = await adminApi.updateUserStatus(u.id, !u.isActive)
      setUsers((prev) => prev.map((x) => (x.id === u.id ? updated : x)))
      setMsg(`Đã ${updated.isActive ? 'kích hoạt' : 'khóa'} tài khoản ${updated.email}.`)
    } catch (err) {
      setErrMsg(err instanceof ApiError ? `${err.code}: ${err.message}` : 'Không thể cập nhật trạng thái.')
    } finally {
      setBusyId(null)
    }
  }

  async function changeRole(u: AdminUserDto, roleId: string) {
    if (busyId || roleId === u.roleId) return
    setBusyId(u.id); setErrMsg(null); setMsg(null)
    try {
      const updated = await adminApi.updateUserRole(u.id, roleId)
      setUsers((prev) => prev.map((x) => (x.id === u.id ? updated : x)))
      setMsg(`Đã đổi vai trò của ${updated.email} thành ${updated.role.code}.`)
    } catch (err) {
      setErrMsg(err instanceof ApiError ? `${err.code}: ${err.message}` : 'Không thể đổi vai trò.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <div className="ja-page-heading">
        <h1>Khách hàng &amp; Nhân sự (ADMIN)</h1>
        <button type="button" className="ja-button" onClick={() => void load()} disabled={loading}>Làm mới</button>
      </div>
      {msg && <p className="ja-admin-message" role="status">{msg}</p>}
      {errMsg && <p className="ja-admin-message" role="alert">{errMsg}</p>}

      <section className="ja-panel">
        <div className="ja-table-scroll">
          <table className="ja-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Họ tên</th>
                <th>Email</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="font-mono">{u.id}</td>
                  <td>{u.fullName}</td>
                  <td>{u.email}</td>
                  <td>
                    <select
                      aria-label={`Vai trò của ${u.email}`}
                      disabled={busyId === u.id}
                      value={u.roleId}
                      onChange={(e) => void changeRole(u, e.target.value)}
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>{r.code} ({r.name})</option>
                      ))}
                    </select>
                  </td>
                  <td>{u.isActive ? 'Hoạt động' : 'Đã khóa'}</td>
                  <td>
                    <button
                      type="button"
                      className="ja-button"
                      disabled={busyId === u.id}
                      onClick={() => void toggleActive(u)}
                    >
                      {u.isActive ? 'Khóa tài khoản' : 'Mở khóa'}
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && users.length === 0 && (
                <tr><td colSpan={6} className="ja-empty">Không có tài khoản nào.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 p-4">
            <button type="button" className="ja-button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Trang trước</button>
            <span className="text-xs font-semibold">Trang {page} / {totalPages}</span>
            <button type="button" className="ja-button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Trang sau</button>
          </div>
        )}
      </section>
    </>
  )
}

export function AdminAuditLogsView() {
  const [logs, setLogs] = useState<AuditLogDto[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [actorId, setActorId] = useState('')
  const [action, setAction] = useState('')
  const [entityType, setEntityType] = useState('')
  const [entityId, setEntityId] = useState('')
  const [loading, setLoading] = useState(true)
  const [errMsg, setErrMsg] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true); setErrMsg(null)
    try {
      const res = await adminApi.listAuditLogs({
        page,
        pageSize: 20,
        actorId: actorId.trim() || undefined,
        action: action.trim() || undefined,
        entityType: entityType.trim() || undefined,
        entityId: entityId.trim() || undefined,
      })
      setLogs(res.data)
      setTotalPages(Math.max(1, res.meta.totalPages))
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Không thể tải nhật ký hệ thống.')
    } finally {
      setLoading(false)
    }
  }, [page, actorId, action, entityType, entityId])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <>
      <div className="ja-page-heading">
        <h1>Nhật ký hệ thống (ADMIN)</h1>
        <button type="button" className="ja-button" onClick={() => void load()} disabled={loading}>Làm mới</button>
      </div>
      {errMsg && <p className="ja-admin-message" role="alert">{errMsg}</p>}

      <section className="ja-panel">
        <div className="ja-filters" style={{ paddingTop: 14 }}>
          <input className="ja-button" placeholder="Actor ID" value={actorId} onChange={(e) => { setActorId(e.target.value); setPage(1) }} />
          <input className="ja-button" placeholder="Action" value={action} onChange={(e) => { setAction(e.target.value); setPage(1) }} />
          <input className="ja-button" placeholder="Entity Type" value={entityType} onChange={(e) => { setEntityType(e.target.value); setPage(1) }} />
          <input className="ja-button" placeholder="Entity ID" value={entityId} onChange={(e) => { setEntityId(e.target.value); setPage(1) }} />
        </div>
        <ul className="ja-activity">
          {logs.map((row) => (
            <li key={row.id}>
              <span>
                <strong className="font-mono">{row.action}</strong> · {row.entityType}
                {row.entityId ? `#${row.entityId}` : ''} · Actor: {row.actorId ?? 'system'}
              </span>
              <small>{new Date(row.createdAt).toLocaleString('vi-VN')}</small>
            </li>
          ))}
          {!loading && logs.length === 0 && <li className="ja-empty">Không có nhật ký phù hợp.</li>}
        </ul>
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 p-4">
            <button type="button" className="ja-button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Trang trước</button>
            <span className="text-xs font-semibold">Trang {page} / {totalPages}</span>
            <button type="button" className="ja-button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Trang sau</button>
          </div>
        )}
      </section>
    </>
  )
}
