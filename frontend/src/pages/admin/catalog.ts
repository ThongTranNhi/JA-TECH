import { CATEGORIES, PRODUCTS } from '../../data/products'

export type Item = {
  sku: string
  name: string
  brand: string
  category: string
  price: number
  stock: number
  image: string
  description: string
  specs: string
  active: boolean
}

export const roles = ['Quản trị', 'Nội dung', 'Kho', 'Bán hàng', 'Kỹ thuật'] as const
export type Role = typeof roles[number]
export type Staff = { id: string; name: string; role: Role; active: boolean }
export type Catalog = { items: Item[]; categories: string[]; staff: Staff[]; history: { id: string; action: string; date: string }[] }

export function initialCatalog(): Catalog {
  try {
    const saved = localStorage.getItem('jatech-admin-catalog-v1')
    if (saved) return JSON.parse(saved) as Catalog
  } catch {
    // Start from the bundled catalog when browser storage is unavailable.
  }
  const items = PRODUCTS.flatMap((product) => {
    const category = CATEGORIES.find(({ id }) => id === product.category)?.name ?? product.category
    const item: Item = {
      sku: product.id, name: product.name, brand: product.brand, category,
      price: product.price, stock: 0, image: product.image,
      description: product.description,
      specs: Object.entries(product.specs).map(([key, value]) => key + ': ' + value).join('\n'),
      active: true,
    }
    const variants = product.variants?.map((variant) => ({
      ...item, sku: product.id + '::' + variant.id,
      name: product.name + ' — ' + variant.label, price: Math.max(0, product.price + variant.priceDelta),
    }))
    return variants?.length ? variants : [item]
  })
  return {
    items: [...new Map(items.map((item) => [item.sku.toLowerCase(), item])).values()],
    categories: CATEGORIES.map(({ name }) => name),
    staff: [{ id: 'demo-admin', name: 'Quản trị viên mẫu', role: 'Quản trị', active: true }],
    history: [],
  }
}

function readCsv(raw: string): Record<string, unknown>[] {
  const delimiter = raw.split(/\r?\n/, 1)[0].includes('\t') ? '\t' : raw.split(/\r?\n/, 1)[0].includes(';') ? ';' : ','
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < raw.length; i++) {
    const char = raw[i]
    if (char === '"') {
      if (quoted && raw[i + 1] === '"') { cell += '"'; i++ }
      else quoted = !quoted
    } else if (!quoted && char === delimiter) {
      row.push(cell); cell = ''
    } else if (!quoted && char === '\n') {
      row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''
    } else {
      cell += char
    }
  }
  if (quoted) throw new Error('CSV có ô chưa đóng dấu ngoặc kép.')
  if (row.length || cell) rows.push([...row, cell.replace(/\r$/, '')])
  const keys = rows.shift()?.map((key) => key.trim()) ?? []
  return rows.filter((values) => values.some(Boolean)).map((values) => Object.fromEntries(keys.map((key, i) => [key, values[i] ?? ''])))
}

export function safeImage(value: string): string {
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return value
  if (value.startsWith('images/')) return '/' + value
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}

export function importCatalog(raw: string, json: boolean, existing: Item[]) {
  const source = raw.replace(/^\uFEFF/, '')
  const parsed = json ? JSON.parse(source) : readCsv(source)
  const rows: unknown = Array.isArray(parsed) ? parsed : parsed?.products
  if (!Array.isArray(rows)) throw new Error('Tệp cần chứa danh sách sản phẩm hoặc trường products.')
  const bySku = new Map(existing.map((item) => [item.sku.toLowerCase(), item]))
  const seen = new Set<string>()
  const errors: string[] = []
  const items: Item[] = []
  const entries = rows.flatMap((value, index) => {
    const line = index + (json ? 1 : 2)
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return [{ value, line }]
    const row = value as Record<string, unknown>
    let variants: unknown = row.variants
    if (typeof variants === 'string' && variants.trim()) {
      try { variants = JSON.parse(variants) } catch {
        errors.push('Dòng ' + line + ': trường variants không phải JSON hợp lệ.'); return []
      }
    }
    if (!Array.isArray(variants) || !variants.length || row.sku) return [{ value, line }]
    return variants.flatMap((variant) => {
      if (!variant || typeof variant.id !== 'string' || typeof row.id !== 'string' || typeof variant.label !== 'string' || !Number.isSafeInteger(variant.priceDelta)) {
        errors.push('Dòng ' + line + ': thông tin phiên bản không hợp lệ.'); return []
      }
      return [{ value: { ...row, sku: row.id + '::' + variant.id, name: String(row.name ?? '') + ' — ' + variant.label, price: Number(row.price) + variant.priceDelta, stock: undefined }, line }]
    })
  })
  entries.forEach(({ value, line }) => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      errors.push('Dòng ' + line + ': dữ liệu sản phẩm không hợp lệ.'); return
    }
    const row = value as Record<string, unknown>
    const string = (key: string) => typeof row[key] === 'string' ? (row[key] as string).trim() : ''
    const sku = string('sku') || string('id')
    const key = sku.toLowerCase()
    const old = bySku.get(key)
    const name = string('name') || old?.name || ''
    const categoryValue = string('category')
    const category = CATEGORIES.find(({ id }) => id === categoryValue)?.name ?? (categoryValue || old?.category || '')
    const price = row.price == null || row.price === '' ? old?.price : Number(row.price)
    const stock = row.stock == null || row.stock === '' ? old?.stock ?? 0 : Number(row.stock)
    if (!sku || !name || !category || !Number.isSafeInteger(price) || Number(price) < 0 || !Number.isSafeInteger(stock) || stock < 0) {
      errors.push('Dòng ' + line + ': cần SKU, tên, danh mục, giá và tồn kho hợp lệ.'); return
    }
    if (seen.has(key)) { errors.push('Dòng ' + line + ': trùng SKU ' + sku + '.'); return }
    const imageValue = string('sourceImagePath') || string('image') || old?.image || ''
    const image = safeImage(imageValue)
    if (!image) { errors.push('Dòng ' + line + ': thiếu đường dẫn ảnh hợp lệ.'); return }
    seen.add(key)
    const specs = typeof row.specs === 'object' && row.specs !== null
      ? Object.entries(row.specs).map(([name, value]) => name + ': ' + String(value)).join('\n')
      : string('specs') || old?.specs || ''
    items.push({ sku: old?.sku ?? sku, name, category, price: Number(price), stock, image, specs,
      brand: string('brand') || old?.brand || '', description: string('description') || old?.description || '',
      active: typeof row.active === 'boolean' ? row.active : string('active') ? string('active') === 'true' : old?.active ?? true })
  })
  return { items, errors, updates: items.filter(({ sku }) => bySku.has(sku.toLowerCase())).length }
}
