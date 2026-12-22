import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import type { Product } from '../data/products'
import { getCategoryName } from '../data/products'
import { calcDiscountPercent, formatVnd } from '../utils/format'
import { useCart } from '../hooks/useCart'

interface ProductCardProps {
  product: Product
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart()
  const discount = calcDiscountPercent(product.price, product.originalPrice)

  function handleAdd() {
    const defaultVariant = product.variants?.[0]
    addItem({
      key: defaultVariant ? `${product.id}::${defaultVariant.id}` : product.id,
      productId: product.id,
      name: product.name,
      variantLabel: defaultVariant?.label,
      price: product.price + (defaultVariant?.priceDelta ?? 0),
      image: product.image,
      href: `/san-pham/${product.id}`,
    })
  }

  return (
    <article className="group flex flex-col border border-slate-200 bg-white transition-colors duration-150 hover:border-slate-300">
      <Link
        to={`/san-pham/${product.id}`}
        className="block aspect-[4/3] overflow-hidden bg-slate-100"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {product.brand} • {getCategoryName(product.category)}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-700 tabular-nums">
            <Star className="h-3.5 w-3.5 fill-[#bf5c45] text-[#bf5c45]" aria-hidden="true" />
            {product.rating.toFixed(1)} ({product.reviewCount})
          </span>
        </div>

        <h3 className="mt-1.5 font-display text-base font-bold leading-snug text-slate-900">
          <Link
            to={`/san-pham/${product.id}`}
            className="hover:text-[#2b5278] transition-colors"
          >
            {product.name}
          </Link>
        </h3>

        <p className="mt-1 text-xs leading-relaxed text-slate-600 line-clamp-2">
          {product.shortSpec}
        </p>

        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-lg font-extrabold text-[#2b5278] tabular-nums">
              {formatVnd(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-xs text-slate-400 line-through tabular-nums">
                {formatVnd(product.originalPrice)}
              </span>
            )}
            {discount !== null && (
              <span className="text-xs font-bold text-[#bf5c45]">
                Tiết kiệm {discount}%
              </span>
            )}
          </div>

          <p className="mt-1 text-xs font-medium text-[#61787b]">
            Còn hàng
          </p>

          <div className="mt-3 flex items-center gap-2">
            <Link
              to={`/san-pham/${product.id}`}
              className="inline-flex min-h-[38px] flex-1 items-center justify-center rounded-md border border-slate-300 px-3 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              Chi tiết
            </Link>
            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex min-h-[38px] items-center justify-center rounded-md bg-[#a52e45] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#8c2438]"
            >
              Thêm vào giỏ
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
