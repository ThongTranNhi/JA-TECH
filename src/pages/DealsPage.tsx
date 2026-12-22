import { Link } from 'react-router-dom'
import { Tag, Info } from 'lucide-react'
import { PRODUCTS } from '../data/products'
import { ProductCard } from '../components/ProductCard'

export function DealsPage() {
  const dealProducts = PRODUCTS.filter(
    (p) => p.originalPrice && p.originalPrice > p.price
  )

  const campaigns = Array.from(
    new Set(dealProducts.map((p) => p.dealCampaign ?? 'Ưu đãi khác (Minh họa)'))
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="border-b border-slate-200 pb-6">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
          <Link to="/" className="hover:text-[#a52e45]">
            Trang chủ
          </Link>
          <span className="mx-2">/</span>
          <span className="font-medium text-slate-800">Ưu đãi</span>
        </nav>
        <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Ưu đãi minh họa tại JATech
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Nhóm sản phẩm giảm giá mẫu theo từng chương trình để kiểm thử giao diện hiển thị ưu đãi.
        </p>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#61787b]/40 bg-[#ead8b1]/25 p-3.5 text-xs leading-relaxed text-[#2b5278]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#a52e45]" aria-hidden="true" />
          <p>
            <strong>Nội dung minh họa:</strong> Mức giá, tỷ lệ giảm và thời hạn hiển thị bên dưới
            chỉ là dữ liệu mẫu cho bản demo, không phản ánh chương trình khuyến mãi hay số lượng tồn kho thực tế.
          </p>
        </div>
      </div>

      <div className="mt-8 space-y-12">
        {campaigns.map((campaign) => {
          const items = dealProducts.filter(
            (p) => (p.dealCampaign ?? 'Ưu đãi khác (Minh họa)') === campaign
          )
          const expiry = items[0]?.dealExpiry
          return (
            <section key={campaign} aria-label={campaign}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-slate-900">
                  <Tag className="h-5 w-5 text-[#a52e45]" aria-hidden="true" />
                  {campaign}
                </h2>
                {expiry && (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                    {expiry}
                  </span>
                )}
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
