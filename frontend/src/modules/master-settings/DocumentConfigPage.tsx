import { useState } from 'react'
import { Check, FileDigit, Pencil, Plus, Printer, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardBody, CardHeader } from '@/components/ui'
import { BrandMark } from '@/components/brand-logo'
import { useWorkspace, newId } from '../shared/workspace-context'
import type { DocumentConfig } from '../shared/workspace-data'
import { Field, Modal, StatusPill, formatDate } from '../shared/kit'

export function DocumentNoPage() {
  const { state, update } = useWorkspace()
  const [dialog, setDialog] = useState<{ item: DocumentConfig | null } | null>(null)
  const [selectedId, setSelectedId] = useState(state.documents[0]?.id ?? '')
  const selected = state.documents.find((doc) => doc.id === selectedId) ?? state.documents[0]

  function save(input: Omit<DocumentConfig, 'id'>, existing: DocumentConfig | null) {
    if (!input.recordType.trim() || !input.format.trim()) return 'Record type and document number format are required.'
    const normalized = {
      ...input,
      recordType: input.recordType.trim(),
      format: input.format.trim().toUpperCase(),
      revision: input.revision.trim(),
    }
    const duplicate = state.documents.some(
      (doc) => doc.format.toUpperCase() === normalized.format && doc.id !== existing?.id,
    )
    if (duplicate) return `Document format ${normalized.format} is already assigned to another record type.`
    update(
      (draft) => {
        if (existing) {
          const target = draft.documents.find((doc) => doc.id === existing.id)
          if (target) Object.assign(target, normalized)
        } else {
          draft.documents.push({ ...normalized, id: newId('doc') })
        }
      },
      {
        module: 'Document No.',
        entity: `${normalized.recordType} — ${normalized.format}`,
        action: existing ? 'Updated' : 'Created',
        detail: `${normalized.revision} · effective ${normalized.effectiveDate} · ${normalized.status}`,
      },
      {
        module: 'Master Settings',
        event: existing ? 'edit' : 'create',
        reference: normalized.format,
        detail: `${existing ? 'Updated' : 'Created'} controlled document number`,
        reason: 'Document control',
      },
    )
    toast.success(existing ? 'Document configuration updated' : 'Document number added', {
      description: `${normalized.recordType} now uses ${normalized.format}.`,
    })
    return null
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">Document number configuration</h2>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Controlled numbering, revision and effective dates for every maintenance record type.
          </p>
        </div>
        <button type="button" onClick={() => setDialog({ item: null })} className="btn btn-primary btn-sm ml-auto">
          <Plus className="size-3.5" /> Add document number
        </button>
      </div>

      <div className="grid items-start gap-3 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader
            title="Record number formats"
            sub="Formats become the prefix for auto-generated records. Revision and effective date drive the controlled header."
          />
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Record type</th>
                  <th>Number format</th>
                  <th>Revision</th>
                  <th>Effective date</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {state.documents.map((doc) => (
                  <tr key={doc.id} onClick={() => setSelectedId(doc.id)} className={selected?.id === doc.id ? 'bg-brand-soft/40' : undefined}>
                    <td>
                      <p className="font-semibold text-ink">{doc.recordType}</p>
                      <p className="mt-0.5 text-[9.5px] text-faint">Controlled CMMS record</p>
                    </td>
                    <td>
                      <span className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-ink-2">
                        {doc.format}
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-[11px] font-medium">{doc.revision}</td>
                    <td className="whitespace-nowrap text-[11px]">{formatDate(doc.effectiveDate)}</td>
                    <td>
                      <StatusPill status={doc.status} />
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <button type="button" onClick={() => setDialog({ item: doc })} className="icon-btn icon-btn--sm" aria-label={`Edit ${doc.recordType}`}>
                          <Pencil className="size-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 text-[10.5px] text-muted">
            <FileDigit className="size-3.5 text-faint" />
            Click a row to preview its controlled-form header. Superseded formats remain valid for historical records.
          </div>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader
            title="Controlled-form header preview"
            sub="Exactly how the active record type appears on a printed or exported form."
            action={<Printer className="size-4 text-faint" />}
          />
          <CardBody>
            {selected ? <ControlledHeader doc={selected} /> : null}
            <div className="mt-3 space-y-1.5 text-[10.5px] text-muted">
              <p className="flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-success" /> Document number and revision are validated against the
                register before a record is saved.
              </p>
              <p className="text-faint">
                Preview updates live as format, revision, effective date or status changes.
              </p>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Revision policy" sub="How controlled revisions are managed in this workspace." />
        <CardBody className="grid gap-3 sm:grid-cols-3">
          {[
            { title: 'Draft', desc: 'A new format or revision is prepared but not used on new records.' },
            { title: 'Active', desc: 'The current approved revision is applied to new records immediately.' },
            { title: 'Superseded', desc: 'Replaced revisions remain attached to historical records for traceability.' },
          ].map((item) => (
            <div key={item.title} className="rounded-[10px] border border-line bg-surface-2 p-3">
              <StatusPill status={item.title} />
              <p className="mt-2 text-[10.5px] leading-relaxed text-muted">{item.desc}</p>
            </div>
          ))}
        </CardBody>
      </Card>

      {dialog ? (
        <DocumentDialog
          item={dialog.item}
          allDocs={state.documents}
          onClose={() => setDialog(null)}
          onSave={(input) => {
            const error = save(input, dialog.item)
            if (!error) setDialog(null)
            return error
          }}
        />
      ) : null}
    </div>
  )
}

function ControlledHeader({ doc }: { doc: DocumentConfig }) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-line bg-white text-[#1c1418] shadow-[var(--shadow-xs)]">
      <div className="h-1 bg-brand-solid" />
      <div className="flex items-start gap-3 border-b border-[#e9e3e6] px-4 py-3">
        <BrandMark size="md" />
        <div className="min-w-0">
          <p className="text-[12px] font-bold tracking-[-0.02em]">KOSSAN RUBBER INDUSTRIES BHD</p>
          <p className="text-[8.5px] uppercase tracking-[0.08em] text-[#786a70]">Maintenance management system</p>
        </div>
        <span className="ml-auto rounded border border-[#e9e3e6] px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.08em] text-[#786a70]">
          Controlled
        </span>
      </div>
      <div className="grid grid-cols-[1fr_120px]">
        <div className="border-r border-[#e9e3e6] px-4 py-3">
          <p className="text-[8px] font-bold uppercase tracking-[0.1em] text-[#a2949a]">Document title</p>
          <p className="mt-0.5 text-[13px] font-bold">{doc.recordType}</p>
          <p className="mt-1 text-[8.5px] text-[#786a70]">Form for controlled maintenance records</p>
        </div>
        <div className="grid grid-rows-2 divide-y divide-[#e9e3e6] text-center">
          <div className="flex flex-col justify-center px-2 py-1.5">
            <p className="text-[7.5px] font-bold uppercase tracking-[0.06em] text-[#a2949a]">Document no.</p>
            <p className="font-mono text-[10px] font-bold">{doc.format}</p>
          </div>
          <div className="flex flex-col justify-center px-2 py-1.5">
            <p className="text-[7.5px] font-bold uppercase tracking-[0.06em] text-[#a2949a]">Revision</p>
            <p className="text-[10px] font-bold">{doc.revision}</p>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 divide-x divide-[#e9e3e6] border-t border-[#e9e3e6] text-center">
        <div className="px-2 py-1.5">
          <p className="text-[7px] font-bold uppercase tracking-[0.06em] text-[#a2949a]">Effective date</p>
          <p className="text-[9px] font-semibold">{formatDate(doc.effectiveDate)}</p>
        </div>
        <div className="px-2 py-1.5">
          <p className="text-[7px] font-bold uppercase tracking-[0.06em] text-[#a2949a]">Status</p>
          <p className="text-[9px] font-semibold">{doc.status}</p>
        </div>
        <div className="px-2 py-1.5">
          <p className="text-[7px] font-bold uppercase tracking-[0.06em] text-[#a2949a]">Page</p>
          <p className="text-[9px] font-semibold">1 of 1</p>
        </div>
      </div>
      <div className="space-y-1.5 bg-[#fbf9fa] px-4 py-3">
        <span className="block h-1.5 w-full rounded bg-[#f2eef0]" />
        <span className="block h-1.5 w-4/5 rounded bg-[#f2eef0]" />
        <span className="block h-1.5 w-2/3 rounded bg-[#f2eef0]" />
      </div>
      <div className="border-t border-[#e9e3e6] px-4 py-1.5 text-[7.5px] text-[#a2949a]">
        Printed copies are uncontrolled unless stamped. Verify the current revision in CMMS before use.
      </div>
    </div>
  )
}

function DocumentDialog({
  item,
  allDocs,
  onClose,
  onSave,
}: {
  item: DocumentConfig | null
  allDocs: DocumentConfig[]
  onClose: () => void
  onSave: (input: Omit<DocumentConfig, 'id'>) => string | null
}) {
  const [recordType, setRecordType] = useState(item?.recordType ?? '')
  const [format, setFormat] = useState(item?.format ?? 'PEM-')
  const [revision, setRevision] = useState(item?.revision ?? 'Rev 01')
  const [effectiveDate, setEffectiveDate] = useState(() => item?.effectiveDate ?? new Date().toISOString().slice(0, 10))
  const [status, setStatus] = useState<DocumentConfig['status']>(item?.status ?? 'Draft')
  const [error, setError] = useState<string | null>(null)

  const preview: DocumentConfig = {
    id: item?.id ?? 'preview',
    recordType: recordType || 'Record type',
    format: format || 'PEM-***-001',
    revision: revision || 'Rev 00',
    effectiveDate,
    status,
  }

  return (
    <Modal
      title={item ? 'Edit document number' : 'Add document number'}
      sub="Document number format is unique across all record types."
      icon={<FileDigit className="size-4" />}
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const message = onSave({ recordType, format, revision, effectiveDate, status })
              if (message) setError(message)
            }}
          >
            <Check className="size-4" /> {item ? 'Save changes' : 'Add document number'}
          </button>
        </>
      }
    >
      <div className="grid items-start gap-4 sm:grid-cols-[1fr_280px]">
        <div>
          <Field label="Record type" htmlFor="doc-record">
            <input id="doc-record" value={recordType} onChange={(event) => setRecordType(event.target.value)} className="input" placeholder="e.g. Work Request" />
          </Field>
          <Field label="Document number format" className="mt-3" htmlFor="doc-format" hint="Example: PEM-WR-001 for the next Work Request.">
            <input id="doc-format" value={format} onChange={(event) => setFormat(event.target.value.toUpperCase())} className="input font-mono uppercase" placeholder="PEM-WR-001" />
          </Field>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Field label="Revision number" htmlFor="doc-rev">
              <input id="doc-rev" value={revision} onChange={(event) => setRevision(event.target.value)} className="input" placeholder="Rev 02" />
            </Field>
            <Field label="Effective date" htmlFor="doc-date">
              <input id="doc-date" type="date" value={effectiveDate} onChange={(event) => setEffectiveDate(event.target.value)} className="input" />
            </Field>
          </div>
          <Field label="Status" className="mt-3" htmlFor="doc-status">
            <select id="doc-status" value={status} onChange={(event) => setStatus(event.target.value as DocumentConfig['status'])} className="input">
              <option value="Draft">Draft</option>
              <option value="Active">Active</option>
              <option value="Superseded">Superseded</option>
            </select>
          </Field>
          <p className="mt-3 text-[10px] leading-relaxed text-faint">
            {allDocs.length} format{allDocs.length === 1 ? '' : 's'} configured. Changing an active format starts a new
            revision and does not renumber existing records.
          </p>
        </div>
        <div>
          <p className="label">Live header preview</p>
          <ControlledHeader doc={preview} />
        </div>
      </div>
      {error ? <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p> : null}
    </Modal>
  )
}
