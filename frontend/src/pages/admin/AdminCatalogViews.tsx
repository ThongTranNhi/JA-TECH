import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  adminApi,
  type AdminBrandDto,
  type AdminCategoryDto,
  type AdminInventoryItemDto,
  type AdminInventoryLogDto,
  type AdminProductDto,
  type ManualInventoryReason,
  type ProductStatus,
  type SpecDataType,
  type SpecDefinitionDto,
} from '../../lib/adminApi'
import { ApiError } from '../../lib/apiClient'
import { formatVndString } from '../../utils/format'

interface DraftImage {
  storageKey: string
  previewUrl: string
  altText: string
  isPrimary: boolean
}

interface ProductFormState {
  id?: string
  sku: string
  slug: string
  name: string
  categoryId: string
  brandId: string
  price: string
  originalPrice: string
  status: ProductStatus
  isFeatured: boolean
  initialStock: number
  shortSpecs: string
  description: string
  images: DraftImage[]
  specValues: Record<string, string | boolean>
  imagesDirty: boolean
  specsDirty: boolean
}

const emptyProductForm = (defaultCatId = '', defaultBrandId = ''): ProductFormState => ({
  sku: '',
  slug: '',
  name: '',
  categoryId: defaultCatId,
  brandId: defaultBrandId,
  price: '',
  originalPrice: '',
  status: 'ACTIVE',
  isFeatured: false,
  initialStock: 0,
  shortSpecs: '',
  description: '',
  images: [],
  specValues: {},
  imagesDirty: false,
  specsDirty: false,
})

function formatUploadError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 413) return 'Ảnh vượt quá giới hạn dung lượng (tối đa 5 MB).'
    if (err.status === 503) {
      const wait = err.retryAfterSeconds ?? 2
      return `Máy chủ đang xử lý tối đa lượt upload ảnh. Vui lòng thử lại sau ${wait} giây.`
    }
    return err.message
  }
  return 'Tải ảnh thất bại. Vui lòng thử lại.'
}

