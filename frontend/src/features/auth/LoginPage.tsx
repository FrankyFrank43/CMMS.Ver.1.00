import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react'
import { useAuth } from './auth-context'

const HERO =
  'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=1200&q=80'

export function LoginPage() {
  const { status, configured, error, signIn, enterDemo, clearError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const from = (location.state as { from?: string } | null)?.from ?? '/'

  useEffect(() => {
    clearError()
  }, [clearError])

  if (status === 'authenticated') {
    return <Navigate to={from} replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    try {
      await signIn(email, password)
      navigate(from, { replace: true })
    } catch {
      // error is surfaced through the auth context
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <div className="relative isolate hidden overflow-hidden bg-[#0b1224] lg:flex lg:flex-col lg:justify-between lg:p-10">
        <img src={HERO} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-45" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#0b1224] via-[#0b1224]/85 to-[#1e1b4b]/60" />

        <div className="flex items-center gap-3 text-white">
          <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-950/50">
            <ShieldCheck className="size-5" />
          </span>
          <div>
            <p className="text-[15px] font-bold tracking-[-0.02em]">Kossan CMMS</p>
            <p className="text-[10.5px] text-indigo-200/80">Maintenance, under control.</p>
          </div>
        </div>

        <div className="max-w-md text-white">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-300">
            Plant 1 · Klang
          </p>
          <h1 className="mt-3 text-[34px] font-bold leading-[1.1] tracking-[-0.035em]">
            Every asset, every job, every shift — in one place.
          </h1>
          <p className="mt-3 text-[13px] leading-relaxed text-slate-300">
            Plan preventive work, triage requests, control permits and keep the lines running with a
            single maintenance system.
          </p>
          <ul className="mt-6 space-y-2.5 text-[12px] text-slate-300">
            {['Live plant health and maintenance KPIs', 'Work orders, PM plans and spare parts', 'Permits, projects and vendor performance'].map(
              (item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white/10 text-indigo-200">
                    <Sparkles className="size-3" />
                  </span>
                  {item}
                </li>
              ),
            )}
          </ul>
        </div>

        <p className="text-[10.5px] text-slate-400">
          © {new Date().getFullYear()} Kossan Rubber Industries Bhd · Internal use only
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[390px] animate-rise">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
              <ShieldCheck className="size-5" />
            </span>
            <div>
              <p className="text-[15px] font-bold tracking-[-0.02em] text-ink">Kossan CMMS</p>
              <p className="text-[10.5px] text-muted">Maintenance, under control.</p>
            </div>
          </div>

          <h2 className="text-[24px] font-bold tracking-[-0.03em] text-ink">Sign in</h2>
          <p className="mt-1 text-[12.5px] text-muted">
            Use your work email to access the maintenance workspace.
          </p>

          {!configured ? (
            <div className="mt-5 rounded-xl border border-warning/30 bg-warning-soft px-3.5 py-3 text-[11.5px] leading-relaxed text-warning">
              <b>Supabase is not linked yet.</b> Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to{' '}
              <code className="font-mono">frontend/.env.local</code>, or explore the interface in demo mode.
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-[11.5px] font-semibold text-ink-2">
                Work email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@kossan.com"
                  className="input pl-9"
                  disabled={!configured}
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-[11.5px] font-semibold text-ink-2">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input pl-9 pr-10"
                  disabled={!configured}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-faint hover:text-ink"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            {error ? (
              <p className="rounded-lg bg-danger-soft px-3 py-2 text-[11.5px] font-medium text-danger">{error}</p>
            ) : null}

            <button
              type="submit"
              disabled={!configured || submitting}
              className="btn btn-primary h-[42px] w-full disabled:cursor-not-allowed"
            >
              {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-wider text-faint">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>

          <button type="button" onClick={enterDemo} className="btn w-full">
            <Sparkles className="size-4 text-brand" />
            Explore demo workspace
          </button>
          <p className="mt-2 text-center text-[10.5px] text-faint">
            Demo mode uses sample data and does not touch Supabase.
          </p>

          <p className="mt-8 text-center text-[10.5px] text-faint">
            Trouble signing in? Contact IT support · ext. 2048
          </p>
        </div>
      </div>
    </div>
  )
}
