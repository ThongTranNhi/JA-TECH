export const API_BASE = (import.meta.env.VITE_API_BASE_URL?.trim() || '/api/v1').replace(/\/+$/, '')

export interface AuthRoleSummary {
  id: string
  code: string
  name: string
}

export interface AuthUser {
  id: string
  roleId: string
  email: string
  fullName: string
  phone: string | null
  isActive: boolean
  role: AuthRoleSummary
}

export interface AuthPayload {
  accessToken: string
  expiresIn: number
  user: AuthUser
}

export class ApiError extends Error {
  status: number
  code: string
  details?: unknown
  retryAfterSeconds?: number

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown,
    retryAfterSeconds?: number,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
    this.retryAfterSeconds = retryAfterSeconds
  }
}

export interface PaginationMeta {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface PaginatedResponse<T> {
  data: T
  meta: PaginationMeta
}

interface ApiEnvelope<T> {
  success?: boolean
  data?: T
  meta?: PaginationMeta
  error?: {
    code?: string
    message?: string
    details?: unknown
  }
}

let inMemoryAccessToken: string | null = null
let inFlightRefresh: Promise<AuthPayload | null> | null = null
let sessionVersion = 0

export function getAccessToken(): string | null {
  return inMemoryAccessToken
}

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token
}

export function bumpSessionVersion(): number {
  sessionVersion += 1
  return sessionVersion
}

export function getSessionVersion(): number {
  return sessionVersion
}

type SessionListener = (payload: AuthPayload | null, error?: ApiError) => void
const sessionListeners = new Set<SessionListener>()

export function subscribeSession(listener: SessionListener): () => void {
  sessionListeners.add(listener)
  return () => {
    sessionListeners.delete(listener)
  }
}

function notifySession(payload: AuthPayload | null, error?: ApiError): void {
  for (const listener of sessionListeners) {
    listener(payload, error)
  }
}

async function parseJsonSafe(response: Response): Promise<unknown> {
  if (response.status === 204) return null
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    return null
  }
}

function parseRetryAfter(header: string | null): number | undefined {
  if (!header) return undefined
  const num = Number(header.trim())
  if (Number.isFinite(num) && num >= 0) return Math.ceil(num)
  return undefined
}

function buildApiError(
  status: number,
  body: unknown,
  fallbackMessage: string,
  retryAfterSeconds?: number,
): ApiError {
  if (body && typeof body === 'object') {
    const envelope = body as ApiEnvelope<unknown>
    if (envelope.error) {
      return new ApiError(
        status,
        envelope.error.code || `HTTP_${status}`,
        envelope.error.message || fallbackMessage,
        envelope.error.details,
        retryAfterSeconds,
      )
    }
    const raw = body as { message?: string | string[]; code?: string }
    const msg = Array.isArray(raw.message) ? raw.message.join(', ') : raw.message
    return new ApiError(
      status,
      raw.code || `HTTP_${status}`,
      msg || fallbackMessage,
      undefined,
      retryAfterSeconds,
    )
  }
  return new ApiError(status, `HTTP_${status}`, fallbackMessage, undefined, retryAfterSeconds)
}

function unwrapData<T>(body: unknown): T {
  if (body && typeof body === 'object' && 'data' in body) {
    return (body as ApiEnvelope<T>).data as T
  }
  return body as T
}

/**
 * Single-flight refresh call using the HttpOnly refresh cookie.
 * Concurrent 401 requests share this single Promise.
 */
export async function refreshAccessToken(): Promise<AuthPayload | null> {
  if (inFlightRefresh) return inFlightRefresh

  const versionAtStart = sessionVersion
  inFlightRefresh = (async () => {
    const response = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
    })
    const body = await parseJsonSafe(response)

    if (!response.ok) {
      const err = buildApiError(response.status, body, 'Phiên đăng nhập đã hết hạn.')
      if (versionAtStart === sessionVersion) {
        inMemoryAccessToken = null
        notifySession(null, err)
      }
      if (err.code === 'CSRF_ORIGIN_DENIED' || response.status === 403) {
        throw err
      }
      return null
    }

    const payload = unwrapData<AuthPayload>(body)
    if (versionAtStart !== sessionVersion) {
      return null
    }
    inMemoryAccessToken = payload.accessToken
    notifySession(payload)
    return payload
  })().finally(() => {
    inFlightRefresh = null
  })

  return inFlightRefresh
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  headers?: Record<string, string>
  auth?: boolean
  credentials?: RequestCredentials
  signal?: AbortSignal
}

async function executeRequest(
  path: string,
  options: RequestOptions = {},
  _retried = false,
): Promise<unknown> {
  const {
    method = 'GET',
    body,
    headers = {},
    auth = false,
    credentials = 'same-origin',
    signal,
  } = options

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  const requestHeaders: Record<string, string> = { ...headers }
  if (body !== undefined && !isFormData && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json'
  }
  if (auth && inMemoryAccessToken) {
    requestHeaders.Authorization = `Bearer ${inMemoryAccessToken}`
  }

  const versionAtStart = sessionVersion
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: requestHeaders,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    credentials,
    cache: 'no-store',
    signal,
  })

  if (response.status === 401 && auth && !_retried) {
    const refreshed = await refreshAccessToken()
    if (refreshed && versionAtStart === sessionVersion) {
      return executeRequest(path, options, true)
    }
  }

  const parsed = await parseJsonSafe(response)
  if (!response.ok) {
    throw buildApiError(
      response.status,
      parsed,
      `Yêu cầu thất bại (HTTP ${response.status}).`,
      parseRetryAfter(response.headers.get('Retry-After')),
    )
  }

  return parsed
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const parsed = await executeRequest(path, options)
  return unwrapData<T>(parsed)
}

export async function apiRequestWithMeta<T>(
  path: string,
  options: RequestOptions = {},
): Promise<PaginatedResponse<T>> {
  const parsed = (await executeRequest(path, options)) as ApiEnvelope<T>
  return {
    data: (parsed && 'data' in parsed ? parsed.data : parsed) as T,
    meta: parsed?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 1 },
  }
}
