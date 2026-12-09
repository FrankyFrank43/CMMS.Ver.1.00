import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Keyboard, X } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { CommandPalette } from './CommandPalette'
import { useSites } from '@/features/settings/sites-context'
import { cn } from '@/lib/utils'

const SIDEBAR_KEY = 'cmms-sidebar-collapsed'

const SHORTCUTS = [
  { keys: 'Ctrl + K', action: 'Open module search' },
  { keys: 'Esc', action: 'Close search or dialog' },
  { keys: '↑ / ↓', action: 'Move through search results' },
  { keys: 'Enter', action: 'Open the highlighted module' },
]

function readCollapsed() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === '1'
  } catch {
    return false
  }
}

export function AppShell() {
  const [navOpen, setNavOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const { activeSite } = useSites()
  const location = useLocation()

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_KEY, collapsed ? '1' : '0')
    } catch {
      // ignore
    }
  }, [collapsed])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
      }
      if (event.key === 'Escape') {
        setPaletteOpen(false)
        setHelpOpen(false)
        setNavOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [location.pathname])

  return (
    <div className="min-h-screen bg-bg">
      <Sidebar
        open={navOpen}
        collapsed={collapsed}
        onClose={() => setNavOpen(false)}
        onOpenHelp={() => setHelpOpen(true)}
      />

      <div
        className={cn(
          'flex min-h-screen flex-col transition-[padding] duration-300',
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-[268px]',
        )}
      >
        <Topbar
          onOpenNav={() => setNavOpen(true)}
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenHelp={() => setHelpOpen(true)}
          collapsed={collapsed}
          onToggleSidebar={() => setCollapsed((current) => !current)}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-4 sm:px-5 sm:py-5">
          <div className="page-stagger">
            <Outlet />
          </div>
        </main>

        <footer className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center gap-2 px-4 pb-5 text-[10.5px] text-faint sm:px-5">
          <span>Kossan CMMS · v0.1.0</span>
          <span className="hidden sm:inline">·</span>
          <span>{activeSite.name}</span>
          <span className="ml-auto">Internal use only · © {new Date().getFullYear()} Kossan Rubber Industries</span>
        </footer>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      {helpOpen ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center px-4">
          <button
            type="button"
            aria-label="Close help"
            onClick={() => setHelpOpen(false)}
            className="absolute inset-0 bg-[#020617]/55 backdrop-blur-sm"
          />
          <div className="animate-pop relative w-full max-w-[420px] rounded-[16px] border border-line bg-surface p-5 shadow-[var(--shadow-lg)]">
            <div className="flex items-start gap-3">
              <span className="grid size-9 place-items-center rounded-[10px] bg-brand-soft text-brand">
                <Keyboard className="size-4" />
              </span>
              <div>
                <h2 className="text-[15px] font-bold tracking-[-0.02em] text-ink">Keyboard shortcuts</h2>
                <p className="mt-0.5 text-[11.5px] text-muted">Move around the workspace without the mouse.</p>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="ml-auto grid size-7 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-ink"
                aria-label="Close"
              >
                <X className="size-4" />
              </button>
            </div>
            <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
              {SHORTCUTS.map((shortcut) => (
                <li key={shortcut.keys} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <span className="text-[12px] text-ink-2">{shortcut.action}</span>
                  <kbd className="shrink-0 rounded-md border border-line bg-surface-2 px-2 py-1 font-sans text-[10px] font-semibold text-muted">
                    {shortcut.keys}
                  </kbd>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[10.5px] leading-relaxed text-faint">
              Use the panel icon in the top bar to collapse the sidebar to icons. Module content for
              calendar, PM, requests, assets and the rest will be built next.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  )
}
