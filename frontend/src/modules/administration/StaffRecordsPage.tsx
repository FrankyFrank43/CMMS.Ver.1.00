import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/features/auth/auth-context'
import {
  Check,
  Download,
  FilterX,
  Pencil,
  Plus,
  ShieldAlert,
  UserCheck,
  UserX,
  UsersRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, Card, CardBody, Pill } from '@/components/ui'
import { cn } from '@/lib/utils'
import { useWorkspace } from '../shared/workspace-context'
import {
  ROLES,
  ROLE_BY_KEY,
  SELF_STAFF_ID,
  SITE_NAMES,
  departmentOptions,
  type RoleKey,
  type Staff,
} from '../shared/workspace-data'
import {
  AccountStatusPill,
  Field,
  Modal,
  NoRows,
  SearchBox,
  downloadCsv,
  formatDateTime,
} from '../shared/kit'

type StatusFilter = 'all' | 'active' | 'inactive' | 'draft' | 'locked'

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All account statuses' },
  { value: 'active', label: 'Active accounts' },
  { value: 'inactive', label: 'Inactive accounts' },
  { value: 'draft', label: 'Draft accounts' },
  { value: 'locked', label: 'Locked / failed login' },
]

export function StaffRecordsPage() {
  const { state, update } = useWorkspace()
  const { profile, updateProfile } = useAuth()
  const [params] = useSearchParams()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [site, setSite] = useState('all')
  const [department, setDepartment] = useState('all')
  const [role, setRole] = useState<'all' | RoleKey>('all')
  const [editing, setEditing] = useState<Staff | null>(null)
  const [accountAction, setAccountAction] = useState<{ person: Staff; action: 'deactivate' | 'reactivate' } | null>(null)

  const [prevParams, setPrevParams] = useState(params)
  if (prevParams !== params) {
    setPrevParams(params)
    const nextStatus = params.get('status')
    if (nextStatus === 'active' || nextStatus === 'inactive' || nextStatus === 'draft' || nextStatus === 'locked') {
      setStatus(nextStatus)
    }
    const nextSite = params.get('site')
    if (nextSite) setSite(nextSite)
    const nextDepartment = params.get('department')
    if (nextDepartment) setDepartment(nextDepartment)
    const nextRole = params.get('role')
    if (nextRole && ROLES.some((item) => item.key === nextRole)) setRole(nextRole as RoleKey)
  }

  const groupsFor = useMemo(() => {
    const map = new Map<string, string[]>()
    for (const group of state.groups) {
      for (const id of [...group.level1, ...group.level2, ...group.level3]) {
        map.set(id, [...(map.get(id) ?? []), group.name])
      }
    }
    return map
  }, [state.groups])

  const staff = useMemo(() => {
    const query = search.trim().toLowerCase()
    return state.staff.filter((person) => {
      if (query && !`${person.name} ${person.employeeId} ${person.email} ${person.position} ${person.team}`.toLowerCase().includes(query)) return false
      if (status === 'locked' && !person.locked) return false
      if (status !== 'all' && status !== 'locked' && person.status !== status) return false
      if (site !== 'all' && !person.sites.includes(site)) return false
      if (department !== 'all' && person.department !== department) return false
      if (role !== 'all' && person.role !== role) return false
      return true
    })
  }, [state.staff, search, status, site, department, role])

  const warned = staff.filter((person) => groupsFor.has(person.id))
  const filtersActive = search !== '' || status !== 'all' || site !== 'all' || department !== 'all' || role !== 'all'

  function clearFilters() {
    setSearch('')
    setStatus('all')
    setSite('all')
    setDepartment('all')
    setRole('all')
  }

  function saveStaff(person: Staff, input: StaffEditInput) {
    if (!input.name.trim() || !input.email.trim()) return 'Full name and email are required.'
    const duplicate = state.staff.some(
      (item) => item.email.toLowerCase() === input.email.trim().toLowerCase() && item.id !== person.id,
    )
    if (duplicate) return 'That email / AD username is already used by another account.'
    update(
      (draft) => {
        const target = draft.staff.find((item) => item.id === person.id)
        if (!target) return
        Object.assign(target, {
          ...input,
          name: input.name.trim(),
          email: input.email.trim(),
          team: input.team.trim(),
        })
      },
      {
        module: 'Administration',
        entity: `${person.name} (${person.employeeId})`,
        action: 'Updated',
        detail: `Profile, role (${ROLE_BY_KEY[input.role].short}) and site access updated`,
      },
      {
        module: 'Administration',
        event: 'edit',
        reference: person.employeeId,
        detail: `Updated staff record for ${person.name}`,
        reason: 'Authorised account administration',
      },
    )
    if (person.id === SELF_STAFF_ID || (profile?.email && person.email.toLowerCase() === profile.email.toLowerCase())) {
      void updateProfile({
        full_name: input.name.trim(),
        email: input.email.trim(),
        role: input.role as unknown as NonNullable<typeof profile>['role'],
      })
    }
    toast.success('Staff record updated', { description: `${input.name}'s authorised fields were saved.` })
    return null
  }

  function runAccountAction(person: Staff, action: 'deactivate' | 'reactivate', reason: string) {
    if (!reason.trim()) {
      toast.error('A reason is required for this change')
      return
    }
    const nextActive = action === 'reactivate'
    update(
      (draft) => {
        const target = draft.staff.find((item) => item.id === person.id)
        if (!target) return
        target.status = nextActive ? 'active' : 'inactive'
        if (nextActive) target.locked = false
      },
      {
        module: 'Administration',
        entity: `${person.name} (${person.employeeId})`,
        action: nextActive ? 'Activated' : 'Deactivated',
        detail: reason.trim(),
      },
      {
        module: 'Administration',
        event: 'status',
        reference: person.employeeId,
        detail: `Account ${nextActive ? 'reactivated' : 'deactivated'}`,
        reason: reason.trim(),
      },
    )
    toast.success(nextActive ? 'Account reactivated' : 'Account deactivated', {
      description: nextActive ? `${person.name} can sign in again.` : `${person.name}'s record is retained with full history.`,
    })
    setAccountAction(null)
  }

  function exportStaff() {
    downloadCsv('cmms-staff-records.csv', [
      ['Employee ID', 'Full name', 'Email / AD username', 'Department', 'Position', 'Site access', 'Team', 'Role', 'Account status', 'Locked', 'Reporting person', 'Last login'],
      ...staff.map((person) => [
        person.employeeId,
        person.name,
        person.email,
        person.department,
        person.position,
        person.sites.join(' | '),
        person.team,
        ROLE_BY_KEY[person.role].name,
        person.status,
        person.locked ? 'Yes' : 'No',
        state.staff.find((item) => item.id === person.reportingTo)?.name ?? '',
        person.lastLogin,
      ]),
    ])
    toast.success('Staff records exported', { description: `${staff.length} rows written to CSV.` })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">Staff records</h2>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Edit authorised fields, manage account status and review access. Staff records are never hard-deleted.
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={exportStaff} className="btn btn-sm">
            <Download className="size-3.5" /> Export
          </button>
          <Link to="/administration/staff/new" className="btn btn-primary btn-sm">
            <Plus className="size-3.5" /> Add new staff
          </Link>
        </div>
      </div>

      <Card>
        <CardBody className="space-y-3 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            <SearchBox value={search} onChange={setSearch} placeholder="Search name, employee ID, email, team…" className="w-full sm:w-[280px]" />
            <select value={status} onChange={(event) => setStatus(event.target.value as StatusFilter)} className="input h-[38px] w-auto text-[11.5px]" aria-label="Account status filter">
              {STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <select value={site} onChange={(event) => setSite(event.target.value)} className="input h-[38px] w-auto text-[11.5px]" aria-label="Site filter">
              <option value="all">All sites</option>
              {SITE_NAMES.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
            <select value={department} onChange={(event) => setDepartment(event.target.value)} className="input h-[38px] w-auto text-[11.5px]" aria-label="Department filter">
              <option value="all">All departments</option>
              {departmentOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
            <select value={role} onChange={(event) => setRole(event.target.value as 'all' | RoleKey)} className="input h-[38px] w-auto text-[11.5px]" aria-label="Role filter">
              <option value="all">All roles</option>
              {ROLES.map((option) => <option key={option.key} value={option.key}>{option.short}</option>)}
            </select>
            {filtersActive ? (
              <button type="button" onClick={clearFilters} className="btn btn-ghost btn-sm">
                <FilterX className="size-3.5" /> Clear
              </button>
            ) : null}
            <span className="ml-auto text-[10.5px] font-semibold text-muted">
              {staff.length} of {state.staff.length} accounts
            </span>
          </div>

          {warned.length > 0 ? (
            <div className="flex flex-wrap items-start gap-2 rounded-[10px] border border-warning/30 bg-warning-soft px-3 py-2.5">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" />
              <p className="min-w-0 flex-1 text-[10.5px] leading-relaxed text-warning">
                <b>{warned.length} account{warned.length === 1 ? '' : 's'} in this list belong to a responsibility group.</b>{' '}
                Deactivating them requires an Admin to assign a replacement PIC so escalation routing does not break.
                {warned.slice(0, 3).map((person) => (
                  <span key={person.id} className="ml-1 font-semibold">
                    {person.name} ({groupsFor.get(person.id)?.join(', ')})
                  </span>
                ))}
                {warned.length > 3 ? <span> · +{warned.length - 3} more</span> : null}
              </p>
              <Link to="/master-settings/notifications" className="text-[10.5px] font-bold text-warning underline underline-offset-2">
                Manage groups
              </Link>
            </div>
          ) : null}
        </CardBody>

        <div className="overflow-x-auto">
          <table className="data-table min-w-[1160px]">
            <thead>
              <tr>
                <th>Employee ID</th>
                <th>Full name</th>
                <th>Department</th>
                <th>Position</th>
                <th>Site access</th>
                <th>Team</th>
                <th>Role</th>
                <th>Account status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {staff.length === 0 ? (
                <NoRows colSpan={9}>No staff records match the current filters.</NoRows>
              ) : (
                staff.map((person) => {
                  const inGroups = groupsFor.get(person.id) ?? []
                  return (
                    <tr key={person.id}>
                      <td>
                        <span className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-2">
                          {person.employeeId}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <Avatar name={person.name} src={person.avatarUrl} size="sm" />
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 font-semibold text-ink">
                              {person.name}
                              {person.id === SELF_STAFF_ID ? (
                                <span className="rounded bg-brand-soft px-1 py-0.5 text-[8.5px] font-bold uppercase tracking-wide text-brand">
                                  You
                                </span>
                              ) : null}
                              {inGroups.length > 0 ? (
                                <span title={`Responsibility group: ${inGroups.join(', ')}`}>
                                  <ShieldAlert className="size-3.5 text-warning" />
                                </span>
                              ) : null}
                            </p>
                            <p className="truncate text-[9.5px] text-faint">{person.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="text-[11px]">{person.department}</td>
                      <td className="text-[11px]">{person.position}</td>
                      <td>
                        <div className="flex max-w-[170px] flex-wrap gap-1">
                          {person.sites.map((assignment) => (
                            <span key={assignment} className="tag">
                              {assignment.replace('Site ', '').replace(' — ', ' · ')}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-[11px]">{person.team}</td>
                      <td>
                        <Pill tone={ROLE_BY_KEY[person.role].tone} plain>
                          {ROLE_BY_KEY[person.role].short}
                        </Pill>
                      </td>
                      <td>
                        <div className="flex flex-col items-start gap-1">
                          <AccountStatusPill status={person.status} />
                          {person.locked ? (
                            <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-danger">
                              <LockGlyph /> Locked / failed login
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => setEditing(person)} className="icon-btn icon-btn--sm" aria-label={`Edit ${person.name}`} title="Edit authorised fields">
                            <Pencil className="size-3.5" />
                          </button>
                          {person.status === 'inactive' ? (
                            <button
                              type="button"
                              onClick={() => setAccountAction({ person, action: 'reactivate' })}
                              className="btn btn-sm h-[30px] border-success/30 text-success hover:bg-success-soft"
                              title="Reactivate account"
                            >
                              <UserCheck className="size-3.5" /> Reactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setAccountAction({ person, action: 'deactivate' })}
                              className="btn btn-sm h-[30px] border-danger/25 text-danger hover:bg-danger-soft"
                              title="Deactivate account — record is retained"
                            >
                              <UserX className="size-3.5" /> Deactivate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 text-[10.5px] text-muted">
          <UsersRound className="size-3.5 text-faint" />
          Showing {staff.length} account{staff.length === 1 ? '' : 's'}. Deleted users are never removed — deactivation
          preserves audit history and responsibility ownership.
          <span className="ml-auto text-faint">Last directory sync {formatDateTime(state.ad.lastSync)}</span>
        </div>
      </Card>

      {editing ? (
        <StaffEditDialog
          person={editing}
          staff={state.staff}
          groupsFor={groupsFor.get(editing.id) ?? []}
          onClose={() => setEditing(null)}
          onSave={(input) => {
            const error = saveStaff(editing, input)
            if (!error) setEditing(null)
            return error
          }}
        />
      ) : null}

      {accountAction ? (
        <AccountActionDialog
          person={accountAction.person}
          action={accountAction.action}
          groups={groupsFor.get(accountAction.person.id) ?? []}
          onClose={() => setAccountAction(null)}
          onConfirm={(reason) => runAccountAction(accountAction.person, accountAction.action, reason)}
        />
      ) : null}
    </div>
  )
}

function LockGlyph() {
  return (
    <span className="grid size-3 place-items-center rounded-full bg-danger-soft">
      <span className="size-1.5 rounded-full bg-danger" />
    </span>
  )
}

interface StaffEditInput {
  name: string
  email: string
  department: string
  position: string
  sites: string[]
  team: string
  role: RoleKey
  reportingTo: string | null
}

function StaffEditDialog({
  person,
  staff,
  groupsFor,
  onClose,
  onSave,
}: {
  person: Staff
  staff: Staff[]
  groupsFor: string[]
  onClose: () => void
  onSave: (input: StaffEditInput) => string | null
}) {
  const [name, setName] = useState(person.name)
  const [email, setEmail] = useState(person.email)
  const [department, setDepartment] = useState(person.department)
  const [position, setPosition] = useState(person.position)
  const [sites, setSites] = useState<string[]>(person.sites)
  const [team, setTeam] = useState(person.team)
  const [role, setRole] = useState<RoleKey>(person.role)
  const [reportingTo, setReportingTo] = useState(person.reportingTo ?? '')
  const [error, setError] = useState<string | null>(null)

  return (
    <Modal
      title="Edit staff record"
      sub={`${person.employeeId} · employee ID and audit history are locked`}
      icon={<Pencil className="size-4" />}
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const message = onSave({
                name,
                email,
                department,
                position,
                sites,
                team,
                role,
                reportingTo: reportingTo || null,
              })
              if (message) setError(message)
            }}
          >
            <Check className="size-4" /> Save authorised changes
          </button>
        </>
      }
    >
      {groupsFor.length > 0 ? (
        <div className="mb-3 flex items-start gap-2 rounded-[10px] border border-warning/30 bg-warning-soft px-3 py-2">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" />
          <p className="text-[10.5px] leading-relaxed text-warning">
            This user is an escalation member of <b>{groupsFor.join(', ')}</b>. Role or site changes can affect
            notification routing. Assign a replacement PIC in Master Settings before deactivation.
          </p>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Full name" htmlFor="edit-name">
          <input id="edit-name" value={name} onChange={(event) => setName(event.target.value)} className="input" />
        </Field>
        <Field label="Email / AD username" htmlFor="edit-email">
          <input id="edit-email" value={email} onChange={(event) => setEmail(event.target.value)} className="input" />
        </Field>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Department" htmlFor="edit-department">
          <select id="edit-department" value={department} onChange={(event) => setDepartment(event.target.value)} className="input">
            {departmentOptions.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </Field>
        <Field label="Position" htmlFor="edit-position">
          <input id="edit-position" value={position} onChange={(event) => setPosition(event.target.value)} className="input" />
        </Field>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Role" htmlFor="edit-role">
          <select id="edit-role" value={role} onChange={(event) => setRole(event.target.value as RoleKey)} className="input">
            {ROLES.map((option) => <option key={option.key} value={option.key}>{option.name}</option>)}
          </select>
        </Field>
        <Field label="Team" htmlFor="edit-team">
          <input id="edit-team" value={team} onChange={(event) => setTeam(event.target.value)} className="input" />
        </Field>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <p className="label">Site access</p>
          <div className="grid gap-1.5 rounded-[10px] border border-line p-2">
            {SITE_NAMES.map((option) => {
              const checked = sites.includes(option)
              return (
                <label key={option} className={cn('flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5', checked ? 'bg-brand-soft' : 'hover:bg-surface-2')}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => setSites(checked ? sites.filter((item) => item !== option) : [...sites, option])}
                    className="size-3.5 accent-[var(--brand)]"
                  />
                  <span className="text-[11px] font-medium text-ink">{option}</span>
                </label>
              )
            })}
          </div>
        </div>
        <Field label="Reporting person" htmlFor="edit-reporting" hint="Controls hierarchy placement and approval routing.">
          <select id="edit-reporting" value={reportingTo} onChange={(event) => setReportingTo(event.target.value)} className="input">
            <option value="">No reporting person</option>
            {staff.filter((item) => item.id !== person.id && item.status !== 'inactive').map((item) => (
              <option key={item.id} value={item.id}>{item.name} · {ROLE_BY_KEY[item.role].short}</option>
            ))}
          </select>
        </Field>
      </div>

      <p className="mt-3 rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-[10px] leading-relaxed text-muted">
        Authorised Administrators can edit profile, role, site access and reporting line. Only the System IT Admin can
        change a role, and every change is written to the audit trail with a reason.
      </p>

      {error ? <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p> : null}
    </Modal>
  )
}

function AccountActionDialog({
  person,
  action,
  groups,
  onClose,
  onConfirm,
}: {
  person: Staff
  action: 'deactivate' | 'reactivate'
  groups: string[]
  onClose: () => void
  onConfirm: (reason: string) => void
}) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const deactivate = action === 'deactivate'

  return (
    <Modal
      title={deactivate ? 'Deactivate account' : 'Reactivate account'}
      sub={`${person.name} · ${person.employeeId}`}
      icon={deactivate ? <UserX className="size-4" /> : <UserCheck className="size-4" />}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button
            type="button"
            className={cn('btn', deactivate ? 'btn-primary' : 'btn-primary')}
            onClick={() => {
              if (!reason.trim()) {
                setError('A reason is mandatory for account status changes.')
                return
              }
              onConfirm(reason)
            }}
          >
            {deactivate ? <UserX className="size-4" /> : <UserCheck className="size-4" />}
            {deactivate ? 'Deactivate account' : 'Reactivate account'}
          </button>
        </>
      }
    >
      <div className={cn('rounded-[10px] border px-3 py-2.5', deactivate ? 'border-danger/25 bg-danger-soft' : 'border-success/25 bg-success-soft')}>
        <p className={cn('text-[11px] font-semibold', deactivate ? 'text-danger' : 'text-success')}>
          {deactivate
            ? 'The account will be blocked from signing in. Nothing is deleted.'
            : 'The account will be able to sign in again with its existing role and site scope.'}
        </p>
        <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
          {deactivate
            ? 'Work history, approvals and audit records remain linked to this user.'
            : 'The user will regain access immediately unless their role has changed.'}
        </p>
      </div>

      {deactivate && groups.length > 0 ? (
        <div className="mt-3 flex items-start gap-2 rounded-[10px] border border-warning/30 bg-warning-soft px-3 py-2">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" />
          <p className="text-[10.5px] leading-relaxed text-warning">
            This user is a member of <b>{groups.join(', ')}</b>. Assign a replacement PIC in Master Settings →
            Notifications before deactivating or escalation will skip their seat.
          </p>
        </div>
      ) : null}

      <Field label="Reason for change" className="mt-3" htmlFor="account-reason" hint="Mandatory · written to the QA audit trail.">
        <textarea
          id="account-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className="input h-[78px] resize-none py-2"
          placeholder={deactivate ? 'e.g. Resignation effective 31 Dec 2026' : 'e.g. Returned from extended leave'}
        />
      </Field>

      {error ? <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p> : null}
    </Modal>
  )
}
