import React, { createContext, useState, useEffect, useCallback } from 'react'

export interface CartItem {
  key: string
  productId: string
  name: string
  variantLabel?: string
  price: number
  quantity: number
  image: string
  href: string
  isCustomBuild?: boolean
  buildSummary?: string[]
}

interface ToastMessage {
  id: number
  text: string
}

interface CartContextValue {
  items: CartItem[]
  totalCount: number
  subtotal: number
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void
  updateQuantity: (key: string, quantity: number) => void
  removeItem: (key: string) => void
  clearCart: () => void
  toasts: ToastMessage[]
  dismissToast: (id: number) => void
}

export const CartContext = createContext<CartContextValue | null>(null)

const STORAGE_KEY = 'jatech-demo-cart-v1'

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? (JSON.parse(raw) as CartItem[]) : []
    } catch {
      return []
    }
  })

  const [toasts, setToasts] = useState<ToastMessage[]>([])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Ignore storage quota errors in demo
    }
  }, [items])

  const pushToast = useCallback((text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    setToasts((prev) => [...prev, { id, text }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3200)
  }, [])

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const addItem = useCallback(
    (item: Omit<CartItem, 'quantity'>, quantity = 1) => {
      setItems((prev) => {
        const existing = prev.find((i) => i.key === item.key)
        if (existing) {
          return prev.map((i) =>
            i.key === item.key ? { ...i, quantity: i.quantity + quantity } : i
          )
        }
        return [...prev, { ...item, quantity }]
      })
      pushToast(`Đã thêm "${item.name}" vào giỏ hàng`)
    },
    [pushToast]
  )

  const updateQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.key !== key))
      return
    }
    setItems((prev) =>
      prev.map((i) => (i.key === key ? { ...i, quantity } : i))
    )
  }, [])

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key))
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
  }, [])

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0)
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0)

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotal,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}
