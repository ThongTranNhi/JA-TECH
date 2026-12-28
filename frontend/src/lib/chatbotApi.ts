import { apiRequest } from './apiClient'

export type ChatbotIntent = 'PRODUCT_SEARCH' | 'NEEDS_CLARIFICATION' | 'BUILD_PC_UNSUPPORTED'

export interface ChatbotProductCardDto {
  name: string
  slug: string
  price: string
  stockQuantity: number
  availableQuantity: number
  inStock: boolean
  thumbnailUrl: string | null
  productUrl: string
}

export interface ChatbotResponseDto {
  intent: ChatbotIntent
  message: string
  noResult: boolean
  products: ChatbotProductCardDto[]
}

export function queryCatalogChatbot(message: string, signal?: AbortSignal): Promise<ChatbotResponseDto> {
  return apiRequest<ChatbotResponseDto>('/chatbot/query', {
    method: 'POST',
    auth: false,
    body: { message },
    signal,
  })
}
