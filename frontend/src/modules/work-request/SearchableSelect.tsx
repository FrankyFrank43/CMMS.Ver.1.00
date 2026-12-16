import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SelectOption {
  value: string
  label: string
  hint?: string
}

export function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  searchPlaceholder = 'Search by keyword…',
  disabled = false,
  className,
}: {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  searchPlaceholder?: string
  disabled?: boolean
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    if (open) document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  const selected = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.hint && opt.hint.toLowerCase().includes(q)),
    )
  }, [options, query])

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        title={selected?.label ?? placeholder}
        className={cn(
          'flex h-9 w-full items-center justify-between gap-2 rounded-[9px] border border-line bg-surface px-3 text-left text-[12.5px] transition-colors',
          'hover:border-line-strong focus:border-brand focus:outline-none',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <span className={cn('truncate', selected ? 'text-ink' : 'text-faint')}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown className="size-3.5 shrink-0 text-faint" />
      </button>

      {open ? (
        <div className="absolute left-0 right-0 z-[90] mt-1 rounded-[10px] border border-line bg-surface p-1.5 shadow-[var(--shadow-lg)]">
          <div className="relative mb-1.5">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              autoFocus
              className="h-8 w-full rounded-[7px] border border-line bg-surface-2 pl-8 pr-2.5 text-[12px] text-ink placeholder:text-faint focus:border-brand focus:outline-none"
            />
          </div>
          <div className="max-h-52 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="px-2.5 py-2 text-[12px] text-muted">No matching options.</div>
            ) : (
              filtered.map((opt) => {
                const active = opt.value === value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value)
                      setOpen(false)
                      setQuery('')
                    }}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-[7px] px-2.5 py-1.5 text-left text-[12px] transition-colors',
                      active ? 'bg-brand-soft text-brand font-semibold' : 'text-ink hover:bg-surface-2',
                    )}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{opt.label}</div>
                      {opt.hint ? <div className="truncate text-[10.5px] text-muted">{opt.hint}</div> : null}
                    </div>
                    {active ? <Check className="size-3.5 shrink-0 text-brand" /> : null}
                  </button>
                )
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
