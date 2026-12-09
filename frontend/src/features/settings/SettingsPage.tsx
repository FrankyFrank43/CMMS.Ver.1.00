import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  Building2,
  Check,
  Database,
  ImageUp,
  MapPin,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardBody, CardHeader, PageTitle, Pill } from '@/components/ui'
import { BrandMark } from '@/components/brand-logo'
import { useBranding } from './branding-context'
import { useSites, type Site } from './sites-context'
import { BRAND_PRESETS, DEFAULT_ACCENT, isHexColor, normalizeHex } from '@/lib/brand'
import { cn } from '@/lib/utils'

const MAX_LOGO_BYTES = 512 * 1024

export function SettingsPage() {
  const { logo, accent, shades, setLogo, setAccent, reset } = useBranding()
  const { sites, activeSite, addSite, updateSite, removeSite, setActiveSite } = useSites()

  const fileRef = useRef<HTMLInputElement>(null)
  const [hex, setHex] = useState(accent)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Site | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Site | null>(null)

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
    <div className="space-y-4">
      <PageTitle
        eyebrow="System · settings"
        title="Settings & Admin Access"
        description="Brand identity, theme colours and the site list used across the maintenance workspace."
        action={
          <button type="button" onClick={resetBranding} className="btn">
            <RotateCcw className="size-4" /> Reset branding
          </button>
        }
      />

      <div className="grid items-start gap-3 xl:grid-cols-12">
        {/* Branding */}
        <Card className="xl:col-span-5">
          <CardHeader title="Brand identity" sub="Logo and accent colour for buttons, links, charts and navigation." />
          <CardBody className="space-y-5">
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
                  Logo red
                </button>
              </div>
              {!isHexColor(hex) ? (
                <p className="mt-1.5 text-[10.5px] font-medium text-danger">Use a hex value such as #E31B23.</p>
              ) : null}
            </div>

            {/* Live preview */}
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
            </div>

            <p className="rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-[10.5px] leading-relaxed text-muted">
              The accent is stored in this browser and applied instantly. When Supabase is linked, the logo
              moves to Storage and the colour to a workspace settings table.
            </p>
          </CardBody>
        </Card>

        {/* Sites */}
        <Card className="xl:col-span-7">
          <CardHeader
            title="Site list"
            sub="Sites available in the workspace switcher. Codes must be unique."
            action={
              <button
                type="button"
                onClick={() => {
                  setEditing(null)
                  setDialogOpen(true)
                }}
                className="btn btn-primary btn-sm"
              >
                <Plus className="size-3.5" /> Add site
              </button>
            }
            className="pb-4"
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-[12px]">
              <thead>
                <tr>
                  {['Code', 'Site name', 'Status', ''].map((head) => (
                    <th
                      key={head}
                      className="border-y border-line bg-surface-2 px-4 py-2 text-left text-[9.5px] font-bold uppercase tracking-[0.07em] text-faint"
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sites.map((site) => (
                  <tr key={site.id} className="border-b border-line last:border-0 hover:bg-surface-2">
                    <td className="px-4 py-3">
                      <span className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-ink-2">
                        {site.code}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{site.name}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-[10px] text-faint">
                        <MapPin className="size-3" /> {site.address || 'No address'}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {site.isActive ? (
                        <Pill tone="success">Active</Pill>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSite(site.id)
                            toast.success(`${site.name} is now active`)
                          }}
                          className="text-[10.5px] font-semibold text-brand hover:underline"
                        >
                          Set active
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(site)
                            setDialogOpen(true)
                          }}
                          className="icon-btn icon-btn--sm"
                          aria-label={`Edit ${site.name}`}
                          title="Edit site"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(site)}
                          className="icon-btn icon-btn--sm hover:border-danger/30 hover:bg-danger-soft hover:text-danger"
                          aria-label={`Delete ${site.name}`}
                          title="Delete site"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center gap-2 border-t border-line px-4 py-3 text-[10.5px] text-muted">
            <Building2 className="size-3.5 text-faint" />
            {sites.length} site{sites.length === 1 ? '' : 's'} configured · active site drives the sidebar
            selector and new records.
          </div>
        </Card>
      </div>

      <Card>
        <CardBody className="flex flex-wrap items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-brand-soft text-brand">
            <Database className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-bold text-ink">Where these settings live today</p>
            <p className="mt-0.5 max-w-3xl text-[11px] leading-relaxed text-muted">
              Logo, accent colour and the site list are saved in this browser so the interface is fully
              configurable before the database is linked. The Supabase migration already seeds{' '}
              <b className="text-ink-2">Site 1 — Klang</b>; a later migration will add a workspace settings
              table, logo storage and admin-only write policies.
            </p>
          </div>
          <span className="rounded-md border border-line bg-surface-2 px-2 py-1 text-[10px] font-semibold text-muted">
            Admin only
          </span>
        </CardBody>
      </Card>

      {dialogOpen ? (
        <SiteDialog
          site={editing}
          onClose={() => setDialogOpen(false)}
          onSave={(input) => {
            try {
              if (editing) {
                updateSite(editing.id, input)
                toast.success('Site updated', { description: `${input.name} saved.` })
              } else {
                addSite(input)
                toast.success('Site added', { description: `${input.name} is now in the site list.` })
              }
              setDialogOpen(false)
            } catch (error) {
              return error instanceof Error ? error.message : 'Could not save the site.'
            }
            return null
          }}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDelete
          site={deleteTarget}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            try {
              removeSite(deleteTarget.id)
              toast.success('Site removed', { description: `${deleteTarget.name} was deleted.` })
              setDeleteTarget(null)
            } catch (error) {
              toast.error(error instanceof Error ? error.message : 'Could not remove the site.')
            }
          }}
        />
      ) : null}
    </div>
  )
}

