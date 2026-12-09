import { ShieldCheck } from 'lucide-react'
import { useBranding } from '@/features/settings/branding-context'
import { cn } from '@/lib/utils'

const MARK_SIZES = {
  sm: 'size-8 rounded-[9px]',
  md: 'size-9 rounded-[11px]',
  lg: 'size-10 rounded-xl',
  xl: 'size-12 rounded-2xl',
} as const

export function BrandMark({
  size = 'md',
  compact = false,
  className,
}: {
  size?: keyof typeof MARK_SIZES
  compact?: boolean
  className?: string
}) {
  const { logo } = useBranding()

  if (logo) {
    return (
      <img
        src={logo}
        alt="Company logo"
        className={cn(
          'w-auto shrink-0 object-contain',
          compact ? 'max-h-8 max-w-[40px]' : 'max-h-10 max-w-[180px]',
          className,
        )}
      />
    )
  }

  return (
    <span
      className={cn(
        'brand-gradient grid shrink-0 place-items-center text-white shadow-lg shadow-[var(--brand-glow-soft)]',
        MARK_SIZES[size],
        className,
      )}
      aria-hidden
    >
      <ShieldCheck className="size-[52%]" />
    </span>
  )
}
