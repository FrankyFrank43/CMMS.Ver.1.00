import { NavLink, Outlet } from 'react-router-dom'
import { LayoutDashboard, Network, ShieldCheck, UserPlus, UsersRound } from 'lucide-react'
import { PageTitle, Pill } from '@/components/ui'
import { cn } from '@/lib/utils'

const TABS = [
  { to: '/administration', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/administration/staff', label: 'Staff Records', icon: UsersRound, end: false },
  { to: '/administration/staff/new', label: 'Add New Staff', icon: UserPlus, end: false },
  { to: '/administration/hierarchy', label: 'Staff Hierarchy', icon: Network, end: false },
  { to: '/administration/user-access', label: 'User Access', icon: ShieldCheck, end: false },
]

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

      <nav
        aria-label="Administration sections"
        className="no-scrollbar flex gap-1 overflow-x-auto rounded-[12px] border border-line bg-surface p-1.5 shadow-[var(--shadow-xs)]"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  'flex h-[36px] shrink-0 items-center gap-2 rounded-[9px] border border-transparent px-3 text-[12px] font-semibold transition-colors',
                  isActive
                    ? 'border-brand/15 bg-brand-soft text-brand'
                    : 'text-muted hover:bg-surface-2 hover:text-ink',
                )
              }
            >
              <Icon className="size-[15px]" />
              {tab.label}
            </NavLink>
          )
        })}
      </nav>

      <Outlet />
    </div>
  )
}
