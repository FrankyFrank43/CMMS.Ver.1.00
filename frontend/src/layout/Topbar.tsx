import { useState } from 'react'
import { createPortal } from 'react-dom'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  CircleHelp,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sun,
  UserRound,
} from 'lucide-react'
import { MODULES } from '@/lib/nav'
import { useAuth } from '@/features/auth/auth-context'
import { useTheme } from '@/lib/theme'
import { ROLE_LABELS } from '@/lib/types'
import { Avatar } from '@/components/ui'
import { ProfileDialog } from '@/features/auth/ProfileDialog'
import { useWorkspace } from '@/modules/shared/workspace-context'
import { ROLE_BY_KEY, SELF_STAFF_ID } from '@/modules/shared/workspace-data'

export function Topbar({
  onOpenNav,
  onOpenPalette,
  onOpenHelp,
  collapsed,
  onToggleSidebar,
}: {
  onOpenNav: () => void
  onOpenPalette: () => void
  onOpenHelp: () => void
  collapsed: boolean
  onToggleSidebar: () => void
}) {
  const { profile, demo, signOut } = useAuth()
  const { state: workspace } = useWorkspace()
  const selfStaff = workspace.staff.find(
    (s) =>
      s.id === SELF_STAFF_ID ||
      (profile?.email && s.email.toLowerCase() === profile.email.toLowerCase()),
  )
  const { theme, toggle } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()
  const [profileOpen, setProfileOpen] = useState(false)

  const current = MODULES.find((m) => (m.path === '/' ? location.pathname === '/' : location.pathname.startsWith(m.path)))

  return (
    <header className="sticky top-0 z-30 flex h-[60px] shrink-0 items-center gap-2 border-b border-line bg-surface/85 px-3 backdrop-blur-xl sm:px-5">
      <button
        type="button"
        onClick={onOpenNav}
        className="icon-btn lg:hidden"
        aria-label="Open navigation"
      >
        <Menu className="size-[18px]" />
      </button>

      <button
        type="button"
        onClick={onToggleSidebar}
        className="icon-btn hidden lg:grid"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <PanelLeftOpen className="size-[17px]" /> : <PanelLeftClose className="size-[17px]" />}
      </button>

      <div className="hidden min-w-0 items-center gap-2 text-[11.5px] sm:flex">
        <span className="font-medium text-faint">Workspace</span>
        <span className="text-line-strong">/</span>
        <span className="truncate font-semibold text-ink">{current?.label ?? 'Not found'}</span>
      </div>

      <button
        type="button"
        onClick={onOpenPalette}
        className="group ml-auto flex h-9 w-9 items-center justify-center gap-2 rounded-[10px] border border-line bg-surface-2 text-faint transition-colors hover:border-line-strong hover:text-ink sm:ml-4 sm:w-[220px] sm:justify-start sm:px-3"
      >
        <Search className="size-4 shrink-0" />
        <span className="hidden flex-1 text-left text-[12px] sm:block">Search modules…</span>
        <kbd className="hidden rounded border border-line bg-surface px-1.5 py-0.5 font-sans text-[9.5px] font-semibold text-muted sm:block">
          Ctrl K
        </kbd>
      </button>

      {demo ? (
        <span className="hidden rounded-full border border-amber-300/40 bg-warning-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-warning md:inline">
          Demo
        </span>
      ) : null}

      <div className="ml-auto flex items-center gap-1.5 sm:ml-0">
        <button
          type="button"
          onClick={toggle}
          className="icon-btn"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun className="size-[17px]" /> : <Moon className="size-[17px]" />}
        </button>

        <button
          type="button"
          className="icon-btn relative"
          aria-label="Notifications"
          title="Notifications arrive with the PTW and PM modules"
        >
          <Bell className="size-[17px]" />
          <span className="absolute right-2 top-2 size-1.5 rounded-full bg-danger ring-2 ring-surface" />
        </button>

        <span className="mx-1 hidden h-6 w-px bg-line sm:block" />

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              className="flex h-10 shrink-0 items-center gap-2 rounded-[11px] border border-transparent px-1.5 transition-colors hover:border-line hover:bg-surface-2"
              aria-label="Account menu"
            >
              <Avatar name={profile?.full_name ?? 'User'} src={profile?.avatar_url} />
              <span className="hidden leading-tight lg:block">
                <span className="block max-w-[130px] truncate text-[12px] font-semibold text-ink">
                  {profile?.full_name ?? 'Signed in'}
                </span>
                <span className="block text-left text-[10px] text-muted">
                  {selfStaff?.position || (profile ? ROLE_LABELS[profile.role] : '')}
                </span>
              </span>
              <ChevronDown className="hidden size-3.5 text-faint lg:block" />
            </button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={8}
              className="animate-pop z-50 w-[236px] rounded-[14px] border border-line bg-surface p-1.5 shadow-[var(--shadow-md)]"
            >
              <div className="border-b border-line px-2.5 py-2">
                <p className="truncate text-[12.5px] font-semibold text-ink">{profile?.full_name}</p>
                <p className="truncate text-[10.5px] text-muted">{profile?.email}</p>
                <p className="mt-1 inline-flex rounded bg-brand-soft px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-brand">
                  {(selfStaff && ROLE_BY_KEY[selfStaff.role]?.name) || (profile ? ROLE_LABELS[profile.role] : 'Guest')}
                </p>
              </div>
              <DropdownMenu.Item
                onSelect={() => setProfileOpen(true)}
                className="mt-1 flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] font-medium text-ink-2 outline-none data-[highlighted]:bg-surface-2 data-[highlighted]:text-ink"
              >
                <UserRound className="size-4 text-faint" /> My profile
              </DropdownMenu.Item>
              <DropdownMenu.Item
                onSelect={() => navigate('/master-settings/general')}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] font-medium text-ink-2 outline-none data-[highlighted]:bg-surface-2 data-[highlighted]:text-ink"
              >
                <Settings className="size-4 text-faint" /> Master settings
              </DropdownMenu.Item>
              <DropdownMenu.Item
                onSelect={onOpenHelp}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] font-medium text-ink-2 outline-none data-[highlighted]:bg-surface-2 data-[highlighted]:text-ink"
              >
                <CircleHelp className="size-4 text-faint" /> Help &amp; shortcuts
              </DropdownMenu.Item>
              <DropdownMenu.Separator className="my-1 h-px bg-line" />
              <DropdownMenu.Item
                onSelect={() => void signOut()}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] font-medium text-danger outline-none data-[highlighted]:bg-danger-soft"
              >
                <LogOut className="size-4" /> Sign out
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        {profileOpen
          ? createPortal(<ProfileDialog onClose={() => setProfileOpen(false)} />, document.body)
          : null}
      </div>
    </header>
  )
}
