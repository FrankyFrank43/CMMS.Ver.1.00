import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowUpRight,
  LockKeyhole,
  Network,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  UserRoundCheck,
  UsersRound,
  UserX,
} from 'lucide-react'
import { Card, CardBody, CardHeader, Pill } from '@/components/ui'
import { useWorkspace } from '../shared/workspace-context'
import { ROLES, SITE_NAMES } from '../shared/workspace-data'
import { KpiCard, formatDateTime } from '../shared/kit'
import { cn } from '@/lib/utils'

export function AdministrationOverview() {
  const { state } = useWorkspace()
  const navigate = useNavigate()

  const active = state.staff.filter((person) => person.status === 'active')
  const inactive = state.staff.filter((person) => person.status === 'inactive')
  const drafts = state.staff.filter((person) => person.status === 'draft')
  const locked = state.staff.filter((person) => person.locked)

  const roleCounts = useMemo(
    () =>
      ROLES.map((role) => ({
        role,
        count: state.staff.filter((person) => person.role === role.key).length,
      })),
    [state.staff],
  )

  const siteCounts = SITE_NAMES.map((site) => ({
    site,
    count: state.staff.filter((person) => person.sites.includes(site)).length,
  }))

  const groupWarnings = state.groups
    .map((group) => {
      const ids = [...group.level1, ...group.level2, ...group.level3]
      return {
        group,
        inactive: ids.filter((id) => state.staff.find((person) => person.id === id)?.status !== 'active'),
      }
    })
    .filter((entry) => entry.inactive.length > 0)

  const recent = state.changes.filter((change) =>
    ['Administration', 'User Access', 'Notifications'].includes(change.module),
  )

  function openStaff(params: Record<string, string>) {
    const query = new URLSearchParams(params).toString()
    navigate(`/administration/staff${query ? `?${query}` : ''}`)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">Administration overview</h2>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Account health, access coverage and exceptions across both sites.
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={() => navigate('/administration/staff/new')} className="btn btn-primary btn-sm">
            <UserPlus className="size-3.5" /> Add staff
          </button>
          <button type="button" onClick={() => navigate('/administration/user-access')} className="btn btn-sm">
            <ShieldCheck className="size-3.5" /> Review access
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total user accounts" value={state.staff.length} hint={`${drafts.length} draft account(s) not yet submitted`} icon={<UsersRound className="size-4" />} tone="brand" onClick={() => openStaff({})} />
        <KpiCard label="Active accounts" value={active.length} hint="Staff able to sign in today" icon={<UserRoundCheck className="size-4" />} tone="success" onClick={() => openStaff({ status: 'active' })} />
        <KpiCard label="Inactive accounts" value={inactive.length} hint="Deactivated — never deleted" icon={<UserX className="size-4" />} tone="warning" onClick={() => openStaff({ status: 'inactive' })} />
        <KpiCard label="Failed login / locked" value={locked.length} hint="Exceptions requiring IT Admin review" icon={<LockKeyhole className="size-4" />} tone="danger" onClick={() => openStaff({ status: 'locked' })} />
      </div>

      <div className="grid items-start gap-3 xl:grid-cols-12">
        <Card className="xl:col-span-5">
          <CardHeader
            title="Users by role"
            sub="Distribution across the seven seeded access roles."
            action={
              <button type="button" onClick={() => navigate('/administration/user-access')} className="card-link">
                Permissions <ArrowUpRight className="size-3" />
              </button>
            }
          />
          <CardBody className="space-y-2.5">
            {roleCounts.map(({ role, count }) => (
              <button
                key={role.key}
                type="button"
                onClick={() => openStaff({ role: role.key })}
                className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-surface-2"
              >
                <span className="w-[132px] shrink-0 truncate text-[10.5px] font-semibold text-ink-2">{role.short}</span>
                <span className="h-[6px] flex-1 overflow-hidden rounded-full bg-surface-3">
                  <span
                    className="block h-full rounded-full bg-brand transition-[width] duration-700"
                    style={{ width: `${state.staff.length ? (count / state.staff.length) * 100 : 0}%`, opacity: count === 0 ? 0 : 0.35 + (count / Math.max(state.staff.length, 1)) * 0.65 }}
                  />
                </span>
                <span className="w-5 text-right text-[10.5px] font-bold text-muted">{count}</span>
              </button>
            ))}
            <div className="border-t border-line pt-2">
              {ROLES.filter((role) => !state.staff.some((person) => person.role === role.key)).map((role) => (
                <p key={role.key} className="text-[10px] text-faint">No account assigned to {role.short}.</p>
              ))}
            </div>
          </CardBody>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader title="Users by site" sub="Site access assignment count." />
          <CardBody className="space-y-3">
            {siteCounts.map(({ site, count }) => (
              <div key={site}>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[11px] font-semibold text-ink-2">{site}</span>
                  <span className="text-[11px] font-bold text-ink">{count}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-3">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${state.staff.length ? (count / state.staff.length) * 100 : 0}%`,
                      backgroundImage: 'linear-gradient(90deg, var(--brand), var(--brand-600))',
                    }}
                  />
                </div>
              </div>
            ))}
            <div className="rounded-[10px] border border-line bg-surface-2 p-2.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.06em] text-faint">Multi-site access</p>
              <p className="mt-1 text-[11px] text-muted">
                <b className="text-ink">{state.staff.filter((person) => person.sites.length > 1).length}</b> accounts can
                work across both sites. Scope is reviewed per role.
              </p>
            </div>
          </CardBody>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader title="Exceptions requiring attention" sub="Resolve before the next access review." />
          <CardBody className="space-y-2">
            <button type="button" onClick={() => openStaff({ status: 'locked' })} className="flex w-full items-start gap-2.5 rounded-[10px] border border-line bg-surface-2 px-3 py-2.5 text-left transition-colors hover:border-line-strong">
              <span className="icon-chip icon-chip--danger"><LockKeyhole /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-semibold text-ink">Locked or failed-login accounts</span>
                <span className="block text-[10px] text-muted">{locked.length} account(s) need an unlock decision</span>
              </span>
              <Pill tone="danger">{locked.length}</Pill>
            </button>
            <button type="button" onClick={() => navigate('/master-settings/notifications')} className="flex w-full items-start gap-2.5 rounded-[10px] border border-line bg-surface-2 px-3 py-2.5 text-left transition-colors hover:border-line-strong">
              <span className="icon-chip icon-chip--warning"><ShieldAlert /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-semibold text-ink">Inactive members in responsibility groups</span>
                <span className="block text-[10px] text-muted">{groupWarnings.length} group(s) need a replacement PIC</span>
              </span>
              <Pill tone="warning">{groupWarnings.reduce((total, entry) => total + entry.inactive.length, 0)}</Pill>
            </button>
            <button type="button" onClick={() => openStaff({ status: 'draft' })} className="flex w-full items-start gap-2.5 rounded-[10px] border border-line bg-surface-2 px-3 py-2.5 text-left transition-colors hover:border-line-strong">
              <span className="icon-chip icon-chip--info"><UserPlus /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-semibold text-ink">Draft accounts awaiting submission</span>
                <span className="block text-[10px] text-muted">{drafts.length} staff record(s) saved as draft</span>
              </span>
              <Pill tone="info">{drafts.length}</Pill>
            </button>
            <button type="button" onClick={() => navigate('/administration/hierarchy')} className="flex w-full items-start gap-2.5 rounded-[10px] border border-line bg-surface-2 px-3 py-2.5 text-left transition-colors hover:border-line-strong">
              <span className="icon-chip icon-chip--brand"><Network /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-semibold text-ink">Reporting-line gaps</span>
                <span className="block text-[10px] text-muted">
                  {state.staff.filter((person) => !person.reportingTo && person.role !== 'manager' && person.role !== 'it-admin').length} staff without a reporting person
                </span>
              </span>
              <Pill tone="brand">Review</Pill>
            </button>
          </CardBody>
        </Card>
      </div>

      <div className="grid items-start gap-3 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader
            title="Recent administrative changes"
            sub="Account, role and responsibility-group changes."
            action={<span className="text-[10px] text-faint">{recent.length} entries</span>}
          />
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Entity</th>
                  <th>Action</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {recent.slice(0, 7).map((change) => (
                  <tr key={change.id} className="cursor-default">
                    <td className="whitespace-nowrap text-[10px] text-faint">{formatDateTime(change.at)}</td>
                    <td>
                      <p className="text-[11px] font-semibold text-ink">{change.entity}</p>
                      <p className="text-[9.5px] text-faint">{change.module} · {change.by}</p>
                    </td>
                    <td>
                      <Pill tone={change.action === 'Created' ? 'success' : change.action === 'Deactivated' ? 'danger' : 'info'}>
                        {change.action}
                      </Pill>
                    </td>
                    <td className="max-w-[260px] truncate text-[10.5px] text-muted">{change.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader title="Access posture" sub="Quick governance snapshot." />
          <CardBody className="space-y-2.5">
            {roleCounts.map(({ role, count }) => {
              const scope = state.siteScopes[role.key].scope
              return (
                <div key={role.key} className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface-2 px-2.5 py-2">
                  <span className={cn('size-2 rounded-full', count > 0 ? 'bg-success' : 'bg-faint')} />
                  <span className="min-w-0 flex-1 truncate text-[10.5px] font-semibold text-ink">{role.short}</span>
                  <span className="tag">{scope}</span>
                  <span className="text-[10px] text-faint">{count} user{count === 1 ? '' : 's'}</span>
                </div>
              )
            })}
            <p className="pt-1 text-[10px] leading-relaxed text-faint">
              Next access recertification:{' '}
              <b className="text-ink-2">
                {formatDateTime(
                  Object.values(state.siteScopes)
                    .map((scope) => scope.reviewDate)
                    .sort()[0],
                )}
              </b>
            </p>
          </CardBody>
        </Card>
      </div>
    </div>
  )
}
