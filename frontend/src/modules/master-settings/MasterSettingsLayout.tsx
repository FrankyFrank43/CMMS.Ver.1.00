import { Outlet } from 'react-router-dom'
import { PageTitle, Pill } from '@/components/ui'


export function MasterSettingsLayout() {
  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="System · configuration"
        title="Master Settings"
        description="The controlled source of truth for lists, automation, escalation, signatures and audit rules."
        action={
          <div className="flex items-center gap-2">
            <Pill tone="brand">Admin only</Pill>
            <span className="hidden rounded-md border border-line bg-surface px-2 py-1 text-[10px] font-semibold text-muted sm:inline">
              Change controlled
            </span>
          </div>
        }
      />

      <Outlet />
    </div>
  )
}
