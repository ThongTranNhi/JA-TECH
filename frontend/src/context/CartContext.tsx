import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ApiError, apiRequest, getSessionVersion } from '../lib/apiClient'
import { useAuth } from '../hooks/useAuth'
import { useCatalog } from '../hooks/useCatalog'
import type { Product } from '../data/products'

export type CartItemStatus = 'AVAILABLE' | 'INSUFFICIENT_STOCK' | 'UNAVAILABLE'

export interface ApiCartItem {
  productId: string
  quantity: number
  availableQuantity: number
  status: CartItemStatus
  unitPrice: string | null
  lineTotal: string | null
}

export interface ApiCartResponse {
  items: ApiCartItem[]
  subtotal: string
}

export interface CartItem {
  key: string
  productId: string
  name: string
  sku?: string
  quantity: number
  availableQuantity: number
  status: CartItemStatus
  unitPriceStr: string | null
  lineTotalStr: string | null
  image: string
  href: string
  isInCatalog: boolean
}

interface ToastMessage {
  id: number
  text: string
  variant?: 'default' | 'error'
}

interface CartContextValue {
  items: CartItem[]
  totalCount: number
  subtotalStr: string
  loading: boolean
  cartError: string | null
  pendingProductIds: ReadonlySet<string>
  canCheckout: boolean
  refreshCart: () => Promise<void>
  addProduct: (product: Product, quantity?: number) => Promise<boolean>
  updateQuantity: (productId: string, quantity: number) => Promise<void>
  removeItem: (productId: string) => Promise<void>
  clearLocalCart: () => void
  notifyMessage: (text: string, variant?: 'default' | 'error') => void
  toasts: ToastMessage[]
  dismissToast: (id: number) => void
}

