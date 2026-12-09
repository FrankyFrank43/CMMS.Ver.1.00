import { NavLink } from 'react-router-dom'
import { ChevronDown, Factory, HelpCircle, ShieldCheck, X } from 'lucide-react'
import { MODULES, NAV_GROUPS } from '@/lib/nav'
import { useAuth } from '@/features/auth/auth-context'
import { ROLE_LABELS } from '@/lib/types'
import { Avatar } from '@/components/ui'
import { cn } from '@/lib/utils'

export function Sidebar({
  open,
  onClose,
  onOpenHelp,
}: {
  open: boolean
  onClose: () => void
  onOpenHelp: () => void
}) {
  const { profile } = useAuth()

  return (
    <>
      {open ? (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-[#020617]/60 backdrop-blur-sm lg:hidden"
        />
      ) : null}

      <aside
        className={cn(
          'sidebar-surface fixed inset-y-0 left-0 z-50 flex w-[268px] flex-col text-white transition-transform duration-300 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Brand */}
        <div className="flex h-[64px] shrink-0 items-center gap-3 px-4">
          <span className="brand-gradient grid size-9 place-items-center rounded-[11px] shadow-lg shadow-indigo-950/50">
            <ShieldCheck className="size-[19px]" />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[14px] font-bold tracking-[-0.02em]">Kossan CMMS</p>
            <p className="truncate text-[10px] text-[#7d8db2]">Maintenance workspace</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto grid size-8 place-items-center rounded-lg text-[#7d8db2] hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Plant selector */}
        <div className="px-3 pb-1">
          <button
            type="button"
            className="flex w-full items-center gap-2.5 rounded-[10px] border border-white/[0.08] bg-white/[0.04] px-2.5 py-2 text-left transition-colors hover:bg-white/[0.07]"
            title="Plant switching arrives with multi-plant support"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-white/[0.07] text-[#a5b4fc]">
              <Factory className="size-[15px]" />
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[12px] font-semibold text-[#e6ecfb]">
                {profile?.plant?.name ?? 'Plant 1 — Klang'}
              </span>
              <span className="block truncate text-[9.5px] text-[#7d8db2]">Shift A · 07:00 – 19:00</span>
            </span>
            <ChevronDown className="size-3.5 shrink-0 text-[#5a6a8e]" />
          </button>
        </div>

        {/* Nav */}
        <nav className="no-scrollbar flex-1 overflow-y-auto px-3 pb-3">
          {NAV_GROUPS.map((group) => {
            const items = MODULES.filter((m) => m.group === group)
            if (!items.length) return null
            return (
              <div key={group}>
                <p className="nav-label">{group}</p>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon
                    return (
                      <NavLink
                        key={item.id}
                        to={item.path}
                        end={item.path === '/'}
                        onClick={onClose}
                        className={({ isActive }) =>
                          cn(
                            'relative flex h-[37px] items-center gap-2.5 rounded-[9px] px-2.5 text-[12.5px] font-medium text-[#9aa9c9] transition-colors hover:bg-white/[0.055] hover:text-[#e6ecfb]',
                            isActive && 'font-semibold text-white',
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive ? (
                              <span
                                className="absolute -left-3 bottom-2 top-2 w-[3px] rounded-r bg-gradient-to-b from-indigo-400 to-violet-400 shadow-[0_0_12px_rgba(129,140,248,0.8)]"
                                aria-hidden
                              />
                            ) : null}
                            <Icon
                              className={cn(
                                'size-[17px] shrink-0 text-[#7d8db2] transition-colors',
                                isActive && 'text-[#a5b4fc]',
                              )}
                            />
                            <span className="truncate">{item.label}</span>
                            {item.badge ? (
                              <span
                                className={cn(
                                  'ml-auto inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[9.5px] font-bold',
                                  item.badgeTone === 'danger'
                                    ? 'bg-rose-500/20 text-rose-300'
                                    : 'bg-indigo-500/25 text-indigo-200',
                                )}
                              >
                                {item.badge}
                              </span>
                            ) : null}
                          </>
                        )}
                      </NavLink>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </nav>

        {/* Footer */}
        <div className="shrink-0 border-t border-white/[0.06] p-3">
          <button
            type="button"
            onClick={onOpenHelp}
            className="mb-2 flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-[11.5px] font-medium text-[#9aa9c9] transition-colors hover:bg-white/[0.055] hover:text-[#e6ecfb]"
          >
            <HelpCircle className="size-4 text-[#7d8db2]" />
            Help &amp; keyboard shortcuts
          </button>
          <div className="flex items-center gap-2.5 rounded-[10px] border border-white/[0.06] bg-white/[0.03] px-2.5 py-2">
            <Avatar name={profile?.full_name ?? 'User'} src={profile?.avatar_url} size="sm" />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[11.5px] font-semibold text-[#e6ecfb]">
                {profile?.full_name ?? 'Signed in'}
              </p>
              <p className="truncate text-[9.5px] text-[#7d8db2]">
                {profile ? ROLE_LABELS[profile.role] : ''}
              </p>
            </div>
            <span className="size-1.5 shrink-0 rounded-full bg-emerald-400 live-dot" aria-hidden />
          </div>
        </div>
      </aside>
    </>
  )
}
