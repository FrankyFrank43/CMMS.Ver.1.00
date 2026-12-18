import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Search, TriangleAlert, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Pill, type PillTone } from '@/components/ui'

/* ------------------------------------------------------------------ dialogs */

export function Modal({
  title,
  sub,
  icon,
  onClose,
  children,
  footer,
  wide = false,
}: {
  title: string
  sub?: string
  icon?: ReactNode
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return createPortal(
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="fixed inset-0 bg-[#020617]/55 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'animate-pop relative flex max-h-[calc(100vh-2rem)] w-full flex-col overflow-hidden rounded-[16px] border border-line bg-surface shadow-[var(--shadow-lg)]',
          wide ? 'max-w-[780px]' : 'max-w-[520px]',
        )}
      >
        <div className="flex shrink-0 items-start gap-3 border-b border-line px-5 py-4">
          {icon ? (
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-brand-soft text-brand">
              {icon}
            </span>
          ) : null}
          <div className="min-w-0">
            <h2 className="text-[15px] font-bold tracking-[-0.02em] text-ink">{title}</h2>
            {sub ? <p className="mt-0.5 text-[11.5px] text-muted">{sub}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto grid size-7 shrink-0 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-ink"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  )
}

export function Drawer({
  title,
  sub,
  onClose,
  children,
  footer,
  side = 'right',
}: {
  title: string
  sub?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  side?: 'left' | 'right'
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return createPortal(
    <div className="fixed inset-0 z-[75]">
      <button
        type="button"
        aria-label="Close panel"
        onClick={onClose}
        className="animate-fade absolute inset-0 bg-[#020617]/45 backdrop-blur-[2px]"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'animate-pop absolute inset-y-0 flex w-full flex-col border-line bg-surface shadow-[var(--shadow-lg)] transition-transform duration-200 ease-out',
          side === 'left' ? 'left-0 max-w-[640px] border-r' : 'right-0 max-w-[680px] border-l',
        )}
      >
        <div className="flex items-start gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-[15px] font-bold tracking-[-0.02em] text-ink">{title}</h2>
            {sub ? <p className="mt-0.5 text-[11.5px] text-muted">{sub}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto grid size-7 shrink-0 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-ink"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">
            {footer}
          </div>
        ) : null}
      </aside>
    </div>,
    document.body,
  )
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  tone = 'danger',
  busy = false,
  onCancel,
  onConfirm,
}: {
  title: string
  message: ReactNode
  confirmLabel?: string
  tone?: 'danger' | 'brand'
  busy?: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      icon={<TriangleAlert className="size-4" />}
      footer={
        <>
          <button type="button" onClick={onCancel} className="btn">
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={cn('btn', tone === 'danger' ? 'btn-primary' : 'btn-primary')}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="text-[12px] leading-relaxed text-muted">{message}</div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ controls */

export function Toggle({
  checked,
  onChange,
  label,
  disabled = false,
  size = 'md',
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
  size?: 'sm' | 'md'
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex shrink-0 items-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'h-[18px] w-[32px]' : 'h-[22px] w-[38px]',
        checked ? 'border-transparent bg-brand-solid' : 'border-line-strong bg-surface-3',
      )}
    >
      <span
        className={cn(
          'absolute rounded-full bg-white shadow-sm transition-all',
          size === 'sm' ? 'size-[12px]' : 'size-4',
          checked
            ? size === 'sm'
              ? 'left-[17px]'
              : 'left-[19px]'
            : size === 'sm'
              ? 'left-[2px]'
              : 'left-[3px]',
        )}
      />
    </button>
  )
}

export function Field({
  label,
  hint,
  htmlFor,
  className,
  children,
}: {
  label: string
  hint?: string
  htmlFor?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="label">
        {label}
      </label>
      {children}
      {hint ? <p className="mt-1 text-[10.5px] leading-snug text-faint">{hint}</p> : null}
    </div>
  )
}

