import { useCallback, useEffect, useState, type ReactNode } from 'react'
import {
  ApiError,
  apiRequest,
  bumpSessionVersion,
  refreshAccessToken,
  setAccessToken,
  subscribeSession,
  type AuthPayload,
  type AuthUser,
} from '../lib/apiClient'
import {
  AuthContext,
  type AuthStatus,
  type LoginInput,
  type RegisterInput,
} from '../hooks/useAuth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<AuthUser | null>(null)
  const [sessionVersion, setSessionVersion] = useState(0)
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    const unsubscribe = subscribeSession((payload, error) => {
      if (payload) {
        setUser(payload.user)
        setStatus('authenticated')
        setAuthError(null)
      } else {
        setUser(null)
        setStatus('anonymous')
        if (error?.code === 'CSRF_ORIGIN_DENIED') {
          setAuthError('Lỗi cấu hình origin/CSRF từ máy chủ (CSRF_ORIGIN_DENIED). Vui lòng kiểm tra CORS_ORIGINS.')
        }
      }
    })

    let active = true
    void refreshAccessToken()
      .then((payload) => {
        if (!active) return
        if (payload) {
          setUser(payload.user)
          setStatus('authenticated')
        } else {
          setUser(null)
          setStatus('anonymous')
        }
      })
      .catch((err: unknown) => {
        if (!active) return
        setUser(null)
        setStatus('anonymous')
        if (err instanceof ApiError && err.code === 'CSRF_ORIGIN_DENIED') {
          setAuthError('Lỗi cấu hình origin/CSRF từ máy chủ (CSRF_ORIGIN_DENIED). Vui lòng kiểm tra CORS_ORIGINS.')
        }
      })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const applySession = useCallback((payload: AuthPayload): AuthUser => {
    const nextVersion = bumpSessionVersion()
    setSessionVersion(nextVersion)
    setAccessToken(payload.accessToken)
    setUser(payload.user)
    setStatus('authenticated')
    setAuthError(null)
    return payload.user
  }, [])

  const login = useCallback(
    async (input: LoginInput): Promise<AuthUser> => {
      const payload = await apiRequest<AuthPayload>('/auth/login', {
        method: 'POST',
        body: {
          email: input.email.trim(),
          password: input.password,
        },
        credentials: 'include',
      })
      return applySession(payload)
    },
    [applySession],
  )

  const register = useCallback(
    async (input: RegisterInput): Promise<AuthUser> => {
      const payload = await apiRequest<AuthPayload>('/auth/register', {
        method: 'POST',
        body: {
          email: input.email.trim(),
          password: input.password,
          fullName: input.fullName.trim(),
          ...(input.phone?.trim() ? { phone: input.phone.trim() } : {}),
        },
        credentials: 'include',
      })
      return applySession(payload)
    },
    [applySession],
  )

  const logout = useCallback(async (): Promise<void> => {
    const nextVersion = bumpSessionVersion()
    setSessionVersion(nextVersion)
    setAccessToken(null)
    setUser(null)
    setStatus('anonymous')
    try {
      await apiRequest<{ loggedOut: boolean }>('/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CSRF_ORIGIN_DENIED') {
        setAuthError('Lỗi cấu hình origin/CSRF khi đăng xuất (CSRF_ORIGIN_DENIED).')
      }
    }
  }, [])

  const clearAuthError = useCallback(() => setAuthError(null), [])

  return (
    <AuthContext.Provider
      value={{
        status,
        user,
        sessionVersion,
        authError,
        login,
        register,
        logout,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
