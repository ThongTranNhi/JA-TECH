import type { BuildPreset } from './buildPc'
import type { PromotionItem } from './promotions'

export const warrantyStages = ['Đã tiếp nhận', 'Đang kiểm tra', 'Chờ trả thiết bị', 'Hoàn tất'] as const
export const serviceStages = ['Chờ liên hệ', 'Đã hẹn lịch', 'Hoàn tất', 'Đã hủy'] as const

export type Ticket = {
  id: string
  orderId: string
  phone?: string
  serial: string
  device: string
  due: string
  timeline: { stage: number; at: string; note: string }[]
}

export type Appointment = {
  id: string
  name: string
  phone: string
  device: string
  category: string
  location: string
  description: string
  date: string
  status: number
}

export type Campaign = { item: PromotionItem; start: string; end: string; active: boolean }
export type Article = { id: string; title: string; body: string; published: boolean }
export type Operations = {
  tickets: Ticket[]
  appointments: Appointment[]
  presets: BuildPreset[]
  campaigns: Campaign[]
  articles: Article[]
}

export const operationsKey = 'jatech-admin-operations-v1'

export function readOperations(): Operations {
  const empty: Operations = { tickets: [], appointments: [], presets: [], campaigns: [], articles: [] }
  try {
    const raw = localStorage.getItem(operationsKey)
    return raw ? { ...empty, ...JSON.parse(raw) as Partial<Operations> } : empty
  } catch {
    return empty
  }
}

export function saveOperations(change: (data: Operations) => Operations): Operations {
  const next = change(readOperations())
  localStorage.setItem(operationsKey, JSON.stringify(next))
  return next
}

export function operationId(prefix: string): string {
  return prefix + '-' + crypto.randomUUID().slice(0, 8).toUpperCase()
}

export function activeCampaigns() {
  const date = new Date()
  const localDate = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
  return readOperations().campaigns.filter((entry) => entry.active && entry.start <= localDate && entry.end >= localDate).map(({ item }) => item)
}
