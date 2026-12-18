import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/features/auth/auth-context'
import { LocationFormModal } from './LocationFormModal'


import { canEditLocationsRole, getRoleDisplayLabel } from '@/lib/roles'

export function canEditLocations(role?: string | null): boolean {
  return canEditLocationsRole(role)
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
            {profile ? getRoleDisplayLabel(profile.role) : 'Guest'} · {editable ? 'Edit Access' : 'View Only'}
          </span>
        </div>
      </div>

      <Outlet />

      {addOpen ? (
        <LocationFormModal open={addOpen} onClose={() => setAddOpen(false)} />
      ) : null}
    </div>
  )
}
