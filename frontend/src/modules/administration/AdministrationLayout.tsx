import { Outlet } from 'react-router-dom'
import { PageTitle, Pill } from '@/components/ui'


export function AdministrationLayout() {
  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="System · administration"
        title="Administration & Admin Access"
        description="Accounts, staff structure, role permissions and segregation-of-duties controls."
        action={
          <div className="flex items-center gap-2">
            <Pill tone="danger">Superuser</Pill>
            <span className="hidden rounded-md border border-line bg-surface px-2 py-1 text-[10px] font-semibold text-muted sm:inline">
              Identity: Microsoft Entra ID
            </span>
          </div>
        }
      />

      <Outlet />
    </div>
  )
}
