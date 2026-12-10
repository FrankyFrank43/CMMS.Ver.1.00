import { useMemo, useState } from 'react'
import { Check, Pencil, Play, Plus, Trash2, TriangleAlert, Workflow, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardBody, CardHeader, Pill } from '@/components/ui'
import { useWorkspace, newId } from '../shared/workspace-context'
import {
  SYSTEM_ACTIONS,
  TRIGGERS,
  type AutomationRule,
} from '../shared/workspace-data'
import {
  ConfirmDialog,
  Field,
  KpiCard,
  Modal,
  NoRows,
  StatusPill,
  Toggle,
  formatDateTime,
} from '../shared/kit'

export function RulesAutomationPage() {
  const { state, update } = useWorkspace()
  const [dialog, setDialog] = useState<{ item: AutomationRule | null } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AutomationRule | null>(null)
  const [search, setSearch] = useState('')

  const rules = useMemo(() => {
    const query = search.trim().toLowerCase()
    return state.automationRules.filter(
      (rule) =>
        !query ||
        rule.name.toLowerCase().includes(query) ||
        rule.trigger.toLowerCase().includes(query) ||
        rule.action.toLowerCase().includes(query) ||
        rule.owner.toLowerCase().includes(query),
    )
  }, [state.automationRules, search])

  const activeCount = state.automationRules.filter((rule) => rule.active).length
  const triggers = new Set(state.automationRules.map((rule) => rule.trigger)).size
  const owners = new Set(state.automationRules.map((rule) => rule.owner)).size

  function toggle(rule: AutomationRule, next: boolean) {
    update(
      (draft) => {
        const target = draft.automationRules.find((item) => item.id === rule.id)
        if (target) target.active = next
      },
      {
        module: 'Rules / Automation',
        entity: rule.name,
        action: next ? 'Activated' : 'Deactivated',
        detail: `Rule ${next ? 'enabled' : 'paused'} for trigger ${rule.trigger}`,
      },
      {
        module: 'Master Settings',
        event: 'status',
        reference: rule.id.toUpperCase(),
        detail: `${rule.name} ${next ? 'activated' : 'deactivated'}`,
        reason: 'Automation change control',
      },
    )
    toast.success(next ? 'Rule activated' : 'Rule paused', { description: rule.name })
  }

  function save(input: Omit<AutomationRule, 'id' | 'lastRun'>, existing: AutomationRule | null) {
    if (!input.name.trim()) return 'Rule name is required.'
    if (!input.owner.trim()) return 'An owner is required.'
    update(
      (draft) => {
        if (existing) {
          const target = draft.automationRules.find((item) => item.id === existing.id)
          if (target) Object.assign(target, input)
        } else {
          draft.automationRules.unshift({
            ...input,
            id: newId('rule'),
            lastRun: new Date().toISOString(),
          })
        }
      },
      {
        module: 'Rules / Automation',
        entity: input.name,
        action: existing ? 'Updated' : 'Created',
        detail: `${input.trigger} → ${input.action}`,
      },
      {
        module: 'Master Settings',
        event: existing ? 'edit' : 'create',
        reference: existing?.id.toUpperCase() ?? 'NEW RULE',
        detail: `${existing ? 'Updated' : 'Created'} automation rule: ${input.name}`,
        reason: 'Automation change control',
      },
    )
    toast.success(existing ? 'Rule updated' : 'Rule created', {
      description: `${input.name} is ${input.active ? 'active' : 'saved as inactive'}.`,
    })
    return null
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">Rules & automation</h2>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Event-driven actions that record downtime, escalate work and notify the right group.
          </p>
        </div>
        <button type="button" onClick={() => setDialog({ item: null })} className="btn btn-primary btn-sm ml-auto">
          <Plus className="size-3.5" /> New rule
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <KpiCard label="Active rules" value={activeCount} hint={`${state.automationRules.length} configured in total`} icon={<Zap className="size-4" />} tone="success" />
        <KpiCard label="Distinct triggers" value={triggers} hint="System events currently wired" icon={<Workflow className="size-4" />} tone="info" />
        <KpiCard label="Rule owners" value={owners} hint="Accountable role owners" icon={<TriangleAlert className="size-4" />} tone="warning" />
      </div>

      <Card>
        <CardHeader
          title="Automation rules"
          sub="Every activation and edit is change controlled and written to the audit trail."
          action={
            <div className="relative hidden sm:block">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Filter rules…"
                className="input h-[32px] w-[200px] text-[11.5px]"
                aria-label="Filter rules"
              />
            </div>
          }
        />
        <div className="overflow-x-auto">
          <table className="data-table min-w-[940px]">
            <thead>
              <tr>
                <th>Rule</th>
                <th>Trigger</th>
                <th>Conditions</th>
                <th>System action</th>
                <th>Owner</th>
                <th>Last run</th>
                <th>Active</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rules.length === 0 ? (
                <NoRows colSpan={8}>No automation rules match the filter.</NoRows>
              ) : (
                rules.map((rule) => (
                  <tr key={rule.id}>
                    <td>
                      <p className="font-semibold text-ink">{rule.name}</p>
                      <p className="mt-0.5 font-mono text-[9.5px] uppercase text-faint">{rule.id}</p>
                    </td>
                    <td>
                      <Pill tone="info" plain>
                        {rule.trigger}
                      </Pill>
                    </td>
                    <td className="max-w-[220px] text-[11px] text-muted">{rule.conditions}</td>
                    <td>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-2">
                        <Play className="size-3 text-brand" /> {rule.action}
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-[11px]">{rule.owner}</td>
                    <td className="whitespace-nowrap text-[10.5px] text-faint">{formatDateTime(rule.lastRun)}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Toggle checked={rule.active} onChange={(next) => toggle(rule, next)} label={`Toggle ${rule.name}`} size="sm" />
                        <span className="text-[10.5px] font-semibold text-muted">{rule.active ? 'Active' : 'Paused'}</span>
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <button type="button" onClick={() => setDialog({ item: rule })} className="icon-btn icon-btn--sm" aria-label={`Edit ${rule.name}`}>
                          <Pencil className="size-3.5" />
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(rule)} className="icon-btn icon-btn--sm hover:border-danger/30 hover:bg-danger-soft hover:text-danger" aria-label={`Delete ${rule.name}`}>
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
        <div className="flex items-start gap-2 border-t border-line px-4 py-3 text-[10.5px] text-muted">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" />
          Rules run in priority order. A paused rule never executes but keeps its configuration for audit purposes.
        </div>
      </Card>

      <Card>
        <CardHeader title="Trigger coverage" sub="Events currently available to the automation engine." />
        <CardBody className="flex flex-wrap gap-2">
          {TRIGGERS.map((trigger) => {
            const count = state.automationRules.filter((rule) => rule.trigger === trigger).length
            return (
              <span
                key={trigger}
                className={
                  count
                    ? 'tag border-brand/20 bg-brand-soft text-brand'
                    : 'tag text-faint'
                }
              >
                {trigger}
                <span className="rounded bg-surface/70 px-1 text-[9px] font-bold">{count}</span>
              </span>
            )
          })}
        </CardBody>
      </Card>

      {dialog ? (
        <RuleDialog
          item={dialog.item}
          owners={state.staff.filter((person) => person.status === 'active').map((person) => person.name)}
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
          title="Delete automation rule?"
          message={
            <>
              <b className="text-ink-2">{deleteTarget.name}</b> will stop running and be removed from the rule list.
              Historical audit entries are retained.
            </>
          }
          confirmLabel="Delete rule"
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            update(
              (draft) => {
                draft.automationRules = draft.automationRules.filter((rule) => rule.id !== deleteTarget.id)
              },
              {
                module: 'Rules / Automation',
                entity: deleteTarget.name,
                action: 'Deactivated',
                detail: 'Automation rule deleted',
              },
            )
            toast.success('Rule deleted')
            setDeleteTarget(null)
          }}
        />
      ) : null}
    </div>
  )
}

