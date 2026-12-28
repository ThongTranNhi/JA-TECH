import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Phone, UserRound } from 'lucide-react'
import { ApiError } from '../lib/apiClient'
import { sanitizeInternalRedirect, useAuth } from '../hooks/useAuth'

type AuthMode = 'login' | 'register' | 'recover'

export function AuthPage() {
  const { status, authError, login, register } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const redirectTo = sanitizeInternalRedirect(searchParams.get('redirect'), '/')
  const initialMode: AuthMode = searchParams.get('mode') === 'register' ? 'register' : 'login'

  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    const paramMode = searchParams.get('mode')
    if (paramMode === 'register') setMode('register')
    else if (paramMode === 'login') setMode('login')
  }, [searchParams])

  if (status === 'authenticated') {
    return <Navigate to={redirectTo} replace />
  }

  const switchMode = (next: AuthMode) => {
    setMode(next)
    setNotice('')
    setErrorMsg(null)
    if (next === 'login' || next === 'register') {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.set('mode', next)
      setSearchParams(nextParams, { replace: true })
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice('')
    setErrorMsg(null)

    if (mode === 'recover') {
      setNotice('Tính năng khôi phục mật khẩu qua email chưa được kích hoạt trên môi trường staging.')
      return
    }

    setSubmitting(true)
    try {
      if (mode === 'login') {
        await login({ email, password })
      } else {
        await register({ email, password, fullName, phone })
      }
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Không thể kết nối máy chủ. Vui lòng thử lại.')
    } finally {
      setSubmitting(false)
    }
  }

  const title = mode === 'login' ? 'Chào mừng trở lại' : mode === 'register' ? 'Tạo tài khoản JATech' : 'Khôi phục mật khẩu'

  return (
    <div className="min-h-[calc(100vh-180px)] bg-jt-sand-tint/35 px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl overflow-hidden rounded-[1.75rem] border border-jt-slate/15 bg-white shadow-[0_20px_70px_rgba(20,35,50,0.12)] lg:grid lg:min-h-[610px] lg:grid-cols-[0.92fr_1.08fr]">
        <section className="relative min-h-72 overflow-hidden bg-jt-navy lg:min-h-full" aria-label="Không gian công nghệ JATech">
          <img src="/images/auth/jatech-login-visual.png" alt="Không gian setup PC gaming với máy tính để bàn và laptop trong tông màu JATech" className="absolute inset-0 h-full w-full object-cover object-center" />
          <Link to="/" className="absolute left-5 top-5 inline-flex min-h-10 items-center gap-2 rounded-full border border-jt-sand/25 bg-jt-navy/85 px-4 text-sm font-semibold text-jt-sand shadow-lg backdrop-blur-sm transition-colors hover:bg-jt-burgundy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-sand sm:left-7 sm:top-7">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Về trang chủ
          </Link>
        </section>

        <section className="px-5 py-8 sm:px-10 sm:py-10 lg:px-12 lg:py-12" aria-labelledby="auth-heading">
          <div className="mx-auto max-w-md">
            {mode !== 'recover' ? (
              <div className="grid grid-cols-2 border-b border-jt-slate/20" role="tablist" aria-label="Chọn hình thức tài khoản">
                <button type="button" role="tab" aria-selected={mode === 'login'} onClick={() => switchMode('login')} className={`min-h-11 border-b-2 text-sm font-bold transition-colors ${mode === 'login' ? 'border-jt-burgundy text-jt-burgundy' : 'border-transparent text-jt-slate hover:text-jt-navy'}`}>Đăng nhập</button>
                <button type="button" role="tab" aria-selected={mode === 'register'} onClick={() => switchMode('register')} className={`min-h-11 border-b-2 text-sm font-bold transition-colors ${mode === 'register' ? 'border-jt-burgundy text-jt-burgundy' : 'border-transparent text-jt-slate hover:text-jt-navy'}`}>Tạo tài khoản</button>
              </div>
            ) : (
              <button type="button" onClick={() => switchMode('login')} className="mb-5 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-jt-slate hover:text-jt-navy"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Quay lại đăng nhập</button>
            )}

            <p className="mt-7 text-[11px] font-bold uppercase tracking-[0.17em] text-jt-burgundy">JATech account</p>
            <h2 id="auth-heading" className="mt-2 font-display text-2xl font-extrabold text-jt-navy sm:text-3xl">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-jt-slate">
              {mode === 'login' ? 'Đăng nhập để đồng bộ giỏ hàng, đặt đơn COD và theo dõi đơn hàng.' : mode === 'register' ? 'Tạo tài khoản khách hàng (CUSTOMER) để mua hàng và theo dõi đơn.' : 'Nhập email đã đăng ký để nhận hướng dẫn khôi phục.'}
            </p>

            {(errorMsg || authError) && (
              <p role="alert" className="mt-4 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-medium leading-5 text-red-900">
                {errorMsg || authError}
              </p>
            )}

            <form className="mt-6 space-y-4" onSubmit={(e) => void handleSubmit(e)}>
              {mode === 'register' && (
                <>
                  <label className="block text-sm font-semibold text-jt-navy">Họ và tên
                    <span className="relative mt-1.5 block"><UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-jt-slate" aria-hidden="true" /><input required maxLength={150} autoComplete="name" name="name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-12 w-full rounded-xl border border-jt-slate/25 bg-white pl-10 pr-3 text-sm font-normal text-jt-navy outline-none transition focus:border-jt-burgundy focus:ring-2 focus:ring-jt-burgundy/15" placeholder="Nguyễn Văn A" /></span>
                  </label>
                  <label className="block text-sm font-semibold text-jt-navy">Số điện thoại (tùy chọn)
                    <span className="relative mt-1.5 block"><Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-jt-slate" aria-hidden="true" /><input type="tel" maxLength={30} autoComplete="tel" name="phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-12 w-full rounded-xl border border-jt-slate/25 bg-white pl-10 pr-3 text-sm font-normal text-jt-navy outline-none transition focus:border-jt-burgundy focus:ring-2 focus:ring-jt-burgundy/15" placeholder="0901234567" /></span>
                  </label>
                </>
              )}
              <label className="block text-sm font-semibold text-jt-navy">Email
                <span className="relative mt-1.5 block"><Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-jt-slate" aria-hidden="true" /><input required type="email" autoComplete="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 w-full rounded-xl border border-jt-slate/25 bg-white pl-10 pr-3 text-sm font-normal text-jt-navy outline-none transition focus:border-jt-burgundy focus:ring-2 focus:ring-jt-burgundy/15" placeholder="ban@example.com" /></span>
              </label>
              {mode !== 'recover' && (
                <label className="block text-sm font-semibold text-jt-navy">Mật khẩu
                  <span className="relative mt-1.5 block"><LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-jt-slate" aria-hidden="true" /><input required minLength={8} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} name="password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 w-full rounded-xl border border-jt-slate/25 bg-white pl-10 pr-12 text-sm font-normal text-jt-navy outline-none transition focus:border-jt-burgundy focus:ring-2 focus:ring-jt-burgundy/15" placeholder="Tối thiểu 8 ký tự" /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-jt-slate hover:bg-jt-slate/5"><span className="sr-only">{showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}</span>{showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}</button></span>
                </label>
              )}
              {mode === 'login' && <div className="flex justify-end"><button type="button" onClick={() => switchMode('recover')} className="min-h-9 text-xs font-bold text-jt-burgundy hover:underline">Quên mật khẩu?</button></div>}
              <button type="submit" disabled={submitting || status === 'loading'} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-jt-burgundy px-4 text-sm font-bold text-white transition-colors hover:bg-jt-navy disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jt-burgundy focus-visible:ring-offset-2">
                {submitting ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : mode === 'register' ? 'Tạo tài khoản' : 'Gửi hướng dẫn'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              {notice && <p role="status" className="rounded-xl border border-jt-terracotta/30 bg-jt-terracotta/5 p-3 text-xs leading-5 text-jt-navy">{notice}</p>}
            </form>

            <p className="mt-6 border-t border-jt-slate/15 pt-5 text-center text-xs leading-5 text-jt-slate">Tiếp tục đồng nghĩa bạn đã đọc <Link to="/ho-tro" className="font-semibold text-jt-navy underline underline-offset-2">điều khoản và chính sách bảo mật</Link> của JATech.</p>
            <p className="mt-5 text-center text-xs text-jt-slate">Cần trợ giúp? <Link to="/ho-tro" className="font-bold text-jt-burgundy hover:underline">Liên hệ JATech</Link></p>
          </div>
        </section>
      </div>
    </div>
  )
}
