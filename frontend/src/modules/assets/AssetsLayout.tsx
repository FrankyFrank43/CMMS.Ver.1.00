import { Outlet } from 'react-router-dom'
import { Box } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/features/auth/auth-context'


import { canApproveAssetOpsRole, canEditAssetsRole, getRoleDisplayLabel } from '@/lib/roles'

export function canEditAssets(role?: string | null): boolean {
  return canEditAssetsRole(role)
}

export function canApproveAssetOps(role?: string | null): boolean {
  return canApproveAssetOpsRole(role)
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
          {profile ? getRoleDisplayLabel(profile.role) : 'Guest'} · {editable ? 'Edit Access' : 'View Only'}
        </span>
      </div>

      <Outlet />
    </div>
  )
}
