import type { ReactNode } from 'react'
import { cn, initials } from '@/lib/utils'

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section
      className={cn(
        'flex min-w-0 flex-col overflow-hidden rounded-[18px] border border-line bg-surface shadow-[var(--shadow-xs)]',
        className,
      )}
    >
      {children}
    </section>
  )
}

export function CardHeader({
  title,
  sub,
  action,
  className,
}: {
  title: ReactNode
  sub?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <header className={cn('flex items-start gap-3 px-5 pt-4', className)}>
      <div className="min-w-0">
        <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">{title}</h3>
        {sub ? <p className="mt-0.5 text-[11.5px] text-muted">{sub}</p> : null}
      </div>
      {action ? <div className="ml-auto flex shrink-0 items-center gap-2">{action}</div> : null}
    </header>
  )
}

export function CardBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('grow p-5 pt-4', className)}>{children}</div>
}

export type PillTone = 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'

const PILL_TONES: Record<PillTone, string> = {
  brand: 'bg-brand-soft text-brand',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
  neutral: 'bg-neutral-soft text-muted',
}

export function Pill({
  tone = 'neutral',
  plain = false,
  children,
  className,
}: {
  tone?: PillTone
  plain?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-[10.5px] font-semibold',
        PILL_TONES[tone],
        className,
      )}
    >
      {plain ? null : <span className="size-[5px] shrink-0 rounded-full bg-current" />}
      {children}
    </span>
  )
}

export function Avatar({
  name,
  src,
  size = 'md',
  className,
}: {
  name: string
  src?: string | null
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const sizes = { sm: 'size-[26px]', md: 'size-8', lg: 'size-10' }
  return src ? (
    <img
      src={src}
      alt={name}
      className={cn('shrink-0 rounded-full border-2 border-surface bg-surface-3 object-cover', sizes[size], className)}
    />
  ) : (
    <span
      className={cn(
        'grid shrink-0 place-items-center rounded-full border-2 border-surface bg-brand-soft text-[10px] font-bold text-brand',
        sizes[size],
        className,
      )}
      aria-hidden
    >
      {initials(name)}
    </span>
  )
}

export function PageTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand">{eyebrow}</p>
        ) : null}
        <h1 className="mt-1 text-[24px] font-bold tracking-[-0.03em] text-ink">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-[12.5px] text-muted">{description}</p> : null}
      </div>
      {action ? <div className="ml-auto flex items-center gap-2">{action}</div> : null}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-11 text-center">
      <span className="grid size-[46px] place-items-center rounded-[14px] border border-line bg-surface-2 text-faint">
        {icon}
      </span>
      <div>
        <p className="text-[13.5px] font-semibold text-ink">{title}</p>
        {description ? <p className="mt-1 max-w-sm text-[12px] text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}