function RuleDialog({
  item,
  owners,
  onClose,
  onSave,
}: {
  item: AutomationRule | null
  owners: string[]
  onClose: () => void
  onSave: (input: Omit<AutomationRule, 'id' | 'lastRun'>) => string | null
}) {
  const [name, setName] = useState(item?.name ?? '')
  const [trigger, setTrigger] = useState(item?.trigger ?? TRIGGERS[0])
  const [conditions, setConditions] = useState(item?.conditions ?? '')
  const [action, setAction] = useState(item?.action ?? SYSTEM_ACTIONS[0])
  const [owner, setOwner] = useState(item?.owner ?? owners[0] ?? '')
  const [active, setActive] = useState(item?.active ?? true)
  const [error, setError] = useState<string | null>(null)

  return (
    <Modal
      title={item ? 'Edit automation rule' : 'Create automation rule'}
      sub="Define when the rule fires, what it checks and what the system should do."
      icon={<Workflow className="size-4" />}
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const message = onSave({ name, trigger, conditions, action, owner, active })
              if (message) setError(message)
            }}
          >
            <Check className="size-4" /> {item ? 'Save rule' : 'Create rule'}
          </button>
        </>
      }
    >
      <Field label="Rule name" htmlFor="rule-name">
        <input id="rule-name" value={name} onChange={(event) => setName(event.target.value)} className="input" placeholder="e.g. PM overdue escalation" />
      </Field>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Trigger" htmlFor="rule-trigger">
          <select id="rule-trigger" value={trigger} onChange={(event) => setTrigger(event.target.value)} className="input">
            {TRIGGERS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </Field>
        <Field label="Owner" htmlFor="rule-owner">
          <select id="rule-owner" value={owner} onChange={(event) => setOwner(event.target.value)} className="input">
            {owners.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Conditions" className="mt-3" htmlFor="rule-conditions" hint="Plain-language conditions evaluated before the action runs.">
        <textarea
          id="rule-conditions"
          value={conditions}
          onChange={(event) => setConditions(event.target.value)}
          className="input h-[72px] resize-none py-2"
          placeholder="e.g. Priority = Emergency or Urgent"
        />
      </Field>

      <Field label="System action" className="mt-3" htmlFor="rule-action">
        <select id="rule-action" value={action} onChange={(event) => setAction(event.target.value)} className="input">
          {SYSTEM_ACTIONS.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </Field>

      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-[10px] border border-line bg-surface-2 px-3 py-2.5">
        <div>
          <p className="text-[11.5px] font-semibold text-ink">Rule status</p>
          <p className="text-[10px] text-muted">Inactive rules remain visible and auditable but never execute.</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Toggle checked={active} onChange={setActive} label="Rule active" />
          <StatusPill status={active ? 'active' : 'inactive'} />
        </div>
      </div>

      {error ? <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p> : null}
    </Modal>
  )
}
