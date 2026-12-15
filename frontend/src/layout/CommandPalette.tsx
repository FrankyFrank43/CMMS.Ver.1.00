import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CornerDownLeft, Search, X } from 'lucide-react'
import { MODULES } from '@/lib/nav'
import { cn } from '@/lib/utils'

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return MODULES
    return MODULES.filter(
      (m) =>
        m.label.toLowerCase().includes(q) ||
        m.group.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q),
    )
  }, [query])

  const [prevOpen, setPrevOpen] = useState(open)
  if (prevOpen !== open) {
    setPrevOpen(open)
    if (open) {
      setQuery('')
      setActive(0)
    }
  }

  useEffect(() => {
    if (!open) return
    const id = window.setTimeout(() => inputRef.current?.focus(), 30)
    return () => window.clearTimeout(id)
  }, [open])

  if (!open) return null

  function select(index: number) {
    const target = results[index]
    if (!target) return
    navigate(target.path)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh]">
      <button
        type="button"
        aria-label="Close search"
        onClick={onClose}
        className="absolute inset-0 bg-[#020617]/55 backdrop-blur-sm"
      />
      <div className="animate-pop relative w-full max-w-[560px] overflow-hidden rounded-[16px] border border-line bg-surface shadow-[var(--shadow-lg)]">
        <div className="flex items-center gap-2.5 border-b border-line px-4">
          <Search className="size-4 shrink-0 text-faint" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActive((i) => Math.min(i + 1, results.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((i) => Math.max(i - 1, 0))
              } else if (e.key === 'Enter') {
                e.preventDefault()
                select(active)
              } else if (e.key === 'Escape') {
                onClose()
              }
            }}
            placeholder="Search modules, pages and actions…"
            className="h-[52px] flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-faint"
          />
          <button
            type="button"
            onClick={onClose}
            className="grid size-6 shrink-0 place-items-center rounded-md border border-line text-faint hover:text-ink"
            aria-label="Close search"
          >
            <X className="size-3" />
          </button>
        </div>

        <div className="max-h-[340px] overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="px-3 py-8 text-center text-[12px] text-muted">
              Nothing matches “{query}”. Try “work order” or “assets”.
            </p>
          ) : (
            results.map((module, index) => {
              const Icon = module.icon
              return (
                <button
                  key={module.id}
                  type="button"
                  onMouseEnter={() => setActive(index)}
                  onClick={() => select(index)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left transition-colors',
                    index === active ? 'bg-surface-2' : 'hover:bg-surface-2',
                  )}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-surface text-brand">
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-semibold text-ink">{module.label}</span>
                    <span className="block truncate text-[10.5px] text-muted">{module.group}</span>
                  </span>
                  {index === active ? (
                    <CornerDownLeft className="size-3.5 shrink-0 text-faint" aria-hidden />
                  ) : null}
                </button>
              )
            })
          )}
        </div>

        <div className="flex items-center gap-3 border-t border-line bg-surface-2 px-4 py-2 text-[10px] text-muted">
          <span>
            <kbd className="rounded border border-line bg-surface px-1 font-sans">↑</kbd>{' '}
            <kbd className="rounded border border-line bg-surface px-1 font-sans">↓</kbd> to navigate
          </span>
          <span>
            <kbd className="rounded border border-line bg-surface px-1 font-sans">Enter</kbd> to open
          </span>
          <span className="ml-auto">
            <kbd className="rounded border border-line bg-surface px-1 font-sans">Esc</kbd> to close
          </span>
        </div>
      </div>
    </div>
  )
}
