import { useMemo, useState } from 'react'
import {
  Check,
  Fingerprint,
  KeyRound,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardBody, CardHeader, Pill } from '@/components/ui'
import { cn } from '@/lib/utils'
import { useWorkspace, newId } from '../shared/workspace-context'
import {
  ACCESS_MODULES,
  ROLES,
  type ReauthEntry,
  type RoleDef,
} from '../shared/workspace-data'
import {
  ConfirmDialog,
  Field,
  KpiCard,
  Modal,
  NoRows,
  StatusPill,
  Toggle,
} from '../shared/kit'

function requiresSignature(entry: ReauthEntry, role: RoleDef) {
  const first = role.name.split(' / ')[0]
  return entry.roles.some(
    (name) =>
      name === role.name ||
      name === role.short ||
      name === first ||
      name.toLowerCase() === role.key.toLowerCase(),
  )
}

export function ReauthPage() {
  const { state, update } = useWorkspace()
  const [dialog, setDialog] = useState<{ item: ReauthEntry | null } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ReauthEntry | null>(null)

  const activeCount = state.reauth.filter((entry) => entry.active).length
  const roleCoverage = useMemo(() => {
    const set = new Set<string>()
    for (const entry of state.reauth) {
      if (!entry.active) continue
      for (const role of ROLES) {
        if (requiresSignature(entry, role)) set.add(role.key)
      }
    }
    return set.size
  }, [state.reauth])

  function toggle(entry: ReauthEntry, next: boolean) {
    update(
      (draft) => {
        const target = draft.reauth.find((item) => item.id === entry.id)
        if (target) target.active = next
      },
      {
        module: 'Re-auth / E-Signature',
        entity: `${entry.module} — ${entry.action}`,
        action: next ? 'Activated' : 'Deactivated',
        detail: `Re-authentication ${next ? 'required' : 'waived'} for ${entry.action}`,
      },
      {
        module: 'Master Settings',
        event: 'status',
        reference: entry.id.toUpperCase(),
        detail: `${entry.action} re-authentication ${next ? 'enabled' : 'disabled'}`,
        reason: 'Electronic signature control',
      },
    )
    toast.success(next ? 'Signature requirement enabled' : 'Signature requirement waived', {
      description: entry.action,
    })
  }

  function save(input: Omit<ReauthEntry, 'id'>, existing: ReauthEntry | null) {
    if (!input.module || !input.action.trim()) return 'Module and action are required.'
    if (input.roles.length === 0) return 'Select at least one affected role.'
    const duplicate = state.reauth.some(
      (entry) =>
        entry.module === input.module &&
        entry.action.toLowerCase() === input.action.trim().toLowerCase() &&
        entry.id !== existing?.id,
    )
    if (duplicate) return 'That module and action already has a re-authentication rule.'
    update(
      (draft) => {
        if (existing) {
          const target = draft.reauth.find((entry) => entry.id === existing.id)
          if (target) Object.assign(target, { ...input, action: input.action.trim() })
        } else {
          draft.reauth.unshift({ ...input, id: newId('ra'), action: input.action.trim() })
        }
      },
      {
        module: 'Re-auth / E-Signature',
        entity: `${input.module} — ${input.action.trim()}`,
        action: existing ? 'Updated' : 'Created',
        detail: `${input.roles.length} role(s) require electronic signature`,
      },
      {
        module: 'Master Settings',
        event: existing ? 'edit' : 'create',
        reference: existing?.id.toUpperCase() ?? 'NEW REAUTH',
        detail: `${existing ? 'Updated' : 'Created'} re-authentication rule for ${input.action.trim()}`,
        reason: 'Electronic signature control',
      },
    )
    toast.success(existing ? 'Signature rule updated' : 'Signature rule created')
    return null
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">Re-authentication & e-signature</h2>
          <p className="mt-0.5 text-[11.5px] text-muted">
            High-impact actions that require the user to re-enter credentials and sign electronically.
          </p>
        </div>
        <button type="button" onClick={() => setDialog({ item: null })} className="btn btn-primary btn-sm ml-auto">
          <Plus className="size-3.5" /> New requirement
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <KpiCard label="Protected actions" value={state.reauth.length} hint={`${activeCount} currently enforced`} icon={<Fingerprint className="size-4" />} tone="brand" />
        <KpiCard label="Roles covered" value={`${roleCoverage}/7`} hint="Roles with at least one signature gate" icon={<ShieldCheck className="size-4" />} tone="success" />
        <KpiCard label="Signature method" value="Password + OTP" hint="Demo identity provider policy" icon={<KeyRound className="size-4" />} tone="info" />
      </div>

      <Card>
        <CardHeader
          title="Signature requirement matrix"
          sub="Rows are module actions; columns show the roles required to sign. Toggle a row to enforce or waive it."
        />
        <div className="overflow-x-auto">
          <table className="data-table min-w-[1040px]">
            <thead>
              <tr>
                <th>Module · Action</th>
                {ROLES.map((role) => (
                  <th key={role.key} className="text-center">
                    <span className="block max-w-[76px] whitespace-normal text-center leading-tight">{role.short}</span>
                  </th>
                ))}
                <th>Enforced</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.reauth.length === 0 ? (
                <NoRows colSpan={ROLES.length + 3}>No re-authentication rules configured.</NoRows>
              ) : (
                state.reauth.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <p className="font-semibold text-ink">{entry.action}</p>
                      <p className="mt-0.5 text-[10px] text-faint">{entry.module}</p>
                    </td>
                    {ROLES.map((role) => {
                      const required = requiresSignature(entry, role)
                      return (
                        <td key={role.key} className="text-center">
                          <span
                            className={cn(
                              'mx-auto grid size-5 place-items-center rounded-full border text-[9px]',
                              required
                                ? entry.active
                                  ? 'border-brand/30 bg-brand-soft text-brand'
                                  : 'border-line bg-surface-3 text-faint'
                                : 'border-line bg-surface text-transparent',
                            )}
                            title={`${role.name}${required ? ' — signature required' : ' — not required'}`}
                          >
                            {required ? '●' : '·'}
                          </span>
                        </td>
                      )
                    })}
                    <td>
                      <div className="flex items-center gap-2">
                        <Toggle checked={entry.active} onChange={(next) => toggle(entry, next)} label={`Toggle ${entry.action}`} size="sm" />
                        <span className={cn('text-[10px] font-semibold', entry.active ? 'text-success' : 'text-faint')}>
                          {entry.active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <button type="button" onClick={() => setDialog({ item: entry })} className="icon-btn icon-btn--sm" aria-label={`Edit ${entry.action}`}>
                          <Pencil className="size-3.5" />
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(entry)} className="icon-btn icon-btn--sm hover:border-danger/30 hover:bg-danger-soft hover:text-danger" aria-label={`Delete ${entry.action}`}>
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 text-[10.5px] text-muted">
          <Pill tone="info">Policy</Pill>
          Re-authentication is requested immediately before the action is committed. A failed attempt is written to the
          audit trail and the action is blocked.
        </div>
      </Card>

      <Card>
        <CardHeader title="E-signature manifest" sub="What the user sees before signing a controlled action." />
        <CardBody className="grid gap-3 sm:grid-cols-3">
          {[
            { title: 'Identity re-check', desc: 'Password plus a one-time code from the registered authenticator.', icon: KeyRound },
            { title: 'Signature meaning', desc: 'The dialog states the exact action, record reference and consequence.', icon: ShieldCheck },
            { title: 'Audit seal', desc: 'User, role, timestamp, IP and record hash are stored with the signature.', icon: Fingerprint },
          ].map((item) => {
            const Icon = item.icon
            return (
              <div key={item.title} className="rounded-[10px] border border-line bg-surface-2 p-3">
                <span className="grid size-8 place-items-center rounded-lg bg-surface text-brand">
                  <Icon className="size-4" />
                </span>
                <p className="mt-2 text-[11.5px] font-bold text-ink">{item.title}</p>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{item.desc}</p>
              </div>
            )
          })}
        </CardBody>
      </Card>

      {dialog ? (
        <ReauthDialog
          item={dialog.item}
          onClose={() => setDialog(null)}
          onSave={(input) => {
            const error = save(input, dialog.item)
            if (!error) setDialog(null)
            return error
          }}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Delete signature requirement?"
          message={
            <>
              <b className="text-ink-2">{deleteTarget.action}</b> will no longer require re-authentication under{' '}
              {deleteTarget.module}.
            </>
          }
          confirmLabel="Delete requirement"
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            update(
              (draft) => {
                draft.reauth = draft.reauth.filter((entry) => entry.id !== deleteTarget.id)
              },
              {
                module: 'Re-auth / E-Signature',
                entity: `${deleteTarget.module} — ${deleteTarget.action}`,
                action: 'Deactivated',
                detail: 'Signature requirement removed',
              },
            )
            toast.success('Signature requirement deleted')
            setDeleteTarget(null)
          }}
        />
      ) : null}
    </div>
  )
}

