import { useMemo, useState } from 'react'
import {
  BellRing,
  Check,
  Clock3,
  Mail,
  MessageSquare,
  Pencil,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  UsersRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardBody, CardHeader, Pill } from '@/components/ui'
import { cn } from '@/lib/utils'
import { useWorkspace, newId } from '../shared/workspace-context'
import {
  NOTIFICATION_EVENTS,
  departmentOptions,
  type NotificationRule,
  type ResponsibilityGroup,
} from '../shared/workspace-data'
import {
  ConfirmDialog,
  Field,
  Modal,
  Segmented,
  StatusPill,
  Toggle,
} from '../shared/kit'

type Tab = 'groups' | 'rules'
type Level = 'level1' | 'level2' | 'level3'
const LEVELS: { key: Level; label: string; hint: string }[] = [
  { key: 'level1', label: 'Level 1 · Executive', hint: 'First responder on shift' },
  { key: 'level2', label: 'Level 2 · Managers', hint: 'Escalation after reminder window' },
  { key: 'level3', label: 'Level 3 · Senior Management', hint: 'Final escalation tier' },
]

export function NotificationsPage() {
  const { state, update } = useWorkspace()
  const [tab, setTab] = useState<Tab>('groups')
  const [groupDialog, setGroupDialog] = useState<{ item: ResponsibilityGroup | null } | null>(null)
  const [groupDelete, setGroupDelete] = useState<ResponsibilityGroup | null>(null)
  const [replacement, setReplacement] = useState<ResponsibilityGroup | null>(null)
  const [ruleDialog, setRuleDialog] = useState<{ item: NotificationRule | null } | null>(null)
  const [ruleDelete, setRuleDelete] = useState<NotificationRule | null>(null)
  const [testRoute, setTestRoute] = useState<NotificationRule | null>(null)

  const memberById = useMemo(() => new Map(state.staff.map((person) => [person.id, person])), [state.staff])
  const activeStaff = state.staff.filter((person) => person.status === 'active')

  const inactiveCount = state.groups.reduce((total, group) => {
    return (
      total +
      [...group.level1, ...group.level2, ...group.level3].filter(
        (id) => memberById.get(id)?.status !== 'active',
      ).length
    )
  }, 0)

  function toggleGroup(group: ResponsibilityGroup, next: boolean) {
    update(
      (draft) => {
        const target = draft.groups.find((item) => item.id === group.id)
        if (target) target.active = next
      },
      {
        module: 'Notifications',
        entity: group.name,
        action: next ? 'Activated' : 'Deactivated',
        detail: `Responsibility group ${next ? 'enabled' : 'disabled'}`,
      },
    )
    toast.success(next ? 'Group activated' : 'Group paused', { description: group.name })
  }

  function saveGroup(input: Omit<ResponsibilityGroup, 'id'>, existing: ResponsibilityGroup | null) {
    if (!input.name.trim()) return 'Group name is required.'
    if (input.level1.length === 0) return 'Assign at least one Level 1 executive.'
    update(
      (draft) => {
        if (existing) {
          const target = draft.groups.find((item) => item.id === existing.id)
          if (target) Object.assign(target, input)
        } else {
          draft.groups.unshift({ ...input, id: newId('grp') })
        }
      },
      {
        module: 'Notifications',
        entity: input.name,
        action: existing ? 'Updated' : 'Created',
        detail: `${input.department} · ${input.level1.length + input.level2.length + input.level3.length} members across 3 levels`,
      },
    )
    toast.success(existing ? 'Responsibility group updated' : 'Responsibility group created')
    return null
  }

  function saveReplacement(group: ResponsibilityGroup, mapping: Record<string, string>) {
    const updates = Object.entries(mapping)
    if (updates.some(([, next]) => !next)) return 'Select a replacement for every inactive member.'
    update(
      (draft) => {
        const target = draft.groups.find((item) => item.id === group.id)
        if (!target) return
        for (const level of LEVELS) {
          target[level.key] = target[level.key].map((id) => mapping[id] ?? id)
        }
      },
      {
        module: 'Notifications',
        entity: group.name,
        action: 'Updated',
        detail: `Replacement PIC assigned for ${updates.length} inactive member(s)`,
      },
    )
    toast.success('Replacement PIC assigned', {
      description: 'Escalation routing now includes only active staff for those seats.',
    })
    setReplacement(null)
    return null
  }

  function toggleRule(rule: NotificationRule, next: boolean) {
    update(
      (draft) => {
        const target = draft.notificationRules.find((item) => item.id === rule.id)
        if (target) target.active = next
      },
      {
        module: 'Notifications',
        entity: rule.event,
        action: next ? 'Activated' : 'Deactivated',
        detail: `Notification template ${next ? 'enabled' : 'disabled'}`,
      },
    )
    toast.success(next ? 'Notification enabled' : 'Notification paused', { description: rule.event })
  }

  function saveRule(input: Omit<NotificationRule, 'id'>, existing: NotificationRule | null) {
    if (!input.event.trim()) return 'Event is required.'
    update(
      (draft) => {
        if (existing) {
          const target = draft.notificationRules.find((item) => item.id === existing.id)
          if (target) Object.assign(target, input)
        } else {
          draft.notificationRules.unshift({ ...input, id: newId('nr') })
        }
      },
      {
        module: 'Notifications',
        entity: input.event,
        action: existing ? 'Updated' : 'Created',
        detail: `Reminder ${input.reminderHours}h · L2 ${input.level2Hours}h · L3 ${input.level3Hours}h · ${input.channel}`,
      },
    )
    toast.success(existing ? 'Notification rule updated' : 'Notification rule created')
    return null
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">Notifications & escalation</h2>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Responsibility groups define who is notified; event templates define when and how often.
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {inactiveCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-danger/25 bg-danger-soft px-2.5 py-1.5 text-[10.5px] font-semibold text-danger">
              <ShieldAlert className="size-3.5" /> {inactiveCount} inactive seat{inactiveCount === 1 ? '' : 's'} need a PIC
            </span>
          ) : (
            <Pill tone="success">All seats covered</Pill>
          )}
        </div>
      </div>

      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { key: 'groups', label: 'Responsibility groups', count: state.groups.length },
          { key: 'rules', label: 'Notification rules', count: state.notificationRules.length },
        ]}
      />

      {tab === 'groups' ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10.5px] text-muted">
              Each group is routed by department and escalation level. Inactive or resigned members are flagged.
            </p>
            <button type="button" onClick={() => setGroupDialog({ item: null })} className="btn btn-primary btn-sm">
              <Plus className="size-3.5" /> New group
            </button>
          </div>

          <div className="grid items-start gap-3 xl:grid-cols-2">
            {state.groups.map((group) => {
              const allMembers = LEVELS.flatMap((level) => group[level.key])
              const inactive = allMembers.filter((id) => memberById.get(id)?.status !== 'active')
              return (
                <Card key={group.id} className={cn(!group.active && 'opacity-70')}>
                  <CardHeader
                    title={
                      <span className="flex items-center gap-2">
                        <span className="grid size-7 place-items-center rounded-lg bg-brand-soft text-brand">
                          <UsersRound className="size-3.5" />
                        </span>
                        {group.name}
                      </span>
                    }
                    sub={`${group.department} · ${allMembers.length} member${allMembers.length === 1 ? '' : 's'}`}
                    action={
                      <div className="flex items-center gap-2">
                        <Toggle checked={group.active} onChange={(next) => toggleGroup(group, next)} label={`Toggle ${group.name}`} size="sm" />
                        <button type="button" onClick={() => setGroupDialog({ item: group })} className="icon-btn icon-btn--sm" aria-label={`Edit ${group.name}`}>
                          <Pencil className="size-3.5" />
                        </button>
                        <button type="button" onClick={() => setGroupDelete(group)} className="icon-btn icon-btn--sm hover:border-danger/30 hover:bg-danger-soft hover:text-danger" aria-label={`Delete ${group.name}`}>
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    }
                  />
                  <CardBody className="space-y-3 pt-3">
                    {inactive.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-danger/25 bg-danger-soft px-3 py-2">
                        <UserX className="size-4 shrink-0 text-danger" />
                        <p className="min-w-0 flex-1 text-[10.5px] font-medium leading-snug text-danger">
                          {inactive.length} inactive or resigned member{inactive.length === 1 ? '' : 's'} in this group.
                          Assign a replacement PIC to keep escalation working.
                        </p>
                        <button type="button" onClick={() => setReplacement(group)} className="btn btn-sm border-danger/30 bg-surface text-danger hover:bg-surface-2">
                          Replace PIC
                        </button>
                      </div>
                    ) : null}

                    <div className="grid gap-2 sm:grid-cols-3">
                      {LEVELS.map((level) => (
                        <div key={level.key} className="rounded-[10px] border border-line bg-surface-2 p-2.5">
                          <p className="text-[9px] font-bold uppercase tracking-[0.06em] text-faint">{level.label}</p>
                          <p className="mb-1.5 text-[9px] text-faint">{level.hint}</p>
                          <div className="space-y-1">
                            {group[level.key].length === 0 ? (
                              <span className="text-[10px] italic text-faint">Unassigned</span>
                            ) : (
                              group[level.key].map((id) => {
                                const person = memberById.get(id)
                                const isInactive = person?.status !== 'active'
                                return (
                                  <div key={id} className={cn('flex items-center gap-1.5 rounded-md px-1.5 py-1', isInactive ? 'bg-danger-soft' : 'bg-surface')}>
                                    <span className={cn('grid size-5 shrink-0 place-items-center rounded-full text-[8px] font-bold', isInactive ? 'bg-danger/15 text-danger' : 'bg-brand-soft text-brand')}>
                                      {(person?.name ?? '?').slice(0, 1)}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                      <span className={cn('block truncate text-[10px] font-semibold', isInactive ? 'text-danger' : 'text-ink')}>
                                        {person?.name ?? 'Unknown member'}
                                      </span>
                                    </span>
                                    {isInactive ? <UserX className="size-3 shrink-0 text-danger" /> : null}
                                  </div>
                                )
                              })
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 text-[10px] text-faint">
                      <Clock3 className="size-3" />
                      Fallback uses the group department owner. All members receive email unless their profile is
                      inactive.
                    </div>
                  </CardBody>
                </Card>
              )
            })}
          </div>
        </div>
      ) : null}

      {tab === 'rules' ? (
        <Card>
          <CardHeader
            title="Notification rules by event"
            sub="Reminder cadence and escalation timing for each maintenance event."
            action={
              <button type="button" onClick={() => setRuleDialog({ item: null })} className="btn btn-primary btn-sm">
                <Plus className="size-3.5" /> New template
              </button>
            }
          />
          <div className="overflow-x-auto">
            <table className="data-table min-w-[900px]">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Reminder after</th>
                  <th>Escalate to Level 2</th>
                  <th>Escalate to Level 3</th>
                  <th>Channel</th>
                  <th>Active</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {state.notificationRules.map((rule) => (
                  <tr key={rule.id}>
                    <td>
                      <p className="font-semibold text-ink">{rule.event}</p>
                      <p className="mt-0.5 text-[10px] text-faint">Event template · {rule.id}</p>
                    </td>
                    <td>
                      <Pill tone="neutral" plain>{rule.reminderHours}h</Pill>
                    </td>
                    <td>
                      <Pill tone="warning" plain>{rule.level2Hours}h</Pill>
                    </td>
                    <td>
                      <Pill tone="danger" plain>{rule.level3Hours}h</Pill>
                    </td>
                    <td>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-2">
                        {rule.channel === 'Email' ? <Mail className="size-3.5 text-info" /> : <MessageSquare className="size-3.5 text-brand" />}
                        {rule.channel}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Toggle checked={rule.active} onChange={(next) => toggleRule(rule, next)} label={`Toggle ${rule.event}`} size="sm" />
                        <span className="text-[10.5px] font-semibold text-muted">{rule.active ? 'On' : 'Off'}</span>
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <button type="button" onClick={() => setTestRoute(rule)} className="btn btn-sm border-line" title="Preview routing">
                          <Send className="size-3.5" /> Test routing
                        </button>
                        <button type="button" onClick={() => setRuleDialog({ item: rule })} className="icon-btn icon-btn--sm" aria-label={`Edit ${rule.event}`}>
                          <Pencil className="size-3.5" />
                        </button>
                        <button type="button" onClick={() => setRuleDelete(rule)} className="icon-btn icon-btn--sm hover:border-danger/30 hover:bg-danger-soft hover:text-danger" aria-label={`Delete ${rule.event}`}>
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-start gap-2 border-t border-line px-4 py-3 text-[10.5px] text-muted">
            <BellRing className="mt-0.5 size-3.5 shrink-0 text-brand" />
            Reminder, Level 2 and Level 3 times are measured from the triggering event. Escalation skips inactive
            members.
          </div>
        </Card>
      ) : null}

      {groupDialog ? (
        <GroupDialog
          item={groupDialog.item}
          staff={activeStaff.map((person) => ({ id: person.id, name: person.name, department: person.department, position: person.position }))}
          onClose={() => setGroupDialog(null)}
          onSave={(input) => {
            const error = saveGroup(input, groupDialog.item)
            if (!error) setGroupDialog(null)
            return error
          }}
        />
      ) : null}

      {groupDelete ? (
        <ConfirmDialog
          title="Delete responsibility group?"
          message={
            <>
              <b className="text-ink-2">{groupDelete.name}</b> will be removed. Events routed to this group fall back to
              the department owner.
            </>
          }
          confirmLabel="Delete group"
          onCancel={() => setGroupDelete(null)}
          onConfirm={() => {
            update(
              (draft) => {
                draft.groups = draft.groups.filter((group) => group.id !== groupDelete.id)
              },
              {
                module: 'Notifications',
                entity: groupDelete.name,
                action: 'Deactivated',
                detail: 'Responsibility group deleted',
              },
            )
            toast.success('Group deleted')
            setGroupDelete(null)
          }}
        />
      ) : null}

      {replacement ? (
        <ReplacementDialog
          group={replacement}
          staff={activeStaff.map((person) => ({ id: person.id, name: person.name, position: person.position }))}
          memberById={memberById}
          onClose={() => setReplacement(null)}
          onSave={(mapping) => {
            const error = saveReplacement(replacement, mapping)
            return error
          }}
        />
      ) : null}

      {ruleDialog ? (
        <NotificationRuleDialog
          item={ruleDialog.item}
          onClose={() => setRuleDialog(null)}
          onSave={(input) => {
            const error = saveRule(input, ruleDialog.item)
            if (!error) setRuleDialog(null)
            return error
          }}
        />
      ) : null}

      {ruleDelete ? (
        <ConfirmDialog
          title="Delete notification rule?"
          message={
            <>
              The <b className="text-ink-2">{ruleDelete.event}</b> template will be removed. No notifications or
              escalations will be sent for that event.
            </>
          }
          confirmLabel="Delete template"
          onCancel={() => setRuleDelete(null)}
          onConfirm={() => {
            update(
              (draft) => {
                draft.notificationRules = draft.notificationRules.filter((rule) => rule.id !== ruleDelete.id)
              },
              {
                module: 'Notifications',
                entity: ruleDelete.event,
                action: 'Deactivated',
                detail: 'Notification template deleted',
              },
            )
            toast.success('Notification rule deleted')
            setRuleDelete(null)
          }}
        />
      ) : null}

      {testRoute ? (
        <TestRoutingDialog
          rule={testRoute}
          groups={state.groups}
          memberById={memberById}
          onClose={() => setTestRoute(null)}
        />
      ) : null}
    </div>
  )
}

function GroupDialog({
  item,
  staff,
  onClose,
  onSave,
}: {
  item: ResponsibilityGroup | null
  staff: { id: string; name: string; department: string; position: string }[]
  onClose: () => void
  onSave: (input: Omit<ResponsibilityGroup, 'id'>) => string | null
}) {
  const [name, setName] = useState(item?.name ?? '')
  const [department, setDepartment] = useState(item?.department ?? departmentOptions[0])
  const [level1, setLevel1] = useState<string[]>(item?.level1 ?? [])
  const [level2, setLevel2] = useState<string[]>(item?.level2 ?? [])
  const [level3, setLevel3] = useState<string[]>(item?.level3 ?? [])
  const [active, setActive] = useState(item?.active ?? true)
  const [error, setError] = useState<string | null>(null)

  const selections: Record<Level, [string[], (next: string[]) => void]> = {
    level1: [level1, setLevel1],
    level2: [level2, setLevel2],
    level3: [level3, setLevel3],
  }

  return (
    <Modal
      title={item ? 'Edit responsibility group' : 'New responsibility group'}
      sub="Assign an executive, manager and senior-management tier for escalation."
      icon={<UsersRound className="size-4" />}
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const message = onSave({ name, department, level1, level2, level3, active })
              if (message) setError(message)
            }}
          >
            <Check className="size-4" /> {item ? 'Save group' : 'Create group'}
          </button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
        <Field label="Group name" htmlFor="group-name">
          <input id="group-name" value={name} onChange={(event) => setName(event.target.value)} className="input" placeholder="e.g. Klang Maintenance Escalation" />
        </Field>
        <Field label="Department" htmlFor="group-department">
          <select id="group-department" value={department} onChange={(event) => setDepartment(event.target.value)} className="input">
            {departmentOptions.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </Field>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {LEVELS.map((level) => {
          const [selected, setSelected] = selections[level.key]
          const relevant = staff.filter((person) => person.department === department || selected.includes(person.id))
          return (
            <div key={level.key} className="rounded-[10px] border border-line">
              <div className="border-b border-line bg-surface-2 px-2.5 py-2">
                <p className="text-[10px] font-bold text-ink">{level.label}</p>
                <p className="text-[9px] text-faint">{level.hint}</p>
              </div>
              <div className="max-h-[190px] space-y-0.5 overflow-y-auto p-1.5">
                {relevant.length === 0 ? (
                  <p className="px-2 py-4 text-center text-[10px] text-faint">No staff in this department.</p>
                ) : (
                  relevant.map((person) => {
                    const checked = selected.includes(person.id)
                    return (
                      <label key={person.id} className={cn('flex cursor-pointer items-start gap-1.5 rounded-md px-1.5 py-1', checked ? 'bg-brand-soft' : 'hover:bg-surface-2')}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => setSelected(checked ? selected.filter((id) => id !== person.id) : [...selected, person.id])}
                          className="mt-0.5 size-3 accent-[var(--brand)]"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-[10.5px] font-semibold text-ink">{person.name}</span>
                          <span className="block truncate text-[9px] text-muted">{person.position}</span>
                        </span>
                      </label>
                    )
                  })
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-3 flex items-center gap-3 rounded-[10px] border border-line bg-surface-2 px-3 py-2.5">
        <div>
          <p className="text-[11.5px] font-semibold text-ink">Group active</p>
          <p className="text-[10px] text-muted">Inactive groups are skipped by notification rules.</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Toggle checked={active} onChange={setActive} label="Group active" />
          <StatusPill status={active ? 'active' : 'inactive'} />
        </div>
      </div>

      {error ? <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p> : null}
    </Modal>
  )
}

function ReplacementDialog({
  group,
  staff,
  memberById,
  onClose,
  onSave,
}: {
  group: ResponsibilityGroup
  staff: { id: string; name: string; position: string }[]
  memberById: Map<string, { id: string; name: string; status: string }>
  onClose: () => void
  onSave: (mapping: Record<string, string>) => string | null
}) {
  const inactive = LEVELS.flatMap((level) =>
    group[level.key]
      .map((id) => ({ id, level: level.label, person: memberById.get(id) }))
      .filter((entry) => entry.person?.status !== 'active'),
  )
  const [mapping, setMapping] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  return (
    <Modal
      title="Assign replacement PIC"
      sub={`${group.name} · ${inactive.length} inactive seat${inactive.length === 1 ? '' : 's'}`}
      icon={<UserCheck className="size-4" />}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const message = onSave(mapping)
              if (message) setError(message)
            }}
          >
            <UserCheck className="size-4" /> Assign replacements
          </button>
        </>
      }
    >
      <div className="space-y-2">
        {inactive.map((entry) => {
          const current = mapping[entry.id] ?? ''
          const available = staff.filter(
            (person) => person.id !== entry.id && !group.level1.concat(group.level2, group.level3).includes(person.id),
          )
          return (
            <div key={`${entry.level}-${entry.id}`} className="rounded-[10px] border border-danger/25 bg-danger-soft/60 p-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <UserX className="size-4 text-danger" />
                <div className="min-w-0">
                  <p className="text-[11.5px] font-semibold text-ink">{entry.person?.name ?? 'Unknown member'}</p>
                  <p className="text-[9.5px] text-danger">{entry.level} · inactive / resigned</p>
                </div>
              </div>
              <select
                value={current}
                onChange={(event) => setMapping((previous) => ({ ...previous, [entry.id]: event.target.value }))}
                className="input mt-2 h-[36px] text-[11.5px]"
                aria-label={`Replacement for ${entry.person?.name ?? 'member'}`}
              >
                <option value="">Select replacement PIC…</option>
                {available.map((person) => (
                  <option key={person.id} value={person.id}>{person.name} · {person.position}</option>
                ))}
              </select>
            </div>
          )
        })}
      </div>
      <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-faint">
        <UserPlus className="mt-0.5 size-3 shrink-0" />
        The replacement inherits the same escalation tier and will receive notifications immediately. The former
        member stays on historical audit records.
      </p>
      {error ? <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p> : null}
    </Modal>
  )
}

function NotificationRuleDialog({
  item,
  onClose,
  onSave,
}: {
  item: NotificationRule | null
  onClose: () => void
  onSave: (input: Omit<NotificationRule, 'id'>) => string | null
}) {
  const [event, setEvent] = useState(item?.event ?? NOTIFICATION_EVENTS[0])
  const [reminderHours, setReminderHours] = useState(item?.reminderHours ?? 4)
  const [level2Hours, setLevel2Hours] = useState(item?.level2Hours ?? 24)
  const [level3Hours, setLevel3Hours] = useState(item?.level3Hours ?? 48)
  const [channel, setChannel] = useState<NotificationRule['channel']>(item?.channel ?? 'Email + In-System')
  const [active, setActive] = useState(item?.active ?? true)
  const [error, setError] = useState<string | null>(null)

  return (
    <Modal
      title={item ? 'Edit notification rule' : 'New notification rule'}
      sub="Set the reminder and escalation cadence for one event."
      icon={<BellRing className="size-4" />}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (level2Hours <= reminderHours || level3Hours <= level2Hours) {
                setError('Escalation times must increase from reminder → Level 2 → Level 3.')
                return
              }
              const message = onSave({ event, reminderHours, level2Hours, level3Hours, channel, active })
              if (message) setError(message)
            }}
          >
            <Check className="size-4" /> {item ? 'Save rule' : 'Create rule'}
          </button>
        </>
      }
    >
      <Field label="Event" htmlFor="nr-event">
        <select id="nr-event" value={event} onChange={(event) => setEvent(event.target.value)} className="input">
          {NOTIFICATION_EVENTS.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      </Field>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Field label="Reminder (hours)" htmlFor="nr-reminder">
          <input id="nr-reminder" type="number" min={1} value={reminderHours} onChange={(event) => setReminderHours(Number(event.target.value))} className="input" />
        </Field>
        <Field label="Escalate L2 (hours)" htmlFor="nr-l2">
          <input id="nr-l2" type="number" min={1} value={level2Hours} onChange={(event) => setLevel2Hours(Number(event.target.value))} className="input" />
        </Field>
        <Field label="Escalate L3 (hours)" htmlFor="nr-l3">
          <input id="nr-l3" type="number" min={1} value={level3Hours} onChange={(event) => setLevel3Hours(Number(event.target.value))} className="input" />
        </Field>
      </div>

      <Field label="Channel" className="mt-3" htmlFor="nr-channel">
        <select id="nr-channel" value={channel} onChange={(event) => setChannel(event.target.value as NotificationRule['channel'])} className="input">
          <option value="Email">Email</option>
          <option value="In-System">In-System</option>
          <option value="Email + In-System">Email + In-System</option>
        </select>
      </Field>

      <div className="mt-3 flex items-center gap-3 rounded-[10px] border border-line bg-surface-2 px-3 py-2.5">
        <div>
          <p className="text-[11.5px] font-semibold text-ink">Rule active</p>
          <p className="text-[10px] text-muted">Paused rules do not send or escalate.</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Toggle checked={active} onChange={setActive} label="Notification rule active" />
          <StatusPill status={active ? 'active' : 'inactive'} />
        </div>
      </div>

      {error ? <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p> : null}
    </Modal>
  )
}

function TestRoutingDialog({
  rule,
  groups,
  memberById,
  onClose,
}: {
  rule: NotificationRule
  groups: ResponsibilityGroup[]
  memberById: Map<string, { id: string; name: string; position: string; status: string; email: string }>
  onClose: () => void
}) {
  const [groupFilter, setGroupFilter] = useState('all')
  const scopedGroups = groups.filter(
    (group) => group.active && (groupFilter === 'all' || group.id === groupFilter),
  )
  const [sent, setSent] = useState(false)

  const recipients = LEVELS.map((level) => {
    const ids = Array.from(new Set(scopedGroups.flatMap((group) => group[level.key])))
    return {
      ...level,
      members: ids.map((id) => memberById.get(id)).filter(Boolean),
      hours: level.key === 'level1' ? rule.reminderHours : level.key === 'level2' ? rule.level2Hours : rule.level3Hours,
    }
  })

  const [base] = useState(() => new Date())
  const at = (hours: number) =>
    new Intl.DateTimeFormat('en-MY', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(
      new Date(base.getTime() + hours * 3600 * 1000),
    )

  return (
    <Modal
      title="Test routing"
      sub={`${rule.event} · ${rule.channel}`}
      icon={<Send className="size-4" />}
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" onClick={onClose} className="btn">Close</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setSent(true)
              toast.success('Test notification queued', {
                description: `Simulated routing preview for ${rule.event}.`,
              })
            }}
          >
            <Send className="size-4" /> Send test notification
          </button>
        </>
      }
    >
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Responsibility group scope" className="min-w-[240px] flex-1" htmlFor="test-group">
          <select id="test-group" value={groupFilter} onChange={(event) => setGroupFilter(event.target.value)} className="input">
            <option value="all">All active groups ({groups.filter((group) => group.active).length})</option>
            {groups.filter((group) => group.active).map((group) => (
              <option key={group.id} value={group.id}>{group.name}</option>
            ))}
          </select>
        </Field>
        <Pill tone="info">Preview only</Pill>
      </div>

      <div className="mt-3 space-y-2">
        {recipients.map((level) => (
          <div key={level.key} className="rounded-[10px] border border-line">
            <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface-2 px-3 py-2">
              <span className="grid size-6 place-items-center rounded-md bg-brand-soft text-brand">
                <BellRing className="size-3" />
              </span>
              <p className="text-[11.5px] font-semibold text-ink">{level.label}</p>
              <span className="text-[9.5px] text-faint">{level.hint}</span>
              <span className="ml-auto flex items-center gap-1 text-[10px] font-semibold text-muted">
                <Clock3 className="size-3" /> {level.hours}h · ~{at(level.hours)}
              </span>
            </div>
            <div className="grid gap-1.5 p-2.5 sm:grid-cols-2">
              {level.members.length === 0 ? (
                <p className="col-span-full rounded-lg border border-dashed border-line px-3 py-3 text-center text-[10.5px] text-faint">
                  No active recipients in this tier for the selected scope.
                </p>
              ) : (
                level.members.map((person) => (
                  <div key={`${level.key}-${person!.id}`} className="flex items-center gap-2 rounded-lg border border-line bg-surface-2 px-2.5 py-1.5">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-[9px] font-bold text-brand">
                      {person!.name.slice(0, 1)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-semibold text-ink">{person!.name}</span>
                      <span className="block truncate text-[9px] text-muted">{person!.position}</span>
                    </span>
                    <span className="text-[9px] text-faint">{rule.channel === 'In-System' ? 'In-app' : person!.email}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-[10px] leading-relaxed text-muted">
        Level 1 receives the initial reminder after {rule.reminderHours}h. Level 2 is pulled in at {rule.level2Hours}h
        and Level 3 at {rule.level3Hours}h if the event remains unresolved. Inactive users are automatically skipped.
        {sent ? <span className="mt-1 block font-semibold text-success">Test notification simulated — no real messages were sent.</span> : null}
      </div>
    </Modal>
  )
}
