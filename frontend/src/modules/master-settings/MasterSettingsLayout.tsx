import { NavLink, Outlet } from 'react-router-dom'
import {
  BellRing,
  Database,
  FileDigit,
  Fingerprint,
  KeyRound,
  ScrollText,
  SlidersHorizontal,
  Workflow,
} from 'lucide-react'
import { PageTitle, Pill } from '@/components/ui'
import { cn } from '@/lib/utils'

const TABS = [
  { to: 'master-data', label: 'Master Data', icon: Database },
  { to: 'general', label: 'General', icon: SlidersHorizontal },
  { to: 'rules', label: 'Rules & Automation', icon: Workflow },
  { to: 'notifications', label: 'Notifications', icon: BellRing },
  { to: 'reauth', label: 'Re-auth & E-Signature', icon: Fingerprint },
  { to: 'audit-config', label: 'Audit Trail', icon: ScrollText },
  { to: 'document-no', label: 'Document No.', icon: FileDigit },
  { to: 'password-policy', label: 'Password & Identity', icon: KeyRound },
]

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

      <nav
        aria-label="Master settings sections"
        className="no-scrollbar flex gap-1 overflow-x-auto rounded-[12px] border border-line bg-surface p-1.5 shadow-[var(--shadow-xs)]"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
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
