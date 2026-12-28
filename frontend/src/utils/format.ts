export function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatVndString(value: string | null | undefined): string {
  if (typeof value !== 'string' || !/^-?\d+$/.test(value)) return 'Liên hệ'
  try {
    return `${BigInt(value).toLocaleString('vi-VN')} ₫`
  } catch {
    return `${value} ₫`
  }
}

export function calcDiscountPercent(price: number, originalPrice?: number): number | null {
  if (!originalPrice || originalPrice <= price) return null
  return Math.round(((originalPrice - price) / originalPrice) * 100)
}
