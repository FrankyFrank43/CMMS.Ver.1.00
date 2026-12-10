import { useRef, useState, type ChangeEvent } from 'react'
import { ImageUp, Palette, RotateCcw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardBody, CardHeader, Pill } from '@/components/ui'
import { BrandMark } from '@/components/brand-logo'
import { useBranding } from '@/features/settings/branding-context'
import { useSites } from '@/features/settings/sites-context'
import { BRAND_PRESETS, DEFAULT_ACCENT, isHexColor, normalizeHex } from '@/lib/brand'
import { cn } from '@/lib/utils'

const MAX_LOGO_BYTES = 512 * 1024

export function BrandIdentityCard() {
  const { logo, accent, shades, setLogo, setAccent, reset } = useBranding()
  const { activeSite } = useSites()
  const fileRef = useRef<HTMLInputElement>(null)
  const [hex, setHex] = useState(accent)

  function handleLogo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast.error('Unsupported file', { description: 'Use a PNG, JPEG or WebP image.' })
      return
    }
    if (file.size > MAX_LOGO_BYTES) {
      toast.error('Logo is too large', { description: 'Keep the file under 512 KB.' })
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      setLogo(String(reader.result))
      toast.success('Logo updated', { description: 'The new mark is now used across the workspace.' })
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsDataURL(file)
  }

  function commitHex(value: string) {
    setHex(value)
    if (isHexColor(value)) setAccent(normalizeHex(value))
  }

  function resetBranding() {
    reset()
    setHex(DEFAULT_ACCENT)
    toast.success('Branding reset', { description: 'Kossan red and the default mark are back.' })
  }

  return (
    <Card>
      <CardHeader
        title="Brand identity"
        sub="Logo and accent colour for buttons, links, charts and navigation."
        action={
          <button type="button" onClick={resetBranding} className="btn btn-sm">
            <RotateCcw className="size-3.5" /> Reset branding
          </button>
        }
      />
      <CardBody className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <div>
            <p className="label">Company logo</p>
            <div className="flex items-center gap-3 rounded-[12px] border border-line bg-surface-2 p-3">
              <div className="grid h-[58px] min-w-[92px] place-items-center rounded-[10px] border border-line bg-surface px-3">
                <BrandMark size="md" className="max-h-9" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-semibold text-ink">
                  {logo ? 'Custom logo uploaded' : 'Default Kossan mark'}
                </p>
                <p className="mt-0.5 text-[10.5px] leading-snug text-muted">
                  PNG, JPEG or WebP · transparent background · under 512 KB.
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-sm">
                    <ImageUp className="size-3.5" /> Upload logo
                  </button>
                  {logo ? (
                    <button
                      type="button"
                      onClick={() => {
                        setLogo(null)
                        toast.success('Logo removed')
                      }}
                      className="btn btn-ghost btn-sm text-danger hover:text-danger"
                    >
                      <Trash2 className="size-3.5" /> Remove
                    </button>
                  ) : null}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogo}
                  className="hidden"
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <p className="label mb-0">Theme colour</p>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted">
                <Palette className="size-3" /> Contrast tuned automatically
              </span>
            </div>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {BRAND_PRESETS.map((preset) => {
                const active = normalizeHex(accent) === normalizeHex(preset.value)
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => {
                      setAccent(preset.value)
                      setHex(normalizeHex(preset.value))
                    }}
                    title={preset.name}
                    className={cn(
                      'group flex flex-col items-center gap-1.5 rounded-[10px] border p-1.5 transition-all',
                      active ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:border-line-strong',
                    )}
                  >
                    <span
                      className="size-7 rounded-full border border-black/10 shadow-inner"
                      style={{ background: preset.value }}
                    />
                    <span className="w-full truncate text-center text-[9px] font-semibold text-muted">
                      {preset.name}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <label className="relative size-[38px] shrink-0 cursor-pointer overflow-hidden rounded-[10px] border border-line">
                <input
                  type="color"
                  value={normalizeHex(accent)}
                  onChange={(event) => commitHex(event.target.value)}
                  className="absolute -inset-2 size-[60px] cursor-pointer border-0 bg-transparent p-0"
                  aria-label="Pick a custom theme colour"
                />
              </label>
              <input
                value={hex}
                onChange={(event) => commitHex(event.target.value)}
                onBlur={() => setHex(accent)}
                className="input h-[38px] font-mono text-[12px] uppercase"
                aria-label="Theme colour hex value"
                spellCheck={false}
              />
              <button
                type="button"
                onClick={() => {
                  setAccent(DEFAULT_ACCENT)
                  setHex(DEFAULT_ACCENT)
                }}
                className="btn btn-sm shrink-0"
                title="Back to Kossan red"
              >
                Kossan red
              </button>
            </div>
            {!isHexColor(hex) ? (
              <p className="mt-1.5 text-[10.5px] font-medium text-danger">Use a hex value such as #E31B23.</p>
            ) : null}
          </div>
        </div>

        <div className="space-y-3">
          <div className="rounded-[12px] border border-line bg-surface-2 p-3">
            <div className="flex items-center gap-2">
              <BrandMark size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11.5px] font-bold text-ink">Kossan CMMS</p>
                <p className="truncate text-[9.5px] text-muted">{activeSite.name}</p>
              </div>
              <Pill tone="brand">Preview</Pill>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="btn btn-primary btn-sm pointer-events-none">New work order</span>
              <span className="btn btn-soft btn-sm pointer-events-none">Secondary</span>
              <span className="inline-flex h-2 w-16 overflow-hidden rounded-full bg-surface-3">
                <span
                  className="h-full w-2/3 rounded-full"
                  style={{ background: `linear-gradient(90deg, ${shades.solid}, ${shades.solid600})` }}
                />
              </span>
            </div>
            <div className="mt-3 flex items-end gap-1.5" aria-hidden>
              {[42, 58, 36, 70, 52, 84, 64].map((height, index) => (
                <span
                  key={index}
                  className="w-full rounded-t-sm"
                  style={{ height, background: index === 5 ? shades.solid : shades.soft2 }}
                />
              ))}
            </div>
            <div
              className="mt-3 flex items-center gap-2 rounded-lg px-2.5 py-2 text-[10px] font-semibold text-white"
              style={{ background: `linear-gradient(135deg, ${shades.solid600}, ${shades.solid})` }}
            >
              <span className="grid size-5 place-items-center rounded bg-white/15">K</span>
              Sidebar accent sample
            </div>
          </div>

          <p className="rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-[10.5px] leading-relaxed text-muted">
            The accent is stored in this browser and applied instantly. When Supabase is linked, the logo moves to
            Storage and the colour to a workspace settings table.
          </p>
        </div>
      </CardBody>
    </Card>
  )
}
