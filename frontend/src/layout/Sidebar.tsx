import { NavLink } from 'react-router-dom'
import { ChevronDown, Factory, HelpCircle, ShieldCheck, X } from 'lucide-react'
import { MODULES, NAV_GROUPS } from '@/lib/nav'
import { useAuth } from '@/features/auth/auth-context'
import { useSites } from '@/features/settings/sites-context'
import { useBranding } from '@/features/settings/branding-context'
import { ROLE_LABELS } from '@/lib/types'
import { Avatar } from '@/components/ui'
import { useWorkspace } from '@/modules/shared/workspace-context'
import { SELF_STAFF_ID } from '@/modules/shared/workspace-data'
import { cn } from '@/lib/utils'

export function Sidebar({
  open,
  collapsed,
  onClose,
  onOpenHelp,
}: {
  open: boolean
  collapsed: boolean
  onClose: () => void
  onOpenHelp: () => void
}) {
  const { profile } = useAuth()
  const { activeSite } = useSites()
  const { logo } = useBranding()
  const { state: workspace } = useWorkspace()
  const selfStaff = workspace.staff.find(
    (s) =>
      s.id === SELF_STAFF_ID ||
      (profile?.email && s.email.toLowerCase() === profile.email.toLowerCase()),
  )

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
          'sidebar-surface fixed inset-y-0 left-0 z-50 flex w-[268px] flex-col text-white transition-[width,transform] duration-300 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
          collapsed ? 'lg:w-[76px]' : 'lg:w-[268px]',
        )}
      >
        {/* Brand */}
        <div
          className={cn(
            'flex h-[64px] shrink-0 items-center gap-3 px-4',
            collapsed && 'lg:justify-center lg:px-2',
          )}
        >
          {logo ? (
            <img
              src={logo}
              alt="Company logo"
              className={cn('h-9 w-auto max-w-[170px] object-contain', collapsed && 'lg:max-w-[38px]')}
            />
          ) : (
            <>
              <span className="brand-gradient grid size-9 shrink-0 place-items-center rounded-[11px] shadow-lg shadow-[var(--brand-glow-soft)]">
                <ShieldCheck className="size-[19px]" />
              </span>
              <div className={cn('min-w-0 leading-tight', collapsed && 'lg:hidden')}>
                <p className="truncate text-[14px] font-bold tracking-[-0.02em]">Kossan CMMS</p>
                <p className="truncate text-[10px] text-[#a79a9e]">Maintenance workspace</p>
              </div>
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            className="ml-auto grid size-8 place-items-center rounded-lg text-[#a79a9e] hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Site selector */}
        <div className="px-3 pb-1">
          <button
            type="button"
            className={cn(
              'flex w-full items-center gap-2.5 rounded-[10px] border border-white/[0.08] bg-white/[0.04] px-2.5 py-2 text-left transition-colors hover:bg-white/[0.07]',
              collapsed && 'lg:justify-center lg:px-0',
            )}
            title={activeSite.name}
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-white/[0.07] text-[var(--brand-on-dark)]">
              <Factory className="size-[15px]" />
            </span>
            <span className={cn('min-w-0 flex-1 leading-tight', collapsed && 'lg:hidden')}>
              <span className="block truncate text-[12px] font-semibold text-[#f3ecee]">
                {activeSite.name}
              </span>
              <span className="block truncate text-[9.5px] text-[#a79a9e]">
                {activeSite.code} · Shift A · 07:00 – 19:00
              </span>
            </span>
            <ChevronDown className={cn('size-3.5 shrink-0 text-[#6f6165]', collapsed && 'lg:hidden')} />
          </button>
        </div>

        {/* Nav */}
        <nav className="no-scrollbar flex-1 overflow-y-auto px-3 pb-3">
          {NAV_GROUPS.map((group, groupIndex) => {
            const items = MODULES.filter((m) => m.group === group)
            if (!items.length) return null
            return (
              <div key={group}>
                {collapsed && groupIndex > 0 ? (
                  <div className="mx-2 my-2 hidden h-px bg-white/[0.07] lg:block" aria-hidden />
                ) : null}
                <p className={cn('nav-label', collapsed && 'lg:hidden')}>{group}</p>
                {collapsed ? <div className="hidden lg:block lg:h-2" /> : null}
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon
                    return (
                      <NavLink
                        key={item.id}
                        to={item.path}
                        end={item.path === '/'}
                        onClick={onClose}
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) =>
                          cn(
                            'relative flex h-[37px] items-center gap-2.5 rounded-[9px] px-2.5 text-[12.5px] font-medium text-[#b4a7ab] transition-colors hover:bg-white/[0.055] hover:text-[#f7f1f2]',
                            collapsed && 'lg:justify-center lg:px-0',
                            isActive && 'font-semibold text-white',
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive ? (
                              <span
                                className="absolute -left-3 bottom-2 top-2 w-[3px] rounded-r bg-gradient-to-b from-[var(--brand-on-dark)] to-[var(--brand)] shadow-[0_0_12px_var(--brand-glow)]"
                                aria-hidden
                              />
                            ) : null}
                            <Icon
                              className={cn(
                                'size-[17px] shrink-0 text-[#8f7f83] transition-colors',
                                isActive && 'text-[var(--brand-on-dark)]',
                              )}
                            />
                            <span className={cn('truncate', collapsed && 'lg:hidden')}>{item.label}</span>
                            {item.badge ? (
                              <>
                                <span
                                  className={cn(
                                    'ml-auto inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[9.5px] font-bold',
                                    item.badgeTone === 'danger'
                                      ? 'bg-rose-500/20 text-rose-300'
                                      : 'bg-white/10 text-[#f0dfe2]',
                                    collapsed && 'lg:hidden',
                                  )}
                                >
                                  {item.badge}
                                </span>
                                <span
                                  className={cn(
                                    'absolute right-2 top-2 hidden size-1.5 rounded-full lg:block',
                                    item.badgeTone === 'danger' ? 'bg-rose-400' : 'bg-[var(--brand-on-dark)]',
                                  )}
                                  aria-hidden
                                />
                              </>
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
            title="Help & keyboard shortcuts"
            className={cn(
              'mb-2 flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-[11.5px] font-medium text-[#b4a7ab] transition-colors hover:bg-white/[0.055] hover:text-[#f7f1f2]',
              collapsed && 'lg:justify-center lg:px-0',
            )}
          >
            <HelpCircle className="size-4 text-[#8f7f83]" />
            <span className={cn(collapsed && 'lg:hidden')}>Help &amp; keyboard shortcuts</span>
          </button>
          <div
            className={cn(
              'flex items-center gap-2.5 rounded-[10px] border border-white/[0.06] bg-white/[0.03] px-2.5 py-2',
              collapsed && 'lg:justify-center lg:border-transparent lg:bg-transparent lg:px-0',
            )}
            title={profile?.full_name ?? 'Signed in'}
          >
            <Avatar name={profile?.full_name ?? 'User'} src={profile?.avatar_url} size="sm" />
            <div className={cn('min-w-0 flex-1 leading-tight', collapsed && 'lg:hidden')}>
              <p className="truncate text-[11.5px] font-semibold text-[#f3ecee]">
                {profile?.full_name ?? 'Signed in'}
              </p>
              <p className="truncate text-[9.5px] text-[#a79a9e]">
                {selfStaff?.position || (profile ? ROLE_LABELS[profile.role] : '')}
              </p>
            </div>
            <span
              className={cn('size-1.5 shrink-0 rounded-full bg-emerald-400 live-dot', collapsed && 'lg:hidden')}
              aria-hidden
            />
          </div>
        </div>
      </aside>
    </>
  )
}
