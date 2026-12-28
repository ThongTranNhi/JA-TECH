import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import type { Product } from '../data/products'
import { getCategoryName } from '../data/products'
import { calcDiscountPercent, formatVnd } from '../utils/format'
import { useCart } from '../hooks/useCart'
import { ProductCutoutImage } from './ProductCutoutImage'

interface ProductCardProps {
  product: Product
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart()
  const [imgError, setImgError] = useState(false)
  const discount = calcDiscountPercent(product.price, product.originalPrice)
  const productUrl = `/san-pham/${product.slug}`

  function handleAdd() {
    const defaultVariant = product.variants?.[0]
    addItem({
      key: defaultVariant ? `${product.id}::${defaultVariant.id}` : product.id,
      productId: product.id,
      name: product.name,
      variantLabel: defaultVariant?.label,
      price: product.price + (defaultVariant?.priceDelta ?? 0),
      image: product.image,
      href: productUrl,
    })
  }

  const isCpu = product.category === 'cpu'
  const cpuSpecEntries = isCpu ? Object.entries(product.specs).slice(0, 3) : []
  const hasBestseller = product.tags.includes('bestseller')
  const hasNew = product.tags.includes('new')
  const hasDeal = product.tags.includes('deal')

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-jt-slate/25 bg-white transition-colors duration-150 hover:border-jt-terracotta hover:shadow-md motion-reduce:transition-none">
      <Link
        to={productUrl}
        className="relative flex aspect-[4/3] items-center justify-center overflow-hidden border-b border-jt-slate/15 bg-white p-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-burgundy"
      >
        {(hasDeal || hasBestseller || hasNew) && (
          <div className="pointer-events-none absolute left-2.5 top-2.5 z-10 flex flex-wrap gap-1">
            {hasDeal && discount !== null && (
              <span className="rounded bg-jt-navy px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                -{discount}%
              </span>
            )}
            {hasBestseller && (
              <span className="rounded bg-jt-burgundy px-1.5 py-0.5 text-[11px] font-semibold text-white">
                Bán chạy
              </span>
            )}
            {hasNew && !hasBestseller && (
              <span className="rounded bg-jt-sand px-1.5 py-0.5 text-[11px] font-bold text-black">
                Mới
              </span>
            )}
          </div>
        )}

        {imgError || !product.image ? (
          <div className="flex h-full w-full items-center justify-center rounded-lg bg-jt-slate/10 text-xs font-medium text-jt-slate/70">
            {product.brand}
          </div>
        ) : (
          <ProductCutoutImage
            src={product.image}
            alt={product.name}
            onError={() => setImgError(true)}
            className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        )}
      </Link>

      <div className="flex flex-1 flex-col p-3">
        <div className="flex items-center justify-between gap-2 text-xs text-jt-slate">
          <span className="truncate font-medium">
            {product.brand} • {product.categoryName ?? getCategoryName(product.category)}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-black tabular-nums">
            <Star className="h-3.5 w-3.5 fill-jt-terracotta text-jt-terracotta" aria-hidden="true" />
            {product.rating.toFixed(1)} ({product.reviewCount})
          </span>
        </div>

        <h3 className="mt-1.5 line-clamp-2 font-display text-sm font-bold leading-snug text-black sm:text-[15px]">
          <Link
            to={productUrl}
            className="transition-colors hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-burgundy"
          >
            {product.name}
          </Link>
        </h3>

        {isCpu && cpuSpecEntries.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Thông số CPU">
            {cpuSpecEntries.map(([key, value]) => (
              <span
                key={key}
                className="inline-flex items-center rounded bg-jt-slate/10 px-2 py-0.5 text-[11px] font-medium text-black"
              >
                {key}: {value}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-jt-slate">
            {product.shortSpec}
          </p>
        )}

        <div className="mt-auto pt-3.5">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-base font-extrabold text-jt-burgundy tabular-nums sm:text-lg">
              {formatVnd(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-xs text-jt-slate/70 line-through tabular-nums">
                {formatVnd(product.originalPrice)}
              </span>
            )}
          </div>

          <p className="mt-1 text-[11px] font-medium text-jt-slate">
            {product.stockStatus}
          </p>

          <div className="mt-3 flex items-center gap-1.5">
            <Link
              to={productUrl}
              className="inline-flex min-h-[36px] flex-1 items-center justify-center rounded-lg border border-jt-slate/35 px-2 text-[11px] font-semibold whitespace-nowrap text-black transition-colors hover:border-jt-burgundy hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-burgundy"
            >
              Chi tiết
            </Link>
            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-jt-navy px-2.5 text-[11px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-jt-terracotta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-burgundy"
            >
              Thêm vào giỏ
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