export function SearchBox({
  value,
  onChange,
  placeholder = 'Search…',
  className,
}: {
  value: string
  onChange: (next: string) => void
  placeholder?: string
  className?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <Search className="input-icon size-4" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="input pl-9"
        aria-label={placeholder}
      />
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  items,
  onChange,
  className,
}: {
  value: T
  items: { key: T; label: string; count?: number }[]
  onChange: (next: T) => void
  className?: string
}) {
  return (
    <div className={cn('seg overflow-x-auto', className)}>
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          data-active={value === item.key}
          onClick={() => onChange(item.key)}
          className="whitespace-nowrap"
        >
          {item.label}
          {typeof item.count === 'number' ? (
            <span className="ml-1 text-[10px] font-bold opacity-60">{item.count}</span>
          ) : null}
        </button>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ display */

export function KpiCard({
  label,
  value,
  hint,
  icon,
  tone = 'brand',
  onClick,
}: {
  label: string
  value: ReactNode
  hint?: string
  icon: ReactNode
  tone?: PillTone
  onClick?: () => void
}) {
  const tones: Record<PillTone, string> = {
    brand: 'bg-brand-soft text-brand',
    success: 'bg-success-soft text-success',
    warning: 'bg-warning-soft text-warning',
    danger: 'bg-danger-soft text-danger',
    info: 'bg-info-soft text-info',
    neutral: 'bg-neutral-soft text-muted',
  }
  const inner = (
    <>
      <span className={cn('grid size-9 shrink-0 place-items-center rounded-[10px]', tones[tone])}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[10px] font-bold uppercase tracking-[0.08em] text-faint">{label}</p>
        <p className="mt-0.5 text-[23px] font-bold leading-none tracking-[-0.04em] text-ink">{value}</p>
        {hint ? <p className="mt-1.5 text-[10.5px] leading-snug text-muted">{hint}</p> : null}
      </div>
      {onClick ? <span className="text-[10px] font-semibold text-brand">Open</span> : null}
    </>
  )
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className="card flex flex-row items-start gap-3 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-float"
    >
      {inner}
    </button>
  ) : (
    <div className="card flex flex-row items-start gap-3 p-4">{inner}</div>
  )
}

export function AccountStatusPill({ status }: { status: string }) {
  if (status === 'active') return <Pill tone="success">Active</Pill>
  if (status === 'draft') return <Pill tone="warning">Draft</Pill>
  return <Pill tone="danger">Inactive</Pill>
}

export function StatusPill({ status }: { status: string }) {
  if (status === 'active' || status === 'Active' || status === 'Connected')
    return <Pill tone="success">{status === 'Connected' ? 'Connected' : 'Active'}</Pill>
  if (status === 'Draft' || status === 'draft' || status === 'Not configured')
    return <Pill tone="warning">{status}</Pill>
  if (status === 'Superseded' || status === 'Error') return <Pill tone="danger">{status}</Pill>
  return <Pill tone="neutral">{status}</Pill>
}

export function NoRows({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-[11.5px] text-muted">
        {children}
      </td>
    </tr>
  )
}

export function TableCardShell({
  children,
  footer,
}: {
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <div className="min-w-0">
      <div className="overflow-x-auto">{children}</div>
      {footer ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 text-[10.5px] text-muted">
          {footer}
        </div>
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ utilities */

export function downloadCsv(filename: string, rows: (string | number | boolean | null | undefined)[][]) {
  const escape = (cell: string | number | boolean | null | undefined) => {
    const text = cell === null || cell === undefined ? '' : String(cell)
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const csv = rows.map((row) => row.map(escape).join(',')).join('\r\n')
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function formatDateTime(iso?: string | null) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-MY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatDate(iso?: string | null) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('en-MY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function relativeTime(iso?: string | null) {
  if (!iso) return '—'
  const date = new Date(iso)
  const diff = Date.now() - date.getTime()
  if (Number.isNaN(diff)) return '—'
  const minutes = Math.round(diff / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} d ago`
  return formatDate(iso)
}
