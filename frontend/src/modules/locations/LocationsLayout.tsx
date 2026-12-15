import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { Activity, BarChart3, ListTree, MapPin, Plus } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { ROLE_LABELS } from '@/lib/types'
import { cn } from '@/lib/utils'
import { LocationFormModal } from './LocationFormModal'

const LOCATION_TABS = [
  { to: '/locations/overview', label: 'Overview', icon: BarChart3 },
  { to: '/locations/live-status', label: 'Live Status', icon: Activity },
  { to: '/locations/list', label: 'Location List & Hierarchy', icon: ListTree },
]

const EDIT_ALLOWED_ROLES = new Set<string>([
  'admin',
  'system_it_admin',
  'site_champion',
  'maintenance_engineer',
  'superadmin',
  'manager',
])

export function canEditLocations(role?: string | null): boolean {
  if (!role) return false
  return EDIT_ALLOWED_ROLES.has(role)
}

export function LocationsLayout() {
  const { profile } = useAuth()
  const editable = canEditLocations(profile?.role)
  const [addOpen, setAddOpen] = useState(false)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-2.5">
          <span className="brand-gradient grid size-9 place-items-center rounded-[10px] text-white shadow-sm">
            <MapPin className="size-4" />
          </span>
          <div>
            <h1 className="text-[18px] font-bold tracking-[-0.025em] text-ink">
              Location & Area Management
            </h1>
            <p className="text-[12px] text-muted">
              ISO 14224 6-level functional location hierarchy with flexible utility branching
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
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
      </div>

      <nav className="flex flex-wrap items-center gap-1.5 border-b border-line pb-2">
        {LOCATION_TABS.map((tab) => {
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

        {editable ? (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-brand px-3 text-[12px] font-semibold text-white shadow-sm hover:opacity-95"
          >
            <Plus className="size-3.5" />
            Add Location
          </button>
        ) : null}
      </nav>

      <Outlet />

      {addOpen ? (
        <LocationFormModal open={addOpen} onClose={() => setAddOpen(false)} />
      ) : null}
    </div>
  )
}
