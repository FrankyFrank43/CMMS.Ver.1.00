import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Download,
  LockKeyhole,
  RotateCcw,
  Save,
  ShieldCheck,
  ShieldHalf,
  UsersRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardBody, CardHeader, Pill } from '@/components/ui'
import { cn } from '@/lib/utils'
import { useWorkspace } from '../shared/workspace-context'
import {
  ACCESS_MODULES,
  ACTIONS,
  ROLES,
  ROLE_BY_KEY,
  SITE_NAMES,
  type ActionKey,
  type AccessModule,
  type PermissionSet,
  type RoleKey,
  type SiteScope,
} from '../shared/workspace-data'
import { Field, Toggle, downloadCsv, formatDate } from '../shared/kit'

function copyPermissions(source: Record<RoleKey, PermissionSet>): Record<RoleKey, PermissionSet> {
  return JSON.parse(JSON.stringify(source)) as Record<RoleKey, PermissionSet>
}

function copyScopes(source: Record<RoleKey, SiteScope>): Record<RoleKey, SiteScope> {
  return JSON.parse(JSON.stringify(source)) as Record<RoleKey, SiteScope>
}

export function UserAccessPage() {
  const { state, update } = useWorkspace()
  const navigate = useNavigate()
  const [activeRole, setActiveRole] = useState<RoleKey>('technician')
  const [drafts, setDrafts] = useState<Record<RoleKey, PermissionSet>>(() => copyPermissions(state.permissions))
  const [scopes, setScopes] = useState<Record<RoleKey, SiteScope>>(() => copyScopes(state.siteScopes))

  const role = ROLE_BY_KEY[activeRole]
  const draft = drafts[activeRole]
  const scope = scopes[activeRole]
  const saved = state.permissions[activeRole]
  const savedScope = state.siteScopes[activeRole]
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved) || JSON.stringify(scope) !== JSON.stringify(savedScope)

  const counts = useMemo(() => {
    const map = {} as Record<RoleKey, number>
    for (const item of ROLES) {
      map[item.key] = state.staff.filter((person) => person.role === item.key).length
    }
    return map
  }, [state.staff])

  const granted = ACCESS_MODULES.reduce(
    (total, moduleName) => total + ACTIONS.filter((action) => draft[moduleName][action.key]).length,
    0,
  )
  const totalPermissions = ACCESS_MODULES.length * ACTIONS.length

  function setPermission(moduleName: AccessModule, action: ActionKey, next: boolean) {
    setDrafts((current) => ({
      ...current,
      [activeRole]: {
        ...current[activeRole],
        [moduleName]: { ...current[activeRole][moduleName], [action]: next },
      },
    }))
  }

  function setModule(moduleName: AccessModule, next: boolean) {
    setDrafts((current) => ({
      ...current,
      [activeRole]: {
        ...current[activeRole],
        [moduleName]: {
          view: next,
          create: next,
          update: next,
          approve: next,
          export: next,
        },
      },
    }))
  }

  function setScope<K extends keyof SiteScope>(key: K, value: SiteScope[K]) {
    setScopes((current) => ({
      ...current,
      [activeRole]: { ...current[activeRole], [key]: value },
    }))
  }

  function saveAccess() {
    if (!scope.reviewDate) {
      toast.error('An access review date is required')
      return
    }
    update(
      (current) => {
        current.permissions[activeRole] = drafts[activeRole]
        current.siteScopes[activeRole] = scopes[activeRole]
      },
      {
        module: 'User Access',
        entity: `${role.name} permissions`,
        action: 'Updated',
        detail: `${granted}/${totalPermissions} permissions · ${scope.scope} · review ${scope.reviewDate}`,
      },
      {
        module: 'Administration',
        event: 'edit',
        reference: role.short,
        detail: `Updated permission matrix for ${role.name}`,
        reason: 'Access review',
      },
    )
    toast.success('Access updated', {
      description: `${role.name} now has ${granted} of ${totalPermissions} permissions.`,
    })
  }

  function resetRole() {
    setDrafts((current) => ({ ...current, [activeRole]: copyPermissions(state.permissions)[activeRole] }))
    setScopes((current) => ({ ...current, [activeRole]: copyScopes(state.siteScopes)[activeRole] }))
    toast.success('Unsaved changes reverted', { description: role.name })
  }

  function toggleSod(id: string, next: boolean) {
    const rule = state.sodRules.find((item) => item.id === id)
    update(
      (current) => {
        const target = current.sodRules.find((item) => item.id === id)
        if (target) target.active = next
      },
      {
        module: 'User Access',
        entity: rule?.name ?? 'Segregation of duties',
        action: next ? 'Activated' : 'Deactivated',
        detail: `Segregation-of-duties rule ${next ? 'enforced' : 'waived'}`,
      },
    )
    toast.success(next ? 'SoD rule enforced' : 'SoD rule disabled', { description: rule?.name })
  }

  function exportUsers() {
    downloadCsv('cmms-users.csv', [
      ['Employee ID', 'Full name', 'Email / AD username', 'Department', 'Position', 'Role', 'Site access', 'Account status', 'Last login'],
      ...state.staff.map((person) => [
        person.employeeId,
        person.name,
        person.email,
        person.department,
        person.position,
        ROLE_BY_KEY[person.role].name,
        person.sites.join(' | '),
        person.status,
        person.lastLogin,
      ]),
    ])
    toast.success('Users exported', { description: `${state.staff.length} rows written to CSV.` })
  }

  function exportMatrix() {
    downloadCsv('cmms-roles-permissions.csv', [
      ['Role', 'Module', ...ACTIONS.map((action) => action.label), 'Site scope', 'Access review date'],
      ...ROLES.flatMap((item) =>
        ACCESS_MODULES.map((moduleName) => [
          item.name,
          moduleName,
          ...ACTIONS.map((action) => (state.permissions[item.key][moduleName][action.key] ? 'Yes' : 'No')),
          item.key === activeRole ? scope.scope : state.siteScopes[item.key].scope,
          item.key === activeRole ? scope.reviewDate : state.siteScopes[item.key].reviewDate,
        ]),
      ),
    ])
    toast.success('Roles & permissions exported', { description: `${ROLES.length * ACCESS_MODULES.length} matrix rows written to CSV.` })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">User access & permissions</h2>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Seven seeded roles with module-level actions, site scope and segregation-of-duties controls.
          </p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button type="button" onClick={exportUsers} className="btn btn-sm">
            <Download className="size-3.5" /> Export users
          </button>
          <button type="button" onClick={exportMatrix} className="btn btn-sm">
            <Download className="size-3.5" /> Export roles &amp; permissions
          </button>
        </div>
      </div>

      <div className="grid items-start gap-3 xl:grid-cols-12">
        <Card className="xl:col-span-3">
          <CardHeader title="Access roles" sub={`${ROLES.length} predefined roles`} />
          <CardBody className="space-y-1 p-2.5">
            {ROLES.map((item) => {
              const active = item.key === activeRole
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveRole(item.key)}
                  className={cn(
                    'flex w-full items-start gap-2.5 rounded-[10px] border px-2.5 py-2 text-left transition-colors',
                    active ? 'border-brand/20 bg-brand-soft' : 'border-transparent hover:border-line hover:bg-surface-2',
                  )}
                >
                  <span className={cn('mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg', active ? 'bg-surface text-brand' : 'bg-surface-3 text-muted')}>
                    <ShieldHalf className="size-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-[11.5px] font-semibold', active ? 'text-brand' : 'text-ink')}>{item.short}</span>
                    <span className="block text-[9.5px] text-muted">{counts[item.key]} user(s)</span>
                  </span>
                  {item.key === 'it-admin' ? <LockKeyhole className={cn('size-3', active ? 'text-brand' : 'text-faint')} /> : null}
                </button>
              )
            })}
          </CardBody>
          <div className="border-t border-line px-3 py-3">
            <button type="button" onClick={() => navigate('/administration/staff')} className="btn btn-sm w-full">
              <UsersRound className="size-3.5" /> View staff records
            </button>
          </div>
        </Card>

        <div className="space-y-3 xl:col-span-9">
          <Card>
            <CardHeader
              title={role.name}
              sub={role.description}
              action={
                <div className="flex items-center gap-2">
                  {dirty ? <Pill tone="warning">Unsaved</Pill> : <Pill tone="success">Saved</Pill>}
                  <button type="button" onClick={resetRole} className="btn btn-sm" disabled={!dirty}>
                    <RotateCcw className="size-3.5" /> Reset
                  </button>
                  <button type="button" onClick={saveAccess} className="btn btn-primary btn-sm" disabled={!dirty}>
                    <Save className="size-3.5" /> Save access
                  </button>
                </div>
              }
            />
            <CardBody className="grid gap-3 sm:grid-cols-3">
              <Field label="Site access scope" htmlFor="scope-select">
                <select id="scope-select" value={scope.scope} onChange={(event) => setScope('scope', event.target.value as SiteScope['scope'])} className="input h-[38px] text-[12px]">
                  <option value="All sites">All sites</option>
                  <option value="Assigned sites">Assigned sites</option>
                  <option value="Primary site">Primary site</option>
                </select>
              </Field>
              <Field label="Access review date" htmlFor="scope-review">
                <input id="scope-review" type="date" value={scope.reviewDate} onChange={(event) => setScope('reviewDate', event.target.value)} className="input h-[38px] text-[12px]" />
              </Field>
              <div className="rounded-[10px] border border-line bg-surface-2 px-3 py-2">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-faint">Coverage</p>
                <p className="mt-0.5 text-[12px] font-bold text-ink">{granted}/{totalPermissions} actions</p>
                <p className="text-[9.5px] text-muted">
                  {scope.scope} · {counts[activeRole]} assigned user(s)
                </p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Permission matrix"
              sub="View, create, update, approve / acknowledge / close and export access by module. Changes require Save access."
              action={<ShieldCheck className="size-4 text-faint" />}
            />
            <div className="overflow-x-auto">
              <table className="data-table min-w-[760px]">
                <thead>
                  <tr>
                    <th>Module</th>
                    {ACTIONS.map((action) => (
                      <th key={action.key} className="text-center">{action.label}</th>
                    ))}
                    <th className="text-center">Full module</th>
                  </tr>
                </thead>
                <tbody>
                  {ACCESS_MODULES.map((moduleName) => {
                    const all = ACTIONS.every((action) => draft[moduleName][action.key])
                    return (
                      <tr key={moduleName}>
                        <td>
                          <p className="font-semibold text-ink">{moduleName}</p>
                          <p className="mt-0.5 text-[9.5px] text-faint">
                            {ACTIONS.filter((action) => draft[moduleName][action.key]).length} of {ACTIONS.length} actions
                          </p>
                        </td>
                        {ACTIONS.map((action) => (
                          <td key={action.key} className="text-center">
                            <div className="flex justify-center">
                              <Toggle
                                checked={draft[moduleName][action.key]}
                                onChange={(next) => setPermission(moduleName, action.key, next)}
                                label={`${moduleName} ${action.label}`}
                                size="sm"
                              />
                            </div>
                          </td>
                        ))}
                        <td className="text-center">
                          <div className="flex justify-center">
                            <Toggle checked={all} onChange={(next) => setModule(moduleName, next)} label={`${moduleName} full access`} size="sm" />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 text-[10.5px] text-muted">
              <ShieldCheck className="size-3.5 text-success" />
              The System IT Admin role is a superuser and should always retain all actions. Role changes trigger
              re-authentication under Master Settings.
            </div>
          </Card>
        </div>
      </div>

      <div className="grid items-start gap-3 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader
            title="Segregation of duties (SoD)"
            sub="Conflicting access rules enforced at the transaction layer. Toggle to relax or restore a control."
          />
          <div className="divide-y divide-line">
            {state.sodRules.map((rule) => (
              <div key={rule.id} className="flex items-start gap-3 px-5 py-3">
                <span className={cn('icon-chip', rule.active ? 'icon-chip--brand' : 'icon-chip--success')}>
                  {rule.active ? <LockKeyhole /> : <ShieldCheck />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[11.5px] font-semibold text-ink">{rule.name}</p>
                    <Pill tone={rule.active ? 'brand' : 'neutral'}>{rule.active ? 'Enforced' : 'Off'}</Pill>
                  </div>
                  <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{rule.description}</p>
                </div>
                <Toggle checked={rule.active} onChange={(next) => toggleSod(rule.id, next)} label={`Toggle ${rule.name}`} size="sm" />
              </div>
            ))}
          </div>
          <div className="flex items-start gap-2 border-t border-line px-4 py-3 text-[10.5px] text-muted">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" />
            Disabling a rule is audited. Conflicting actions remain blocked for in-flight approvals until the
            transaction completes.
          </div>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader title="Access review summary" sub="What to review before the next recertification." />
          <CardBody className="space-y-2.5">
            {ROLES.map((item) => {
              const itemScope = item.key === activeRole ? scope : state.siteScopes[item.key]
              return (
                <div key={item.key} className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface-2 px-2.5 py-2">
                  <span className={cn('size-2 rounded-full', counts[item.key] ? 'bg-success' : 'bg-faint')} />
                  <span className="min-w-0 flex-1 truncate text-[10.5px] font-semibold text-ink">{item.short}</span>
                  <span className="tag">{itemScope.scope}</span>
                  <span className="text-[9.5px] text-faint">{formatDate(itemScope.reviewDate)}</span>
                </div>
              )
            })}
            <div className="rounded-[10px] border border-line bg-surface-2 p-3">
              <p className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-faint">Sites in scope</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {SITE_NAMES.map((site) => <span key={site} className="tag">{site}</span>)}
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  )
}
