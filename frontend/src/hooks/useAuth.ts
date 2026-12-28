import { createContext, useContext } from 'react'
import type { AuthUser } from '../lib/apiClient'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export interface RegisterInput {
  email: string
  password: string
  fullName: string
  phone?: string
}

export interface LoginInput {
  email: string
  password: string
}

export interface AuthContextValue {
  status: AuthStatus
  user: AuthUser | null
  sessionVersion: number
  authError: string | null
  login: (input: LoginInput) => Promise<AuthUser>
  register: (input: RegisterInput) => Promise<AuthUser>
  logout: () => Promise<void>
  clearAuthError: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

/** Accepts only same-origin internal paths starting with a single slash. */
export function sanitizeInternalRedirect(raw: string | null | undefined, fallback = '/'): string {
  if (!raw) return fallback
  const trimmed = raw.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback
  }
  return trimmed
}