export const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { status: authStatus, user, sessionVersion } = useAuth()
  const { snapshot: { products } } = useCatalog()
  const navigate = useNavigate()
  const location = useLocation()

  const [rawCart, setRawCart] = useState<ApiCartResponse>({ items: [], subtotal: '0' })
  const [loading, setLoading] = useState(false)
  const [cartError, setCartError] = useState<string | null>(null)
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set())
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const pushToast = useCallback((text: string, variant: 'default' | 'error' = 'default') => {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    setToasts((prev) => [...prev, { id, text, variant }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3600)
  }, [])

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const setPending = useCallback((productId: string, active: boolean) => {
    setPendingIds((prev) => {
      const next = new Set(prev)
      if (active) next.add(productId)
      else next.delete(productId)
      return next
    })
  }, [])

  const applyCartSnapshot = useCallback((snapshot: ApiCartResponse, versionAtStart: number) => {
    if (getSessionVersion() !== versionAtStart) return
    setRawCart({
      items: Array.isArray(snapshot.items) ? snapshot.items : [],
      subtotal: typeof snapshot.subtotal === 'string' ? snapshot.subtotal : '0',
    })
    setCartError(null)
  }, [])

  const clearLocalCart = useCallback(() => {
    setRawCart({ items: [], subtotal: '0' })
    setCartError(null)
    setPendingIds(new Set())
  }, [])

  const refreshCart = useCallback(async () => {
    if (authStatus !== 'authenticated') {
      clearLocalCart()
      return
    }
    const versionAtStart = getSessionVersion()
    setLoading(true)
    try {
      const data = await apiRequest<ApiCartResponse>('/cart', { auth: true })
      applyCartSnapshot(data, versionAtStart)
    } catch (err) {
      if (getSessionVersion() !== versionAtStart) return
      const message = err instanceof ApiError ? err.message : 'Không thể tải giỏ hàng.'
      setCartError(message)
    } finally {
      if (getSessionVersion() === versionAtStart) {
        setLoading(false)
      }
    }
  }, [authStatus, applyCartSnapshot, clearLocalCart])

  useEffect(() => {
    if (authStatus === 'authenticated' && user) {
      void refreshCart()
    } else if (authStatus === 'anonymous') {
      clearLocalCart()
      setLoading(false)
    }
  }, [authStatus, user, sessionVersion, refreshCart, clearLocalCart])

  const addProduct = useCallback(
    async (product: Product, quantity = 1): Promise<boolean> => {
      if (!product.dbId) {
        pushToast('Sản phẩm mẫu này chưa có mã DB để thêm vào giỏ hàng.', 'error')
        return false
      }
      if (authStatus === 'loading') {
        pushToast('Đang khôi phục phiên đăng nhập, vui lòng thử lại sau giây lát.')
        return false
      }
      if (authStatus !== 'authenticated') {
        const currentPath = `${location.pathname}${location.search}`
        pushToast('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.')
        navigate(`/dang-nhap?redirect=${encodeURIComponent(currentPath)}`)
        return false
      }

      const productId = product.dbId
      if (pendingIds.has(productId)) return false

      const versionAtStart = getSessionVersion()
      setPending(productId, true)
      try {
        const data = await apiRequest<ApiCartResponse>('/cart/items', {
          method: 'POST',
          auth: true,
          body: { productId, quantity },
        })
        if (getSessionVersion() !== versionAtStart) return false
        applyCartSnapshot(data, versionAtStart)
        pushToast(`Đã thêm "${product.name}" vào giỏ hàng`)
        return true
      } catch (err) {
        if (getSessionVersion() !== versionAtStart) return false
        if (err instanceof ApiError && err.code === 'INSUFFICIENT_STOCK') {
          pushToast(err.message || 'Số lượng tồn kho không đủ.', 'error')
          void refreshCart()
        } else {
          pushToast(err instanceof ApiError ? err.message : 'Không thể thêm vào giỏ hàng.', 'error')
        }
        return false
      } finally {
        setPending(productId, false)
      }
    },
    [authStatus, location.pathname, location.search, navigate, pendingIds, setPending, applyCartSnapshot, pushToast, refreshCart],
  )

  const updateQuantity = useCallback(
    async (productId: string, quantity: number) => {
      if (authStatus !== 'authenticated' || pendingIds.has(productId)) return
      if (quantity <= 0) {
        const versionAtStart = getSessionVersion()
        setPending(productId, true)
        try {
          await apiRequest<null>(`/cart/items/${encodeURIComponent(productId)}`, {
            method: 'DELETE',
            auth: true,
          })
          if (getSessionVersion() === versionAtStart) {
            await refreshCart()
          }
        } catch (err) {
          pushToast(err instanceof ApiError ? err.message : 'Không thể xóa sản phẩm.', 'error')
        } finally {
          setPending(productId, false)
        }
        return
      }

      const versionAtStart = getSessionVersion()
      setPending(productId, true)
      try {
        const data = await apiRequest<ApiCartResponse>(
          `/cart/items/${encodeURIComponent(productId)}`,
          {
            method: 'PATCH',
            auth: true,
            body: { quantity },
          },
        )
        applyCartSnapshot(data, versionAtStart)
      } catch (err) {
        if (getSessionVersion() !== versionAtStart) return
        if (err instanceof ApiError && err.code === 'INSUFFICIENT_STOCK') {
          pushToast(err.message || 'Số lượng vượt quá tồn kho hiện tại.', 'error')
          void refreshCart()
        } else {
          pushToast(err instanceof ApiError ? err.message : 'Không thể cập nhật số lượng.', 'error')
        }
      } finally {
        setPending(productId, false)
      }
    },
    [authStatus, pendingIds, setPending, applyCartSnapshot, refreshCart, pushToast],
  )

  const removeItem = useCallback(
    async (productId: string) => {
      if (authStatus !== 'authenticated' || pendingIds.has(productId)) return
      const versionAtStart = getSessionVersion()
      setPending(productId, true)
      try {
        await apiRequest<null>(`/cart/items/${encodeURIComponent(productId)}`, {
          method: 'DELETE',
          auth: true,
        })
        if (getSessionVersion() === versionAtStart) {
          await refreshCart()
        }
      } catch (err) {
        pushToast(err instanceof ApiError ? err.message : 'Không thể xóa sản phẩm khỏi giỏ.', 'error')
      } finally {
        setPending(productId, false)
      }
    },
    [authStatus, pendingIds, setPending, refreshCart, pushToast],
  )

  const productByDbId = useMemo(() => {
    const map = new Map<string, Product>()
    for (const p of products) {
      if (p.dbId) map.set(p.dbId, p)
    }
    return map
  }, [products])

  const items = useMemo<CartItem[]>(() => {
    return rawCart.items.map((line) => {
      const matched = productByDbId.get(line.productId)
      const isValidPrice = line.unitPrice !== null && line.lineTotal !== null
      const effectiveStatus: CartItemStatus = !isValidPrice ? 'UNAVAILABLE' : line.status
      return {
        key: line.productId,
        productId: line.productId,
        name: matched?.name ?? `Sản phẩm #${line.productId}`,
        sku: matched?.id,
        quantity: line.quantity,
        availableQuantity: line.availableQuantity,
        status: effectiveStatus,
        unitPriceStr: line.unitPrice,
        lineTotalStr: line.lineTotal,
        image: matched?.image ?? '',
        href: matched ? `/san-pham/${matched.slug}` : '/tim-kiem',
        isInCatalog: Boolean(matched),
      }
    })
  }, [rawCart.items, productByDbId])

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  )

  const canCheckout = useMemo(
    () =>
      authStatus === 'authenticated' &&
      items.length > 0 &&
      items.every((item) => item.status === 'AVAILABLE' && item.unitPriceStr !== null && item.lineTotalStr !== null),
    [authStatus, items],
  )

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotalStr: rawCart.subtotal,
        loading,
        cartError,
        pendingProductIds: pendingIds,
        canCheckout,
        refreshCart,
        addProduct,
        updateQuantity,
        removeItem,
        clearLocalCart,
        notifyMessage: pushToast,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}
