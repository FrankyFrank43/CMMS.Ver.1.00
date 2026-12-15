import { useState } from 'react'
import { Clock3, Database, RotateCcw, Save, Settings2, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardBody, CardHeader, Pill } from '@/components/ui'
import { useWorkspace } from '../shared/workspace-context'
import { siteOptions, type GeneralSettings } from '../shared/workspace-data'
import { ConfirmDialog, Field, formatDateTime } from '../shared/kit'
import { BrandIdentityCard } from './BrandIdentityCard'

const TIMEZONES = [
  'Asia/Kuala_Lumpur (MYT, UTC+8)',
  'Asia/Singapore (SGT, UTC+8)',
  'Asia/Jakarta (WIB, UTC+7)',
  'Asia/Bangkok (ICT, UTC+7)',
  'UTC (Coordinated Universal Time)',
]

const DATE_FORMATS = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD', 'DD MMM YYYY']
const TIME_FORMATS = ['24-hour', '12-hour']

export function GeneralSettingsPage() {
  const { state, update, reset } = useWorkspace()
  const [form, setForm] = useState<GeneralSettings>(state.general)
  const [prevGeneral, setPrevGeneral] = useState(state.general)
  const [resetOpen, setResetOpen] = useState(false)

  if (prevGeneral !== state.general) {
    setPrevGeneral(state.general)
    setForm(state.general)
  }

  const dirty = JSON.stringify(form) !== JSON.stringify(state.general)

  function set<K extends keyof GeneralSettings>(key: K, value: GeneralSettings[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function save() {
    if (!form.title.trim()) {
      toast.error('System title is required')
      return
    }
    update(
      (draft) => {
        draft.general = { ...form, title: form.title.trim() }
      },
      {
        module: 'General',
        entity: 'Workspace general settings',
        action: 'Updated',
        detail: `Title, default site and locale preferences saved`,
      },
      {
        module: 'Master Settings',
        event: 'edit',
        reference: 'General',
        detail: 'Updated workspace general settings',
        reason: 'Administrative configuration',
      },
    )
    toast.success('General settings saved', {
      description: 'Locale, session and default site preferences are now applied.',
    })
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">General configuration</h2>
        <p className="mt-0.5 text-[11.5px] text-muted">
          Workspace identity, regional formats and session behaviour for every user.
        </p>
      </div>

      <div className="grid items-start gap-3 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader title="Workspace profile" sub="Displayed in the sidebar, topbar and controlled documents." />
          <CardBody className="space-y-3">
            <Field label="System title" htmlFor="general-title" hint="Shown on the login screen and controlled forms.">
              <input
                id="general-title"
                value={form.title}
                onChange={(event) => set('title', event.target.value)}
                className="input"
                maxLength={60}
              />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Default site" htmlFor="general-site">
                <select id="general-site" value={form.defaultSite} onChange={(event) => set('defaultSite', event.target.value)} className="input">
                  {siteOptions.map((site) => (
                    <option key={site} value={site}>
                      {site}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Support email" htmlFor="general-email">
                <input
                  id="general-email"
                  type="email"
                  value={form.supportEmail}
                  onChange={(event) => set('supportEmail', event.target.value)}
                  className="input"
                />
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Time zone" htmlFor="general-timezone">
                <select id="general-timezone" value={form.timezone} onChange={(event) => set('timezone', event.target.value)} className="input">
                  {TIMEZONES.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Date format" htmlFor="general-date">
                  <select id="general-date" value={form.dateFormat} onChange={(event) => set('dateFormat', event.target.value)} className="input">
                    {DATE_FORMATS.map((format) => (
                      <option key={format} value={format}>
                        {format}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Time format" htmlFor="general-time">
                  <select id="general-time" value={form.timeFormat} onChange={(event) => set('timeFormat', event.target.value)} className="input">
                    {TIME_FORMATS.map((format) => (
                      <option key={format} value={format}>
                        {format}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="Session timeout (minutes)"
                htmlFor="general-session"
                hint="Idle users are signed out and must re-authenticate."
              >
                <input
                  id="general-session"
                  type="number"
                  min={5}
                  max={240}
                  value={form.sessionTimeout}
                  onChange={(event) => set('sessionTimeout', Number(event.target.value))}
                  className="input"
                />
              </Field>
              <div className="rounded-[10px] border border-line bg-surface-2 px-3 py-2.5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
                  <Clock3 className="size-3.5 text-brand" /> Preview
                </p>
                <p className="mt-1 text-[10.5px] text-muted">
                  {form.dateFormat} · {form.timeFormat} · {form.timezone.split(' (')[0]}
                </p>
                <p className="mt-0.5 text-[10px] text-faint">
                  {form.sessionTimeout} min idle timeout · {form.defaultSite}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <button type="button" onClick={save} className="btn btn-primary" disabled={!dirty}>
                <Save className="size-4" /> Save changes
              </button>
              <button type="button" onClick={() => setForm(state.general)} className="btn" disabled={!dirty}>
                <RotateCcw className="size-3.5" /> Revert
              </button>
              {dirty ? <Pill tone="warning">Unsaved changes</Pill> : <Pill tone="success">All changes saved</Pill>}
            </div>
          </CardBody>
        </Card>

        <div className="space-y-3 xl:col-span-5">
          <Card>
            <CardHeader title="System health" sub="Static demo environment information." />
            <CardBody className="space-y-2.5">
              {[
                { label: 'Application version', value: 'v0.1.0' },
                { label: 'Data mode', value: 'Demo · browser storage' },
                { label: 'Supabase link', value: 'Not configured', tone: 'warning' as const },
                { label: 'Controlled documents', value: '4 formats · 3 active' },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface-2 px-3 py-2">
                  <span className="text-[11px] text-muted">{row.label}</span>
                  {row.tone ? <Pill tone={row.tone}>{row.value}</Pill> : <span className="text-[11px] font-semibold text-ink">{row.value}</span>}
                </div>
              ))}
              <p className="flex items-start gap-1.5 pt-1 text-[10px] leading-relaxed text-faint">
                <Settings2 className="mt-0.5 size-3 shrink-0" />
                When Supabase is linked these values move to a workspace settings table with admin-only write
                policies.
              </p>
            </CardBody>
          </Card>

          <Card className="border-danger/25">
            <CardHeader
              title={
                <span className="flex items-center gap-1.5 text-danger">
                  <ShieldAlert className="size-4" /> Danger zone
                </span>
              }
              sub="Restore every module to the original demonstration data."
            />
            <CardBody>
              <p className="text-[11px] leading-relaxed text-muted">
                This clears master data edits, staff changes, notification groups, rule changes and audit
                configuration stored in this browser. It does not touch Supabase.
              </p>
              <button type="button" onClick={() => setResetOpen(true)} className="btn mt-3 border-danger/30 text-danger hover:bg-danger-soft">
                <RotateCcw className="size-3.5" /> Reset demo data
              </button>
            </CardBody>
          </Card>
        </div>
      </div>

      <BrandIdentityCard />

      <Card>
        <CardHeader
          title="Configuration change history"
          sub="Recent changes across master settings, administration and access control."
          action={
            <span className="flex items-center gap-1 text-[10px] text-faint">
              <Database className="size-3" /> {state.changes.length} entries
            </span>
          }
        />
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>When</th>
                <th>By</th>
                <th>Module</th>
                <th>Entity</th>
                <th>Action</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {state.changes.slice(0, 12).map((change) => (
                <tr key={change.id} className="cursor-default">
                  <td className="whitespace-nowrap text-[10.5px] text-faint">{formatDateTime(change.at)}</td>
                  <td className="whitespace-nowrap font-medium text-ink">{change.by}</td>
                  <td>
                    <span className="tag">{change.module}</span>
                  </td>
                  <td className="font-medium text-ink">{change.entity}</td>
                  <td>
                    <Pill tone={change.action === 'Created' ? 'success' : change.action === 'Deactivated' ? 'danger' : 'info'}>
                      {change.action}
                    </Pill>
                  </td>
                  <td className="max-w-[320px] truncate text-[11px] text-muted">{change.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {resetOpen ? (
        <ConfirmDialog
          title="Reset demo data?"
          message={
            <>
              Every master setting, staff account, permission matrix and audit configuration will return to the
              seeded demonstration state. This cannot be undone.
            </>
          }
          confirmLabel="Reset everything"
          onCancel={() => setResetOpen(false)}
          onConfirm={() => {
            reset()
            setResetOpen(false)
            toast.success('Demo data restored', { description: 'All modules are back to their seeded state.' })
          }}
        />
      ) : null}
    </div>
  )
}