function SiteDialog({
  site,
  onClose,
  onSave,
}: {
  site: Site | null
  onClose: () => void
  onSave: (input: { code: string; name: string; address: string; isActive: boolean }) => string | null
}) {
  const [code, setCode] = useState(site?.code ?? '')
  const [name, setName] = useState(site?.name ?? '')
  const [address, setAddress] = useState(site?.address ?? '')
  const [isActive, setIsActive] = useState(site?.isActive ?? true)
  const [error, setError] = useState<string | null>(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    const result = onSave({ code, name, address, isActive })
    if (result) setError(result)
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center px-4">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-[#020617]/55 backdrop-blur-sm" />
      <form
        onSubmit={submit}
        className="animate-pop relative w-full max-w-[440px] rounded-[16px] border border-line bg-surface p-5 shadow-[var(--shadow-lg)]"
      >
        <div className="flex items-start gap-3">
          <span className="grid size-9 place-items-center rounded-[10px] bg-brand-soft text-brand">
            <Building2 className="size-4" />
          </span>
          <div>
            <h2 className="text-[15px] font-bold tracking-[-0.02em] text-ink">
              {site ? 'Edit site' : 'Add site'}
            </h2>
            <p className="mt-0.5 text-[11.5px] text-muted">
              Site codes appear on work orders, assets and reports.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto grid size-7 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-ink"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[120px_1fr]">
          <div>
            <label htmlFor="site-code" className="label">
              Site code
            </label>
            <input
              id="site-code"
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              placeholder="SITE2"
              className="input font-mono uppercase"
              required
              maxLength={12}
            />
          </div>
          <div>
            <label htmlFor="site-name" className="label">
              Site name
            </label>
            <input
              id="site-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Site 2 — Shah Alam"
              className="input"
              required
              maxLength={80}
            />
          </div>
        </div>

        <div className="mt-3">
          <label htmlFor="site-address" className="label">
            Address
          </label>
          <input
            id="site-address"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder="City, state, country"
            className="input"
            maxLength={160}
          />
        </div>

        <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-[10px] border border-line bg-surface-2 px-3 py-2.5">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
            className="mt-0.5 size-4 accent-[var(--brand)]"
          />
          <span>
            <span className="block text-[11.5px] font-semibold text-ink">Make this the active site</span>
            <span className="block text-[10.5px] text-muted">
              The active site is shown in the sidebar and used for new records.
            </span>
          </span>
        </label>

        {error ? (
          <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p>
        ) : null}

        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn">
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            <Check className="size-4" /> {site ? 'Save changes' : 'Add site'}
          </button>
        </div>
      </form>
    </div>
  )
}

function ConfirmDelete({
  site,
  onCancel,
  onConfirm,
}: {
  site: Site
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center px-4">
      <button type="button" aria-label="Close" onClick={onCancel} className="absolute inset-0 bg-[#020617]/55 backdrop-blur-sm" />
      <div className="animate-pop relative w-full max-w-[400px] rounded-[16px] border border-line bg-surface p-5 shadow-[var(--shadow-lg)]">
        <div className="flex items-start gap-3">
          <span className="grid size-9 place-items-center rounded-[10px] bg-danger-soft text-danger">
            <Trash2 className="size-4" />
          </span>
          <div>
            <h2 className="text-[15px] font-bold tracking-[-0.02em] text-ink">Remove site?</h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              <b className="text-ink-2">{site.name}</b> will be removed from the site list. Assets and work
              orders already recorded against it are not deleted.
            </p>
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="btn">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} className="btn btn-primary">
            <Trash2 className="size-4" /> Remove site
          </button>
        </div>
      </div>
    </div>
  )
}
