import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  CircleCheck,
  FilePenLine,
  Mail,
  Save,
  ShieldCheck,
  UserPlus,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardBody, CardHeader, Pill } from '@/components/ui'
import { cn } from '@/lib/utils'
import { useWorkspace, newId } from '../shared/workspace-context'
import {
  ROLES,
  ROLE_BY_KEY,
  SITE_NAMES,
  departmentOptions,
  type RoleKey,
  type Staff,
} from '../shared/workspace-data'
import { Field } from '../shared/kit'

export function AddStaffPage() {
  const { state, update } = useWorkspace()
  const navigate = useNavigate()

  const [employeeId, setEmployeeId] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [department, setDepartment] = useState<string>(departmentOptions[0])
  const [position, setPosition] = useState('')
  const [sites, setSites] = useState<string[]>([SITE_NAMES[0]])
  const [team, setTeam] = useState('')
  const [role, setRole] = useState<RoleKey>('technician')
  const [reportingTo, setReportingTo] = useState('')
  const [errors, setErrors] = useState<string[]>([])

  const normalizedId = employeeId.trim().toUpperCase()
  const idExists = useMemo(
    () => state.staff.some((person) => person.employeeId.toUpperCase() === normalizedId),
    [state.staff, normalizedId],
  )
  const emailExists = useMemo(
    () => state.staff.some((person) => person.email.toLowerCase() === email.trim().toLowerCase()),
    [state.staff, email],
  )

  function validate(requireAll: boolean) {
    const list: string[] = []
    if (!normalizedId) list.push('Employee ID is required.')
    else if (idExists) list.push('That Employee ID already exists.')
    if (!name.trim()) list.push('Full name is required.')
    if (requireAll) {
      if (!email.trim()) list.push('Email / AD username is required.')
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) list.push('Enter a valid email or AD username.')
      else if (emailExists) list.push('That email / AD username is already in use.')
      if (!position.trim()) list.push('Position is required.')
      if (sites.length === 0) list.push('Select at least one site.')
      if (!team.trim()) list.push('Team is required.')
    }
    setErrors(list)
    return list.length === 0
  }

  function persist(status: Staff['status'], submitted: boolean) {
    const record: Staff = {
      id: newId('st'),
      employeeId: normalizedId,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      department,
      position: position.trim(),
      sites,
      team: team.trim(),
      role,
      status,
      locked: false,
      reportingTo: reportingTo || null,
      lastLogin: '',
      phone: '',
    }
    update(
      (draft) => {
        draft.staff.unshift(record)
      },
      {
        module: 'Administration',
        entity: `${record.name} (${record.employeeId})`,
        action: 'Created',
        detail: submitted ? 'Account created and access request submitted' : 'Staff record saved as draft',
      },
      {
        module: 'Administration',
        event: 'create',
        reference: record.employeeId,
        detail: submitted ? 'New staff account created with access request' : 'New staff record saved as draft',
        reason: 'Authorised onboarding',
      },
    )
    toast.success(submitted ? 'Account created' : 'Draft saved', {
      description: submitted
        ? `${record.name} can sign in and the access request was sent to the IT Admin.`
        : `${record.name} was saved as a draft. Complete the record before creating the account.`,
    })
    navigate('/administration/staff')
  }

  function saveDraft() {
    if (!validate(false)) {
      toast.error('Complete the required identity fields before saving a draft.')
      return
    }
    persist('draft', false)
  }

  function createAccount() {
    if (!validate(true)) {
      toast.error('Check the highlighted requirements before creating the account.')
      return
    }
    persist('active', true)
  }

  const roleDef = ROLE_BY_KEY[role]
  const reportingOptions = state.staff.filter((person) => person.status === 'active')

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">Add new staff</h2>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Create a staff record, grant site access and submit the role assignment request for approval.
          </p>
        </div>
        <button type="button" onClick={() => navigate('/administration/staff')} className="btn btn-sm ml-auto">
          <ArrowLeft className="size-3.5" /> Back to staff records
        </button>
      </div>

      {errors.length > 0 ? (
        <div className="rounded-[12px] border border-danger/25 bg-danger-soft px-4 py-3">
          <p className="text-[11.5px] font-bold text-danger">Please correct the following before continuing</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5 text-[10.5px] text-danger">
            {errors.map((error) => <li key={error}>{error}</li>)}
          </ul>
        </div>
      ) : null}

      <div className="grid items-start gap-3 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHeader title="Staff identity" sub="Employee ID must be unique across the CMMS." action={<UserPlus className="size-4 text-faint" />} />
          <CardBody className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-[200px_1fr]">
              <Field label="Employee ID" htmlFor="new-employee-id" hint="Example: KSS-10801">
                <div className="relative">
                  <input
                    id="new-employee-id"
                    value={employeeId}
                    onChange={(event) => setEmployeeId(event.target.value.toUpperCase())}
                    className={cn('input font-mono uppercase pr-24', employeeId && (idExists ? 'border-danger' : 'border-success'))}
                    placeholder="KSS-10801"
                    maxLength={20}
                  />
                  {employeeId ? (
                    <span className={cn('pointer-events-none absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-md px-1.5 py-1 text-[9.5px] font-bold', idExists ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success')}>
                      {idExists ? <CircleCheck className="size-3 rotate-45" /> : <Check className="size-3" />}
                      {idExists ? 'Duplicate' : 'Available'}
                    </span>
                  ) : null}
                </div>
              </Field>
              <Field label="Full name" htmlFor="new-name">
                <input id="new-name" value={name} onChange={(event) => setName(event.target.value)} className="input" placeholder="As per employee record" maxLength={80} />
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Email / AD username" htmlFor="new-email" hint={email && emailExists ? 'Already assigned to another account.' : 'Directory identity used for sign-in.'}>
                <div className="relative">
                  <Mail className="input-icon size-4" />
                  <input
                    id="new-email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className={cn('input pl-9', email && emailExists && 'border-danger')}
                    placeholder="name@kossan.com"
                  />
                </div>
              </Field>
              <Field label="Position" htmlFor="new-position">
                <input id="new-position" value={position} onChange={(event) => setPosition(event.target.value)} className="input" placeholder="e.g. Mechanical Technician" maxLength={80} />
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Department" htmlFor="new-department">
                <select id="new-department" value={department} onChange={(event) => setDepartment(event.target.value)} className="input">
                  {departmentOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </Field>
              <Field label="Team" htmlFor="new-team" hint="Crew or functional team used for assignment.">
                <input id="new-team" value={team} onChange={(event) => setTeam(event.target.value)} className="input" placeholder="e.g. Mechanical A" maxLength={60} />
              </Field>
            </div>

            <div>
              <p className="label">Site access</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {SITE_NAMES.map((site) => {
                  const checked = sites.includes(site)
                  return (
                    <label key={site} className={cn('flex cursor-pointer items-center gap-2 rounded-[10px] border px-3 py-2.5', checked ? 'border-brand/25 bg-brand-soft/60' : 'border-line bg-surface-2')}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setSites(checked ? sites.filter((item) => item !== site) : [...sites, site])}
                        className="size-4 accent-[var(--brand)]"
                      />
                      <span>
                        <span className="block text-[11.5px] font-semibold text-ink">{site}</span>
                        <span className="block text-[9.5px] text-muted">
                          {checked ? 'Access granted' : 'No access'}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Role" htmlFor="new-role">
                <select id="new-role" value={role} onChange={(event) => setRole(event.target.value as RoleKey)} className="input">
                  {ROLES.map((option) => <option key={option.key} value={option.key}>{option.name}</option>)}
                </select>
              </Field>
              <Field label="Reporting person" htmlFor="new-reporting" hint="Used for hierarchy and approval routing.">
                <select id="new-reporting" value={reportingTo} onChange={(event) => setReportingTo(event.target.value)} className="input">
                  <option value="">No reporting person</option>
                  {reportingOptions.map((person) => (
                    <option key={person.id} value={person.id}>{person.name} · {ROLE_BY_KEY[person.role].short}</option>
                  ))}
                </select>
              </Field>
            </div>
          </CardBody>
        </Card>

        <div className="space-y-3 xl:col-span-4">
          <Card>
            <CardHeader title="Access request preview" sub="What the IT Admin will review before approval." />
            <CardBody className="space-y-3">
              <div className="flex items-center gap-2.5 rounded-[10px] border border-line bg-surface-2 p-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-[10px] font-bold text-brand">
                  {name ? name.split(' ').map((part) => part[0]).slice(0, 2).join('') : '—'}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[11.5px] font-bold text-ink">{name || 'New staff member'}</p>
                  <p className="truncate text-[10px] text-muted">{normalizedId || 'Employee ID'} · {position || 'Position'}</p>
                </div>
              </div>
              <div className="space-y-1.5">
                {[
                  { label: 'Department', value: department },
                  { label: 'Team', value: team || 'Not set' },
                  { label: 'Site access', value: sites.length ? sites.join(', ') : 'None selected' },
                  { label: 'Reporting person', value: reportingOptions.find((person) => person.id === reportingTo)?.name ?? 'Not set' },
                ].map((row) => (
                  <div key={row.label} className="flex items-start justify-between gap-2 text-[10.5px]">
                    <span className="text-muted">{row.label}</span>
                    <span className="max-w-[65%] text-right font-semibold text-ink">{row.value}</span>
                  </div>
                ))}
              </div>
              <div className="rounded-[10px] border border-brand/20 bg-brand-soft p-2.5">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 text-brand" />
                  <p className="text-[10.5px] font-bold text-brand">{roleDef.short}</p>
                  <Pill tone="brand" className="ml-auto">Requested role</Pill>
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-muted">{roleDef.description}</p>
              </div>
              <p className="text-[10px] leading-relaxed text-faint">
                Creating the account sends the access request to the System IT Admin. The new user appears as active but
                permissions remain those of the selected role.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-2">
              <button type="button" onClick={createAccount} className="btn btn-primary w-full">
                <UserPlus className="size-4" /> Create account &amp; submit access request
              </button>
              <button type="button" onClick={saveDraft} className="btn w-full">
                <FilePenLine className="size-4" /> Save draft
              </button>
              <p className="text-center text-[9.5px] text-faint">
                Deactivation is available later — staff records are never hard-deleted.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Onboarding checklist" sub="Completed automatically by this form." />
            <CardBody className="space-y-2">
              {[
                { label: 'Unique employee identity', done: Boolean(normalizedId) && !idExists },
                { label: 'Directory email verified', done: Boolean(email) && !emailExists },
                { label: 'Site scope selected', done: sites.length > 0 },
                { label: 'Reporting line assigned', done: Boolean(reportingTo) || role === 'manager' || role === 'it-admin' },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2 text-[10.5px]">
                  <span className={cn('grid size-4 place-items-center rounded-full', item.done ? 'bg-success-soft text-success' : 'bg-surface-3 text-faint')}>
                    <Check className="size-2.5" />
                  </span>
                  <span className={item.done ? 'text-ink-2' : 'text-muted'}>{item.label}</span>
                  {item.done ? <Save className="ml-auto size-3 text-success" /> : null}
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  )
}