export function AdminProductsView() {
  const [categories, setCategories] = useState<AdminCategoryDto[]>([])
  const [brands, setBrands] = useState<AdminBrandDto[]>([])
  const [products, setProducts] = useState<AdminProductDto[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  const [q, setQ] = useState('')
  const [filterCategoryId, setFilterCategoryId] = useState('')
  const [filterBrandId, setFilterBrandId] = useState('')
  const [filterStatus, setFilterStatus] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [form, setForm] = useState<ProductFormState | null>(null)
  const [specCatalog, setSpecCatalog] = useState<{
    categoryId: string
    definitions: SpecDefinitionDto[] | null
  } | null>(null)
  const [specReload, setSpecReload] = useState(0)
  const formCategoryId = form?.categoryId
  const currentSpecCatalog = specCatalog?.categoryId === formCategoryId ? specCatalog : null
  const specDefs = currentSpecCatalog?.definitions ?? []
  const waitingForSpecs = Boolean(formCategoryId && (!form?.id || form.specsDirty) && !currentSpecCatalog?.definitions)

  const loadTaxonomies = useCallback(async () => {
    try {
      const [cats, brs] = await Promise.all([adminApi.listCategories(100), adminApi.listBrands(100)])
      setCategories(cats.data)
      setBrands(brs.data)
    } catch {
      // Handled when opening form
    }
  }, [])

  const loadProducts = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await adminApi.listProducts({
        page,
        pageSize: 20,
        q: q.trim() || undefined,
        categoryId: filterCategoryId || undefined,
        brandId: filterBrandId || undefined,
        status: filterStatus || undefined,
      })
      setProducts(res.data)
      setTotal(res.meta.total)
      setTotalPages(Math.max(1, res.meta.totalPages))
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Không thể tải danh sách sản phẩm.')
    } finally {
      setLoading(false)
    }
  }, [page, q, filterCategoryId, filterBrandId, filterStatus])

  useEffect(() => {
    void loadTaxonomies()
  }, [loadTaxonomies])

  useEffect(() => {
    void loadProducts()
  }, [loadProducts])

  useEffect(() => {
    if (!formCategoryId) return
    let active = true
    void adminApi.listSpecDefinitions(formCategoryId).then(
      (res) => {
        if (active) setSpecCatalog({ categoryId: formCategoryId, definitions: res.data })
      },
      () => {
        if (active) setSpecCatalog({ categoryId: formCategoryId, definitions: null })
      },
    )
    return () => {
      active = false
    }
  }, [formCategoryId, specReload])

  function openCreate() {
    setMessage(null)
    setErrorMsg(null)
    const defaultCat = categories[0]?.id ?? ''
    const defaultBrand = brands[0]?.id ?? ''
    setForm(emptyProductForm(defaultCat, defaultBrand))
  }

  async function openEdit(id: string) {
    setMessage(null)
    setErrorMsg(null)
    try {
      const detail = await adminApi.getProduct(id)
      const specValues: Record<string, string | boolean> = {}
      for (const s of detail.specs ?? []) {
        specValues[s.specDefinitionId] = typeof s.value === 'boolean' ? s.value : String(s.value)
      }
      setForm({
        id: detail.id,
        sku: detail.sku,
        slug: detail.slug,
        name: detail.name,
        categoryId: detail.categoryId,
        brandId: detail.brandId,
        price: detail.price,
        originalPrice: detail.originalPrice ?? '',
        status: detail.status,
        isFeatured: detail.isFeatured,
        initialStock: 0,
        shortSpecs: detail.shortSpecs ?? '',
        description: detail.description ?? '',
        images: (detail.images ?? []).map((img) => ({
          storageKey: img.storageKey,
          previewUrl: img.urlThumb ?? img.urlMedium ?? img.urlLarge ?? '',
          altText: img.altText ?? '',
          isPrimary: Boolean(img.isPrimary),
        })),
        specValues,
        imagesDirty: false,
        specsDirty: false,
      })
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Không thể đọc chi tiết sản phẩm.')
    }
  }

  function handleCategoryChange(nextCatId: string) {
    if (!form || nextCatId === form.categoryId) return
    const hasOldSpecValues = Object.values(form.specValues).some((value) => value !== '')
    if (hasOldSpecValues && !window.confirm('Đổi danh mục sẽ thay bộ thông số kỹ thuật hiện tại. Tiếp tục?')) {
      return
    }
    setForm({ ...form, categoryId: nextCatId, specValues: {}, specsDirty: true })
  }

  async function handleFileUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0 || !form || uploading) return
    setUploading(true)
    setErrorMsg(null)
    try {
      const added: DraftImage[] = []
      // Sequential upload per Handoff spec
      for (const file of Array.from(fileList)) {
        const res = await adminApi.uploadImage(file)
        added.push({
          storageKey: res.storageKey,
          previewUrl: res.urls.thumb || res.urls.medium,
          altText: form.name || file.name,
          isPrimary: form.images.length === 0 && added.length === 0,
        })
      }
      setForm((prev) =>
        prev ? { ...prev, images: [...prev.images, ...added], imagesDirty: true } : prev,
      )
      setMessage(`Đã tải lên ${added.length} ảnh WebP thành công.`)
    } catch (err) {
      setErrorMsg(formatUploadError(err))
    } finally {
      setUploading(false)
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    if (!form || saving || uploading || waitingForSpecs) return
    setSaving(true)
    setMessage(null)
    setErrorMsg(null)

    const builtSpecs = specDefs
      .map((def) => {
        const val = form.specValues[def.id]
        if (val === undefined || val === '') return null
        if (def.dataType === 'BOOLEAN') {
          return { specDefinitionId: def.id, value: Boolean(val) }
        }
        if (def.dataType === 'NUMBER') {
          const n = Number(val)
          return { specDefinitionId: def.id, value: Number.isFinite(n) ? n : String(val) }
        }
        return { specDefinitionId: def.id, value: String(val) }
      })
      .filter((x): x is { specDefinitionId: string; value: string | number | boolean } => Boolean(x))

    const builtImages = form.images.map((img, idx) => ({
      storageKey: img.storageKey,
      altText: img.altText.trim() || null,
      isPrimary: img.isPrimary,
      sortOrder: idx,
    }))

    try {
      if (form.id) {
        await adminApi.updateProduct(form.id, {
          sku: form.sku.trim(),
          slug: form.slug.trim(),
          categoryId: form.categoryId,
          brandId: form.brandId,
          name: form.name.trim(),
          shortSpecs: form.shortSpecs.trim() || null,
          description: form.description.trim() || null,
          price: form.price.trim(),
          originalPrice: form.originalPrice.trim() || null,
          status: form.status,
          isFeatured: form.isFeatured,
          ...(form.imagesDirty ? { images: builtImages } : {}),
          ...(form.specsDirty ? { specs: builtSpecs } : {}),
        })
        setMessage(`Đã cập nhật sản phẩm ${form.sku}.`)
      } else {
        await adminApi.createProduct({
          sku: form.sku.trim(),
          slug: form.slug.trim(),
          categoryId: form.categoryId,
          brandId: form.brandId,
          name: form.name.trim(),
          shortSpecs: form.shortSpecs.trim() || null,
          description: form.description.trim() || null,
          price: form.price.trim(),
          originalPrice: form.originalPrice.trim() || null,
          status: form.status,
          isFeatured: form.isFeatured,
          initialStock: form.initialStock,
          ...(builtImages.length > 0 ? { images: builtImages } : {}),
          ...(builtSpecs.length > 0 ? { specs: builtSpecs } : {}),
        })
        setMessage(`Đã tạo sản phẩm ${form.sku}.`)
      }
      setForm(null)
      await loadProducts()
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setErrorMsg(`Xung đột dữ liệu (409): ${err.message}`)
      } else {
        setErrorMsg(err instanceof ApiError ? err.message : 'Không thể lưu sản phẩm.')
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item: AdminProductDto) {
    if (!window.confirm(`Xóa mềm sản phẩm ${item.sku} (${item.name})?`)) return
    setErrorMsg(null)
    setMessage(null)
    try {
      await adminApi.deleteProduct(item.id)
      setMessage(`Đã xóa sản phẩm ${item.sku}.`)
      await loadProducts()
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Không thể xóa sản phẩm.')
    }
  }

  const catName = new Map(categories.map((c) => [c.id, c.name]))
  const brandName = new Map(brands.map((b) => [b.id, b.name]))

  return (
    <>
      <div className="ja-page-heading">
        <h1>Sản phẩm ({total})</h1>
        <button type="button" className="ja-button ja-primary" onClick={openCreate}>
          Thêm sản phẩm
        </button>
      </div>

      {message && <p className="ja-admin-message" role="status">{message}</p>}
      {errorMsg && <p className="ja-admin-message" role="alert">{errorMsg}</p>}

      {form && (
        <form className="ja-panel ja-editor" onSubmit={(e) => void handleSave(e)}>
          <h2>{form.id ? `Chỉnh sửa SKU ${form.sku}` : 'Tạo sản phẩm mới'}</h2>
          <label>
            SKU *
            <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
          </label>
          <label>
            Slug (kebab-case) *
            <input
              required
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
            />
          </label>
          <label>
            Tên sản phẩm *
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label>
            Danh mục *
            <select required value={form.categoryId} onChange={(e) => handleCategoryChange(e.target.value)}>
              <option value="">-- Chọn danh mục --</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>
            Thương hiệu *
            <select required value={form.brandId} onChange={(e) => setForm({ ...form, brandId: e.target.value })}>
              <option value="">-- Chọn thương hiệu --</option>
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
          <label>
            Giá bán (VND) *
            <input required pattern="\d+" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          </label>
          <label>
            Giá gốc (VND)
            <input pattern="\d*" value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} />
          </label>
          <label>
            Trạng thái
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProductStatus })}>
              <option value="DRAFT">DRAFT</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </label>
          {!form.id && (
            <label>
              Tồn kho ban đầu
              <input
                type="number"
                min={0}
                value={form.initialStock}
                onChange={(e) => setForm({ ...form, initialStock: Math.max(0, Number(e.target.value) || 0) })}
              />
            </label>
          )}
          <label className="ja-check">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
            />
            Sản phẩm nổi bật
          </label>
          <label>
            Thông số ngắn
            <input value={form.shortSpecs} onChange={(e) => setForm({ ...form, shortSpecs: e.target.value })} />
          </label>
          <label>
            Mô tả
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>

          <div className="space-y-2 border-t pt-3">
            <label className="block text-xs font-bold">
              Ảnh sản phẩm (WebP tự động, tối đa 5 MB)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={uploading}
                onChange={(e) => void handleFileUpload(e.target.files)}
                className="mt-1 block text-xs"
              />
            </label>
            {uploading && <p className="text-xs text-jt-slate">Đang tải ảnh lên máy chủ...</p>}
            {form.images.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {form.images.map((img, idx) => (
                  <div key={img.storageKey + idx} className="rounded border p-2 text-xs">
                    {img.previewUrl && <img src={img.previewUrl} alt={img.altText} className="h-14 w-14 object-contain" />}
                    <p className="mt-1 max-w-[120px] truncate font-mono text-[10px]">{img.storageKey}</p>
                    <div className="mt-1 flex gap-1">
                      <button
                        type="button"
                        className="ja-button"
                        onClick={() =>
                          setForm({
                            ...form,
                            imagesDirty: true,
                            images: form.images.map((item, i) => ({ ...item, isPrimary: i === idx })),
                          })
                        }
                      >
                        {img.isPrimary ? 'Chính' : 'Đặt chính'}
                      </button>
                      <button
                        type="button"
                        className="ja-button"
                        onClick={() =>
                          setForm({
                            ...form,
                            imagesDirty: true,
                            images: form.images.filter((_, i) => i !== idx),
                          })
                        }
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {formCategoryId && !currentSpecCatalog && (
            <p role="status">Đang tải thông số kỹ thuật…</p>
          )}
          {currentSpecCatalog && currentSpecCatalog.definitions === null && (
            <div>
              <p role="alert">Không tải được thông số của danh mục.</p>
              <button
                type="button"
                className="ja-button"
                onClick={() => {
                  setSpecCatalog(null)
                  setSpecReload((count) => count + 1)
                }}
              >
                Thử tải lại thông số
              </button>
            </div>
          )}
          {specDefs.length > 0 && (
            <div className="space-y-2 border-t pt-3">
              <h3 className="text-xs font-bold uppercase">Thông số kỹ thuật theo danh mục</h3>
              {specDefs.map((def) => {
                const val = form.specValues[def.id]
                return (
                  <label key={def.id}>
                    {def.label} {def.unit ? `(${def.unit})` : ''}
                    {def.dataType === 'BOOLEAN' ? (
                      <input
                        type="checkbox"
                        checked={Boolean(val)}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            specsDirty: true,
                            specValues: { ...form.specValues, [def.id]: e.target.checked },
                          })
                        }
                      />
                    ) : def.dataType === 'ENUM' && def.enumOptions ? (
                      <select
                        value={String(val ?? '')}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            specsDirty: true,
                            specValues: { ...form.specValues, [def.id]: e.target.value },
                          })
                        }
                      >
                        <option value="">-- Không chọn --</option>
                        {def.enumOptions.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    ) : (
                      <input
                        type={def.dataType === 'NUMBER' ? 'number' : 'text'}
                        value={String(val ?? '')}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            specsDirty: true,
                            specValues: { ...form.specValues, [def.id]: e.target.value },
                          })
                        }
                      />
                    )}
                  </label>
                )
              })}
            </div>
          )}

          <div className="ja-editor-actions">
            <button type="submit" className="ja-button ja-primary" disabled={saving || uploading || waitingForSpecs}>
              {saving ? 'Đang lưu...' : 'Lưu sản phẩm'}
            </button>
            <button type="button" className="ja-button" onClick={() => setForm(null)}>
              Đóng
            </button>
          </div>
        </form>
      )}

      <section className="ja-panel">
        <div className="ja-filters" style={{ paddingTop: 14 }}>
          <input
            className="ja-button"
            type="search"
            placeholder="Tìm theo tên hoặc SKU..."
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1) }}
          />
          <select value={filterCategoryId} onChange={(e) => { setFilterCategoryId(e.target.value); setPage(1) }}>
            <option value="">Tất cả danh mục</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={filterBrandId} onChange={(e) => { setFilterBrandId(e.target.value); setPage(1) }}>
            <option value="">Tất cả thương hiệu</option>
            {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1) }}>
            <option value="">Mọi trạng thái</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="DRAFT">DRAFT</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </div>

        <div className="ja-table-scroll">
          <table className="ja-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Tên</th>
                <th>Danh mục</th>
                <th>Thương hiệu</th>
                <th>Giá</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {products.map((item) => (
                <tr key={item.id}>
                  <td className="font-mono">{item.sku}</td>
                  <td>{item.name}</td>
                  <td>{catName.get(item.categoryId) ?? item.categoryId}</td>
                  <td>{brandName.get(item.brandId) ?? item.brandId}</td>
                  <td className="ja-money">{formatVndString(item.price)}</td>
                  <td>{item.status}</td>
                  <td>
                    <div className="flex gap-1.5">
                      <button type="button" className="ja-button" onClick={() => void openEdit(item.id)}>
                        Sửa
                      </button>
                      <button type="button" className="ja-button" onClick={() => void handleDelete(item)}>
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && products.length === 0 && (
                <tr><td colSpan={7} className="ja-empty">Không có sản phẩm phù hợp.</td></tr>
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

export function AdminTaxonomyView() {
  const [categories, setCategories] = useState<AdminCategoryDto[]>([])
  const [brands, setBrands] = useState<AdminBrandDto[]>([])
  const [specs, setSpecs] = useState<SpecDefinitionDto[]>([])
  const [selectedCatId, setSelectedCatId] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [errMsg, setErrMsg] = useState<string | null>(null)

  const [catName, setCatName] = useState('')
  const [catSlug, setCatSlug] = useState('')
  const [brandName, setBrandName] = useState('')
  const [specCode, setSpecCode] = useState('')
  const [specLabel, setSpecLabel] = useState('')
  const [specType, setSpecType] = useState<SpecDataType>('TEXT')
  const [specUnit, setSpecUnit] = useState('')

  const loadAll = useCallback(async () => {
    setErrMsg(null)
    try {
      const [c, b] = await Promise.all([adminApi.listCategories(100), adminApi.listBrands(100)])
      setCategories(c.data)
      setBrands(b.data)
      const catId = selectedCatId || c.data[0]?.id || ''
      if (catId && !selectedCatId) setSelectedCatId(catId)
      if (catId) {
        const s = await adminApi.listSpecDefinitions(catId)
        setSpecs(s.data)
      }
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Không thể tải danh mục và hãng.')
    }
  }, [selectedCatId])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  async function addCategory(e: FormEvent) {
    e.preventDefault()
    setMsg(null); setErrMsg(null)
    try {
      await adminApi.createCategory({ name: catName.trim(), slug: catSlug.trim() })
      setCatName(''); setCatSlug('')
      setMsg('Đã thêm danh mục.')
      await loadAll()
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Không thể thêm danh mục.')
    }
  }

  async function addBrand(e: FormEvent) {
    e.preventDefault()
    setMsg(null); setErrMsg(null)
    try {
      await adminApi.createBrand({ name: brandName.trim() })
      setBrandName('')
      setMsg('Đã thêm thương hiệu.')
      await loadAll()
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Không thể thêm thương hiệu.')
    }
  }

  async function addSpec(e: FormEvent) {
    e.preventDefault()
    if (!selectedCatId) return
    setMsg(null); setErrMsg(null)
    try {
      await adminApi.createSpecDefinition({
        categoryId: selectedCatId,
        code: specCode.trim(),
        label: specLabel.trim(),
        dataType: specType,
        ...(specType === 'NUMBER' && specUnit.trim() ? { unit: specUnit.trim() } : {}),
      })
      setSpecCode(''); setSpecLabel(''); setSpecUnit('')
      setMsg('Đã thêm định nghĩa thông số.')
      await loadAll()
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Không thể thêm thông số.')
    }
  }

  return (
    <>
      <div className="ja-page-heading"><h1>Danh mục, Thương hiệu &amp; Thông số</h1></div>
      {msg && <p className="ja-admin-message" role="status">{msg}</p>}
      {errMsg && <p className="ja-admin-message" role="alert">{errMsg}</p>}

      <div className="ja-orders-grid">
        <section className="ja-panel">
          <div className="ja-panel-heading"><h2>Danh mục công khai ({categories.length})</h2></div>
          <form className="ja-filters" onSubmit={(e) => void addCategory(e)}>
            <input required className="ja-button" placeholder="Tên danh mục" value={catName} onChange={(e) => setCatName(e.target.value)} />
            <input required className="ja-button" placeholder="slug-kebab" value={catSlug} onChange={(e) => setCatSlug(e.target.value)} />
            <button className="ja-button ja-primary">Thêm</button>
          </form>
          <ul className="ja-stock">
            {categories.map((c) => (
              <li key={c.id}>
                <span><strong>{c.name}</strong> <small className="font-mono">({c.slug})</small></span>
                <button
                  type="button"
                  className="ja-button"
                  onClick={() => {
                    if (window.confirm(`Xóa danh mục ${c.name}?`)) {
                      void adminApi.deleteCategory(c.id).then(loadAll).catch((e) => setErrMsg(e.message))
                    }
                  }}
                >
                  Xóa
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="ja-panel">
          <div className="ja-panel-heading"><h2>Thương hiệu ({brands.length})</h2></div>
          <form className="ja-filters" onSubmit={(e) => void addBrand(e)}>
            <input required className="ja-button" placeholder="Tên thương hiệu" value={brandName} onChange={(e) => setBrandName(e.target.value)} />
            <button className="ja-button ja-primary">Thêm</button>
          </form>
          <ul className="ja-stock">
            {brands.map((b) => (
              <li key={b.id}>
                <strong>{b.name}</strong>
                <button
                  type="button"
                  className="ja-button"
                  onClick={() => {
                    if (window.confirm(`Xóa thương hiệu ${b.name}?`)) {
                      void adminApi.deleteBrand(b.id).then(loadAll).catch((e) => setErrMsg(e.message))
                    }
                  }}
                >
                  Xóa
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="ja-panel" style={{ marginTop: 16 }}>
        <div className="ja-panel-heading">
          <h2>Định nghĩa thông số kỹ thuật</h2>
          <select value={selectedCatId} onChange={(e) => setSelectedCatId(e.target.value)}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <form className="ja-filters" onSubmit={(e) => void addSpec(e)}>
          <input required className="ja-button" placeholder="snake_code" value={specCode} onChange={(e) => setSpecCode(e.target.value)} />
          <input required className="ja-button" placeholder="Tên hiển thị" value={specLabel} onChange={(e) => setSpecLabel(e.target.value)} />
          <select value={specType} onChange={(e) => setSpecType(e.target.value as SpecDataType)}>
            <option value="TEXT">TEXT</option>
            <option value="NUMBER">NUMBER</option>
            <option value="BOOLEAN">BOOLEAN</option>
            <option value="ENUM">ENUM</option>
          </select>
          {specType === 'NUMBER' && (
            <input className="ja-button" placeholder="Đơn vị (GB, W...)" value={specUnit} onChange={(e) => setSpecUnit(e.target.value)} />
          )}
          <button className="ja-button ja-primary">Thêm thông số</button>
        </form>
        <ul className="ja-stock">
          {specs.map((s) => (
            <li key={s.id}>
              <span><strong>{s.label}</strong> <small className="font-mono">({s.code} · {s.dataType}{s.unit ? ` · ${s.unit}` : ''})</small></span>
              <button
                type="button"
                className="ja-button"
                onClick={() => {
                  if (window.confirm(`Xóa thông số ${s.label}?`)) {
                    void adminApi.deleteSpecDefinition(s.id).then(loadAll).catch((e) => setErrMsg(e.message))
                  }
                }}
              >
                Xóa
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

export function AdminInventoryView() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [lowStockOnly, setLowStockOnly] = useState(searchParams.get('lowStock') === 'true')
  const [page, setPage] = useState(1)
  const [items, setItems] = useState<AdminInventoryItemDto[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [errMsg, setErrMsg] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)

  const [adjustTarget, setAdjustTarget] = useState<AdminInventoryItemDto | null>(null)
  const [reason, setReason] = useState<ManualInventoryReason>('RESTOCK')
  const [changeAmount, setChangeAmount] = useState<number>(1)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  const [logsProduct, setLogsProduct] = useState<AdminInventoryItemDto | null>(null)
  const [logs, setLogs] = useState<AdminInventoryLogDto[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    setErrMsg(null)
    try {
      const res = await adminApi.listInventory({ page, pageSize: 20, lowStock: lowStockOnly || undefined })
      setItems(res.data)
      setTotalPages(Math.max(1, res.meta.totalPages))
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Không thể tải danh sách tồn kho.')
    } finally {
      setLoading(false)
    }
  }, [page, lowStockOnly])

  useEffect(() => {
    void load()
  }, [load])

  async function handleAdjust(e: FormEvent) {
    e.preventDefault()
    if (!adjustTarget || saving) return
    setSaving(true)
    setErrMsg(null)
    setMsg(null)
    try {
      const updated = await adminApi.adjustInventory(adjustTarget.productId, {
        changeAmount,
        reason,
        ...(note.trim() ? { note: note.trim() } : {}),
      })
      setMsg(`Đã cập nhật tồn kho ${updated.sku}: Khả dụng ${updated.availableQuantity}.`)
      setAdjustTarget(null)
      setNote('')
      await load()
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Không thể điều chỉnh tồn kho.')
    } finally {
      setSaving(false)
    }
  }

  async function openLogs(item: AdminInventoryItemDto) {
    setLogsProduct(item)
    try {
      const res = await adminApi.listInventoryLogs(item.productId, 1, 20)
      setLogs(res.data)
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Không thể tải lịch sử kho.')
    }
  }

  return (
    <>
      <div className="ja-page-heading">
        <h1>Kho hàng</h1>
        <label className="ja-check">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => {
              const checked = e.target.checked
              setLowStockOnly(checked)
              setPage(1)
              setSearchParams(checked ? { lowStock: 'true' } : {}, { replace: true })
            }}
          />
          Chỉ xem SKU sắp hết hàng
        </label>
      </div>

      {msg && <p className="ja-admin-message" role="status">{msg}</p>}
      {errMsg && <p className="ja-admin-message" role="alert">{errMsg}</p>}

      {adjustTarget && (
        <form className="ja-panel ja-editor" onSubmit={(e) => void handleAdjust(e)}>
          <h2>Điều chỉnh tồn kho — {adjustTarget.sku} ({adjustTarget.name})</h2>
          <p className="text-xs text-jt-slate">
            Tổng tồn: {adjustTarget.stockQuantity} · Giữ chỗ: {adjustTarget.reservedQuantity} · Khả dụng: {adjustTarget.availableQuantity}
          </p>
          <label>
            Lý do
            <select value={reason} onChange={(e) => setReason(e.target.value as ManualInventoryReason)}>
              <option value="RESTOCK">RESTOCK (chỉ nhận số dương)</option>
              <option value="ADJUSTMENT">ADJUSTMENT (tăng/giảm khác 0)</option>
            </select>
          </label>
          <label>
            Mức thay đổi (changeAmount)
            <input
              type="number"
              required
              value={changeAmount}
              onChange={(e) => setChangeAmount(Number(e.target.value))}
            />
          </label>
          <label>
            Ghi chú
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nhập kho đợt mới..." />
          </label>
          <div className="ja-editor-actions">
            <button type="submit" className="ja-button ja-primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Xác nhận điều chỉnh'}
            </button>
            <button type="button" className="ja-button" onClick={() => setAdjustTarget(null)}>Đóng</button>
          </div>
        </form>
      )}

      <section className="ja-panel">
        <div className="ja-table-scroll">
          <table className="ja-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Sản phẩm</th>
                <th>Tổng tồn</th>
                <th>Đang giữ chỗ</th>
                <th>Khả dụng</th>
                <th>Ngưỡng cảnh báo</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.productId}>
                  <td className="font-mono">{item.sku}</td>
                  <td>{item.name}</td>
                  <td>{item.stockQuantity}</td>
                  <td>{item.reservedQuantity}</td>
                  <td className="font-bold">{item.availableQuantity}</td>
                  <td>{item.lowStockThreshold}</td>
                  <td>
                    <div className="flex gap-1.5">
                      <button type="button" className="ja-button" onClick={() => { setAdjustTarget(item); setReason('RESTOCK'); setChangeAmount(1) }}>
                        Điều chỉnh
                      </button>
                      <button type="button" className="ja-button" onClick={() => void openLogs(item)}>
                        Lịch sử
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && items.length === 0 && (
                <tr><td colSpan={7} className="ja-empty">Không có dữ liệu tồn kho.</td></tr>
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

      {logsProduct && (
        <section className="ja-panel" style={{ marginTop: 16 }}>
          <div className="ja-panel-heading">
            <h2>Lịch sử kho — {logsProduct.sku}</h2>
            <button type="button" className="ja-button" onClick={() => setLogsProduct(null)}>Đóng</button>
          </div>
          <ul className="ja-activity">
            {logs.map((l) => (
              <li key={l.id}>
                <span>
                  <strong>{l.changeAmount > 0 ? `+${l.changeAmount}` : l.changeAmount}</strong> ({l.reason})
                  {l.referenceCode ? ` · ${l.referenceCode}` : ''}
                  {l.note ? ` — ${l.note}` : ''}
                </span>
                <small>{new Date(l.createdAt).toLocaleString('vi-VN')}</small>
              </li>
            ))}
            {logs.length === 0 && <li className="ja-empty">Chưa có lịch sử biến động kho.</li>}
          </ul>
        </section>
      )}
    </>
  )
}