function ReauthDialog({
  item,
  onClose,
  onSave,
}: {
  item: ReauthEntry | null
  onClose: () => void
  onSave: (input: Omit<ReauthEntry, 'id'>) => string | null
}) {
  const [moduleName, setModuleName] = useState(item?.module ?? 'Work Order')
  const [action, setAction] = useState(item?.action ?? '')
  const [roles, setRoles] = useState<string[]>(item?.roles ?? [])
  const [active, setActive] = useState(item?.active ?? true)
  const [error, setError] = useState<string | null>(null)

  const modules = Array.from(new Set([...ACCESS_MODULES, ...stateModules()]))
  function stateModules() {
    return item?.module ? [item.module] : []
  }

  return (
    <Modal
      title={item ? 'Edit signature requirement' : 'New signature requirement'}
      sub="Choose the module action and the roles that must re-authenticate."
      icon={<Fingerprint className="size-4" />}
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const message = onSave({ module: moduleName, action, roles, active })
              if (message) setError(message)
            }}
          >
            <Check className="size-4" /> {item ? 'Save requirement' : 'Add requirement'}
          </button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Module" htmlFor="reauth-module">
          <select id="reauth-module" value={moduleName} onChange={(event) => setModuleName(event.target.value)} className="input">
            {modules.map((moduleItem) => (
              <option key={moduleItem} value={moduleItem}>{moduleItem}</option>
            ))}
          </select>
        </Field>
        <Field label="Action" htmlFor="reauth-action">
          <input id="reauth-action" value={action} onChange={(event) => setAction(event.target.value)} className="input" placeholder="e.g. Asset Disposal" />
        </Field>
      </div>

      <div className="mt-3">
        <p className="label">Affected roles</p>
        <div className="grid gap-1.5 rounded-[10px] border border-line p-2 sm:grid-cols-2">
          {ROLES.map((role) => {
            const checked = roles.includes(role.name)
            return (
              <label key={role.key} className={cn('flex cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-2 transition-colors', checked ? 'border-brand/30 bg-brand-soft/60' : 'border-transparent hover:bg-surface-2')}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => setRoles(checked ? roles.filter((name) => name !== role.name) : [...roles, role.name])}
                  className="mt-0.5 size-3.5 accent-[var(--brand)]"
                />
                <span className="min-w-0">
                  <span className="block text-[11px] font-semibold text-ink">{role.name}</span>
                  <span className="block text-[9.5px] leading-snug text-muted">{role.description}</span>
                </span>
              </label>
            )
          })}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3 rounded-[10px] border border-line bg-surface-2 px-3 py-2.5">
        <div>
          <p className="text-[11.5px] font-semibold text-ink">Enforce requirement</p>
          <p className="text-[10px] text-muted">Inactive requirements are retained for audit but not prompted.</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Toggle checked={active} onChange={setActive} label="Enforce re-authentication" />
          <StatusPill status={active ? 'active' : 'inactive'} />
        </div>
      </div>

      {error ? <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p> : null}
    </Modal>
  )
}
