import { useMemo, useState } from 'react'
import {
  Download,
  FileClock,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  TriangleAlert,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardBody, CardHeader, Pill } from '@/components/ui'
import { useWorkspace } from '../shared/workspace-context'
import type { AuditEvent, AuditModuleConfig } from '../shared/workspace-data'
import {
  Field,
  KpiCard,
  NoRows,
  Segmented,
  Toggle,
  downloadCsv,
  formatDateTime,
} from '../shared/kit'

type Tab = 'config' | 'preview'

const EVENTS: { key: AuditEvent; label: string }[] = [
  { key: 'create', label: 'Create' },
  { key: 'edit', label: 'Edit' },
  { key: 'status', label: 'Status change' },
  { key: 'approval', label: 'Approval' },
  { key: 'export', label: 'Export' },
]

const EVENT_LABEL: Record<AuditEvent, string> = {
  create: 'Create',
  edit: 'Edit',
  status: 'Status change',
  approval: 'Approval',
  export: 'Export',
}

const EVIDENCE = ['Work Order', 'Preventive Maintenance', 'Assets', 'Sparepart', 'Permit To Work', 'Master Settings', 'Administration']

export function AuditConfigPage() {
  const { state, update } = useWorkspace()
  const [tab, setTab] = useState<Tab>('config')
  const [moduleFilter, setModuleFilter] = useState('all')
  const [eventFilter, setEventFilter] = useState<'all' | AuditEvent>('all')

  const enabledEvents = useMemo(
    () =>
      state.auditConfig.reduce(
        (total, config) => total + EVENTS.filter((event) => config.events[event.key]).length,
        0,
      ),
    [state.auditConfig],
  )
  const mandatoryModules = state.auditConfig.filter((config) => config.reasonRequired).length

  const preview = useMemo(() => {
    return state.auditLog.filter(
      (entry) =>
        (moduleFilter === 'all' || entry.module === moduleFilter) &&
        (eventFilter === 'all' || entry.event === eventFilter),
    )
  }, [state.auditLog, moduleFilter, eventFilter])

  function toggleEvent(config: AuditModuleConfig, event: AuditEvent, next: boolean) {
    update(
      (draft) => {
        const target = draft.auditConfig.find((item) => item.id === config.id)
        if (target) target.events[event] = next
      },
      {
        module: 'Audit Trail',
        entity: `${config.module} · ${EVENT_LABEL[event]}`,
        action: 'Updated',
        detail: `${EVENT_LABEL[event]} logging ${next ? 'enabled' : 'disabled'}`,
      },
    )
    toast.success('Audit rule updated', {
      description: `${config.module} · ${EVENT_LABEL[event]} ${next ? 'will be recorded' : 'will no longer be recorded'}.`,
    })
  }

  function toggleReason(config: AuditModuleConfig, next: boolean) {
    update(
      (draft) => {
        const target = draft.auditConfig.find((item) => item.id === config.id)
        if (target) target.reasonRequired = next
      },
      {
        module: 'Audit Trail',
        entity: config.module,
        action: 'Updated',
        detail: `Reason for change ${next ? 'made mandatory' : 'made optional'}`,
      },
    )
    toast.success(next ? 'Reason for change is now mandatory' : 'Reason for change is now optional', {
      description: config.module,
    })
  }

  function exportPreview() {
    downloadCsv('qa-audit-trail.csv', [
      ['Timestamp', 'Actor', 'Module', 'Event', 'Reference', 'Detail', 'Reason for change'],
      ...preview.map((entry) => [
        entry.at,
        entry.actor,
        entry.module,
        EVENT_LABEL[entry.event],
        entry.reference,
        entry.detail,
        entry.reason ?? '',
      ]),
    ])
    toast.success('Audit trail exported', { description: `${preview.length} entries written to CSV.` })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">QA audit trail configuration</h2>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Decide which modules and events are recorded, and where a reason for change is mandatory.
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Pill tone="success">Append-only</Pill>
          <button type="button" onClick={exportPreview} className="btn btn-sm">
            <Download className="size-3.5" /> Export audit CSV
          </button>
        </div>
      </div>

      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { key: 'config', label: 'Configuration', count: state.auditConfig.length },
          { key: 'preview', label: 'Audit preview', count: state.auditLog.length },
        ]}
      />

      {tab === 'config' ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <KpiCard label="Events enabled" value={enabledEvents} hint="Across all configured modules" icon={<ShieldCheck className="size-4" />} tone="success" />
            <KpiCard label="Reason mandatory" value={`${mandatoryModules}/${state.auditConfig.length}`} hint="Modules requiring a reason" icon={<TriangleAlert className="size-4" />} tone="warning" />
            <KpiCard label="Retention" value="7 years" hint="QA audit retention policy" icon={<FileClock className="size-4" />} tone="info" />
          </div>

          <Card>
            <CardHeader
              title="Module audit configuration"
              sub="Toggle QA audit recording per event. Exports are audited separately."
              action={<SlidersHorizontal className="size-4 text-faint" />}
            />
            <div className="overflow-x-auto">
              <table className="data-table min-w-[900px]">
                <thead>
                  <tr>
                    <th>Module</th>
                    {EVENTS.map((event) => (
                      <th key={event.key} className="text-center">{event.label}</th>
                    ))}
                    <th>Reason for change</th>
                    <th>Coverage</th>
                  </tr>
                </thead>
                <tbody>
                  {state.auditConfig.map((config) => {
                    const count = EVENTS.filter((event) => config.events[event.key]).length
                    return (
                      <tr key={config.id}>
                        <td>
                          <p className="font-semibold text-ink">{config.module}</p>
                          <p className="mt-0.5 text-[9.5px] text-faint">{EVIDENCE.includes(config.module) ? 'QA evidence module' : 'Operational module'}</p>
                        </td>
                        {EVENTS.map((event) => (
                          <td key={event.key} className="text-center">
                            <div className="flex justify-center">
                              <Toggle
                                checked={config.events[event.key]}
                                onChange={(next) => toggleEvent(config, event.key, next)}
                                label={`${config.module} ${event.label} audit`}
                                size="sm"
                              />
                            </div>
                          </td>
                        ))}
                        <td>
                          <div className="flex items-center gap-2">
                            <Toggle checked={config.reasonRequired} onChange={(next) => toggleReason(config, next)} label={`${config.module} reason required`} size="sm" />
                            <span className={config.reasonRequired ? 'text-[10px] font-semibold text-warning' : 'text-[10px] text-faint'}>
                              {config.reasonRequired ? 'Required' : 'Optional'}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="flex items-center gap-1">
                            <span className="inline-flex h-1.5 w-16 overflow-hidden rounded-full bg-surface-3">
                              <span className="h-full rounded-full bg-brand" style={{ width: `${(count / EVENTS.length) * 100}%` }} />
                            </span>
                            <span className="text-[10px] font-semibold text-muted">{count}/{EVENTS.length}</span>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex items-start gap-2 border-t border-line px-4 py-3 text-[10.5px] text-muted">
              <ScrollText className="mt-0.5 size-3.5 shrink-0 text-brand" />
              Audit records cannot be edited or deleted. Status and approval events always capture the before and after
              value, actor and device context.
            </div>
          </Card>
        </>
      ) : null}

      {tab === 'preview' ? (
        <Card>
          <CardHeader
            title="Latest audit trail entries"
            sub="Live preview of the records written by this workspace, newest first."
            action={
              <div className="flex flex-wrap items-center gap-2">
                <select value={moduleFilter} onChange={(event) => setModuleFilter(event.target.value)} className="input h-[32px] w-[150px] text-[11px]" aria-label="Filter module">
                  <option value="all">All modules</option>
                  {Array.from(new Set(state.auditLog.map((entry) => entry.module))).map((moduleName) => (
                    <option key={moduleName} value={moduleName}>{moduleName}</option>
                  ))}
                </select>
                <select value={eventFilter} onChange={(event) => setEventFilter(event.target.value as 'all' | AuditEvent)} className="input h-[32px] w-[140px] text-[11px]" aria-label="Filter event">
                  <option value="all">All events</option>
                  {EVENTS.map((event) => (
                    <option key={event.key} value={event.key}>{event.label}</option>
                  ))}
                </select>
              </div>
            }
          />
          <div className="overflow-x-auto">
            <table className="data-table min-w-[980px]">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Actor</th>
                  <th>Module</th>
                  <th>Event</th>
                  <th>Reference</th>
                  <th>Detail</th>
                  <th>Reason for change</th>
                </tr>
              </thead>
              <tbody>
                {preview.length === 0 ? (
                  <NoRows colSpan={7}>No audit entries match the selected filters.</NoRows>
                ) : (
                  preview.map((entry) => (
                    <tr key={entry.id} className="cursor-default">
                      <td className="whitespace-nowrap text-[10.5px] text-faint">{formatDateTime(entry.at)}</td>
                      <td className="whitespace-nowrap font-medium text-ink">{entry.actor}</td>
                      <td><span className="tag">{entry.module}</span></td>
                      <td>
                        <Pill tone={entry.event === 'approval' ? 'brand' : entry.event === 'status' ? 'warning' : 'info'}>
                          {EVENT_LABEL[entry.event]}
                        </Pill>
                      </td>
                      <td className="whitespace-nowrap font-mono text-[10.5px] font-semibold text-ink-2">{entry.reference}</td>
                      <td className="max-w-[260px] text-[11px] text-muted">{entry.detail}</td>
                      <td className="max-w-[220px] text-[10.5px] text-muted">
                        {entry.reason ? entry.reason : <span className="italic text-faint">Not captured</span>}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 text-[10.5px] text-muted">
            <ShieldCheck className="size-3.5 text-success" />
            {preview.length} entr{preview.length === 1 ? 'y' : 'ies'} shown. Export includes the active filters.
          </div>
        </Card>
      ) : null}

      <Card>
        <CardBody className="flex flex-wrap items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-warning-soft text-warning">
            <TriangleAlert className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-bold text-ink">Reason for change is part of the signature</p>
            <p className="mt-0.5 max-w-3xl text-[11px] leading-relaxed text-muted">
              When a module requires a reason, the re-authentication dialog enforces a free-text justification before
              the signature is accepted. The reason is written into the same immutable record as the actor and record
              hash.
            </p>
          </div>
          <Field label="Evidence mode" className="w-[180px]" htmlFor="evidence-mode">
            <select id="evidence-mode" className="input h-[34px] text-[11px]" defaultValue="strict">
              <option value="strict">Strict · QA evidence</option>
              <option value="standard">Standard · operational</option>
            </select>
          </Field>
        </CardBody>
      </Card>
    </div>
  )
}
