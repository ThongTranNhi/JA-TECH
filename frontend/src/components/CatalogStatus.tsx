import { useCatalog } from '../hooks/useCatalog'

/** Shows feedback while catalog data is loading or unavailable. */
export function CatalogStatus() {
  const { status, retry } = useCatalog()
  if (status === 'ready') return null

  return (
    <div className="px-4 py-8 text-center text-sm text-jt-slate">
      {status === 'loading' ? (
        <p role="status">Đang tải danh mục sản phẩm…</p>
      ) : (
        <>
          <p role="alert">Chưa tải được danh mục sản phẩm.</p>
          <button type="button" onClick={retry} className="mt-3 rounded-lg bg-jt-navy px-4 py-2 text-white">
            Thử lại
          </button>
        </>
      )}
    </div>
  )
}
