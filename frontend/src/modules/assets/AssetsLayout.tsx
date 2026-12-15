import { NavLink, Outlet } from 'react-router-dom'
import { Activity, ArrowLeftRight, BarChart3, Box, List, Plus } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { ROLE_LABELS } from '@/lib/types'
import { cn } from '@/lib/utils'

const ASSET_TABS = [
  { to: '/assets/overview', label: 'Overview', icon: BarChart3 },
  { to: '/assets/live-status', label: 'Live Status', icon: Activity },
  { to: '/assets/list', label: 'Asset List', icon: List },
  { to: '/assets/add', label: 'Add Asset', icon: Plus },
  { to: '/assets/operations', label: 'Asset Operations', icon: ArrowLeftRight },
]

const EDIT_ROLES = new Set([
  'admin',
  'system_it_admin',
  'site_champion',
  'maintenance_engineer',
  'superadmin',
  'manager',
])

const APPROVE_ROLES = new Set([
  'admin',
  'system_it_admin',
  'site_champion',
  'maintenance_engineer',
  'engineering_manager',
  'manager',
  'superadmin',
])

export function canEditAssets(role?: string | null): boolean {
  return Boolean(role && EDIT_ROLES.has(role))
}

export function canApproveAssetOps(role?: string | null): boolean {
  return Boolean(role && APPROVE_ROLES.has(role))
}

export function AssetsLayout() {
  const { profile } = useAuth()
  const editable = canEditAssets(profile?.role)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-2.5">
          <span className="brand-gradient grid size-9 place-items-center rounded-[10px] text-white shadow-sm">
            <Box className="size-4" />
          </span>
          <div>
            <h1 className="text-[18px] font-bold tracking-[-0.025em] text-ink">
              Asset Management
            </h1>
            <p className="text-[12px] text-muted">
              Equipment register, live health, buy-off, transfers, swaps, and lifecycle history
            </p>
          </div>
        </div>

        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold',
            editable
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
          )}
        >
          {profile ? ROLE_LABELS[profile.role] : 'Guest'} · {editable ? 'Edit Access' : 'View Only'}
        </span>
      </div>

      <nav className="flex flex-wrap items-center gap-1.5 border-b border-line pb-2">
        {ASSET_TABS.map((tab) => {
          if (tab.to === '/assets/add' && !editable) return null
          const Icon = tab.icon
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                cn(
                  'inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[12.5px] font-semibold transition-colors',
                  isActive
                    ? 'bg-brand text-white shadow-sm'
                    : 'text-muted hover:bg-surface-3 hover:text-ink',
                )
              }
            >
              <Icon className="size-3.5" />
              {tab.label}
            </NavLink>
          )
        })}
      </nav>

      <Outlet />
    </div>
  )
}
