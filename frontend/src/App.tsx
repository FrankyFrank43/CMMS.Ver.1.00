import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { AppShell } from '@/layout/AppShell'
import { LoginPage } from '@/features/auth/LoginPage'
import { useAuth } from '@/features/auth/auth-context'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { ModulePlaceholder } from '@/features/placeholder/ModulePlaceholder'
import { MODULES } from '@/lib/nav'
import { EmptyState } from '@/components/ui'

function BootScreen() {
  return (
    <div className="grid min-h-screen place-items-center bg-bg">
      <div className="flex flex-col items-center gap-3">
        <span className="brand-gradient grid size-12 animate-pulse place-items-center rounded-2xl text-white shadow-lg shadow-indigo-500/30">
          <ShieldCheck className="size-6" />
        </span>
        <div>
          <p className="text-center text-[14px] font-bold tracking-[-0.02em] text-ink">Kossan CMMS</p>
          <p className="text-center text-[11px] text-muted">Loading your workspace…</p>
        </div>
      </div>
    </div>
  )
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <BootScreen />
  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <>{children}</>
}

function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <EmptyState
        icon={<span className="text-[18px] font-bold">404</span>}
        title="Page not found"
        description="That route does not exist in the workspace. Use the search (Ctrl K) to find a module."
      />
    </div>
  )
}

export default function App() {
  const modules = MODULES.filter((module) => module.id !== 'dashboard')

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        {modules.map((module) => (
          <Route key={module.id} path={module.path} element={<ModulePlaceholder module={module} />} />
        ))}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
