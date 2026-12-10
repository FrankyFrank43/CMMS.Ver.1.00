import { useMemo, useState } from 'react'
import {
  Building2,
  ChevronDown,
  ChevronRight,
  Network,
  Pencil,
  Save,
  ShieldAlert,
  UserRound,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardBody, CardHeader, Pill } from '@/components/ui'
import { cn } from '@/lib/utils'
import { useWorkspace } from '../shared/workspace-context'
import {
  ROLE_BY_KEY,
  departmentOptions,
  type Staff,
} from '../shared/workspace-data'
import { KpiCard } from '../shared/kit'

interface TreeNode {
  person: Staff
  children: TreeNode[]
}

function buildTree(members: Staff[]): TreeNode[] {
  const ids = new Set(members.map((person) => person.id))
  const byParent = new Map<string, Staff[]>()
  for (const person of members) {
    const parent = person.reportingTo && ids.has(person.reportingTo) ? person.reportingTo : 'root'
    byParent.set(parent, [...(byParent.get(parent) ?? []), person])
  }
  const seen = new Set<string>()
  function walk(parent: string, depth: number): TreeNode[] {
    if (depth > 6) return []
    return (byParent.get(parent) ?? [])
      .filter((person) => !seen.has(person.id))
      .map((person) => {
        seen.add(person.id)
        return { person, children: walk(person.id, depth + 1) }
      })
  }
  return walk('root', 0)
}

export function StaffHierarchyPage() {
  const { state, update } = useWorkspace()
  const [openDepartments, setOpenDepartments] = useState<Set<string>>(() => new Set(departmentOptions))
  const [openNodes, setOpenNodes] = useState<Set<string>>(() => new Set(state.staff.map((person) => person.id)))
  const [editingId, setEditingId] = useState<string | null>(null)

  const departments = useMemo(() => {
    return departmentOptions
      .map((department) => {
        const members = state.staff.filter((person) => person.department === department)
        return {
          department,
          members,
          tree: buildTree(members),
          managers: members.filter((person) => person.role === 'manager').length,
          withoutManager: members.length > 0 && !members.some((person) => person.role === 'manager'),
        }
      })
      .filter((group) => group.members.length > 0)
  }, [state.staff])

  const managers = state.staff.filter((person) => person.role === 'manager').length
  const supervisors = state.staff.filter((person) => person.role === 'supervisor').length
  const engineers = state.staff.filter((person) => person.role === 'engineer').length
  const unassigned = state.staff.filter(
    (person) => !person.reportingTo && person.role !== 'manager' && person.role !== 'it-admin',
  )

  function toggleDepartment(department: string) {
    setOpenDepartments((current) => {
      const next = new Set(current)
      if (next.has(department)) next.delete(department)
      else next.add(department)
      return next
    })
  }

  function toggleNode(id: string) {
    setOpenNodes((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function expandAll() {
    setOpenDepartments(new Set(departments.map((group) => group.department)))
    setOpenNodes(new Set(state.staff.map((person) => person.id)))
  }

  function collapseAll() {
    setOpenDepartments(new Set())
    setOpenNodes(new Set())
  }

  function reassign(person: Staff, input: { reportingTo: string | null; team: string }) {
    if (input.reportingTo === person.id) {
      toast.error('A staff member cannot report to themselves.')
      return
    }
    update(
      (draft) => {
        const target = draft.staff.find((item) => item.id === person.id)
        if (!target) return
        target.reportingTo = input.reportingTo
        target.team = input.team.trim()
      },
      {
        module: 'Administration',
        entity: `${person.name} (${person.employeeId})`,
        action: 'Updated',
        detail: `Reporting line → ${state.staff.find((item) => item.id === input.reportingTo)?.name ?? 'None'} · team ${input.team.trim()}`,
      },
      {
        module: 'Administration',
        event: 'edit',
        reference: person.employeeId,
        detail: 'Reassigned reporting line and team',
        reason: 'Organisational change',
      },
    )
    setEditingId(null)
    toast.success('Reporting line updated', { description: `${person.name} now reports to ${state.staff.find((item) => item.id === input.reportingTo)?.name ?? 'no manager'}.` })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">Staff hierarchy</h2>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Department → Engineering Manager → Supervisor / Tech Lead → Engineer → Technicians. Reassign reporting lines
            and teams inline.
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={expandAll} className="btn btn-sm">Expand all</button>
          <button type="button" onClick={collapseAll} className="btn btn-sm">Collapse all</button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Departments" value={departments.length} hint={`${state.staff.length} staff mapped`} icon={<Building2 className="size-4" />} tone="brand" />
        <KpiCard label="Managers & supervisors" value={`${managers} / ${supervisors}`} hint="Approval and verification layer" icon={<Network className="size-4" />} tone="info" />
        <KpiCard label="Engineers" value={engineers} hint="Technical ownership and planning" icon={<UserRound className="size-4" />} tone="success" />
        <KpiCard label="Without reporting line" value={unassigned.length} hint="Excludes managers and IT Admin" icon={<ShieldAlert className="size-4" />} tone={unassigned.length ? 'warning' : 'neutral'} />
      </div>

      {departments.some((group) => group.withoutManager) ? (
        <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-warning/30 bg-warning-soft px-3 py-2.5 text-[10.5px] text-warning">
          <ShieldAlert className="size-4 shrink-0" />
          <p className="min-w-0 flex-1">
            {departments.filter((group) => group.withoutManager).map((group) => group.department).join(', ')} has staff
            but no Engineering Manager. Assign a manager so escalations have an owner.
          </p>
        </div>
      ) : null}

      <Card>
        <CardHeader title="Organisation tree" sub="Click a department or person to expand. Use the pencil to reassign report and team." />
        <CardBody className="space-y-2">
          {departments.map((group) => {
            const open = openDepartments.has(group.department)
            return (
              <div key={group.department} className="overflow-hidden rounded-[12px] border border-line">
                <button
                  type="button"
                  onClick={() => toggleDepartment(group.department)}
                  className="flex w-full items-center gap-2.5 bg-surface-2 px-3 py-2.5 text-left transition-colors hover:bg-surface-3"
                >
                  {open ? <ChevronDown className="size-4 text-faint" /> : <ChevronRight className="size-4 text-faint" />}
                  <span className="grid size-8 place-items-center rounded-lg bg-brand-soft text-brand">
                    <Building2 className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12px] font-bold text-ink">{group.department}</span>
                    <span className="block text-[9.5px] text-muted">
                      {group.members.length} staff · {group.managers} manager(s)
                    </span>
                  </span>
                  {group.withoutManager ? <Pill tone="warning">No manager</Pill> : <Pill tone="success">Managed</Pill>}
                </button>

                {open ? (
                  <div className="space-y-1.5 p-2.5">
                    {group.tree.length === 0 ? (
                      <p className="px-3 py-4 text-center text-[11px] text-faint">No reporting structure yet.</p>
                    ) : (
                      group.tree.map((node) => (
                        <TreeRow
                          key={node.person.id}
                          node={node}
                          depth={0}
                          staff={state.staff}
                          openNodes={openNodes}
                          onToggle={toggleNode}
                          editingId={editingId}
                          onEdit={setEditingId}
                          onCancel={() => setEditingId(null)}
                          onSave={reassign}
                        />
                      ))
                    )}
                  </div>
                ) : null}
              </div>
            )
          })}
        </CardBody>
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 text-[10.5px] text-muted">
          <Network className="size-3.5 text-faint" />
          Inline changes update the reporting person and team immediately. Role and department changes stay in Staff
          Records under change control.
        </div>
      </Card>
    </div>
  )
}

function TreeRow({
  node,
  depth,
  staff,
  openNodes,
  onToggle,
  editingId,
  onEdit,
  onCancel,
  onSave,
}: {
  node: TreeNode
  depth: number
  staff: Staff[]
  openNodes: Set<string>
  onToggle: (id: string) => void
  editingId: string | null
  onEdit: (id: string | null) => void
  onCancel: () => void
  onSave: (person: Staff, input: { reportingTo: string | null; team: string }) => void
}) {
  const { person, children } = node
  const open = openNodes.has(person.id)
  const editing = editingId === person.id
  const role = ROLE_BY_KEY[person.role]
  const manager = staff.find((item) => item.id === person.reportingTo)

  return (
    <div>
      <div
        className={cn(
          'flex flex-wrap items-center gap-2 rounded-[10px] border px-2.5 py-2 transition-colors',
          editing ? 'border-brand/30 bg-brand-soft/40' : 'border-line bg-surface hover:bg-surface-2',
        )}
        style={{ marginLeft: depth * 18 }}
      >
        {children.length > 0 ? (
          <button type="button" onClick={() => onToggle(person.id)} className="grid size-5 shrink-0 place-items-center rounded text-faint hover:bg-surface-3 hover:text-ink" aria-label={open ? 'Collapse' : 'Expand'}>
            {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          </button>
        ) : (
          <span className="size-5 shrink-0" />
        )}

        <span className={cn('grid size-7 shrink-0 place-items-center rounded-full text-[9px] font-bold', person.status === 'inactive' ? 'bg-danger-soft text-danger' : 'bg-brand-soft text-brand')}>
          {person.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-1.5 text-[11.5px] font-semibold text-ink">
            {person.name}
            <Pill tone={role.tone} plain>{role.short}</Pill>
            {person.status === 'inactive' ? <Pill tone="danger">Inactive</Pill> : null}
          </p>
          <p className="truncate text-[9.5px] text-muted">
            {person.position} · {person.team || 'No team'} · {manager ? `Reports to ${manager.name}` : 'No reporting person'}
          </p>
        </div>
        {!editing ? (
          <button type="button" onClick={() => onEdit(person.id)} className="btn btn-sm h-[30px]">
            <Pencil className="size-3" /> Reassign
          </button>
        ) : null}
      </div>

      {editing ? (
        <InlineReassign
          person={person}
          staff={staff}
          depth={depth}
          onCancel={onCancel}
          onSave={(input) => onSave(person, input)}
        />
      ) : null}

      {open && children.length > 0 ? (
        <div className="mt-1.5 space-y-1.5">
          {children.map((child) => (
            <TreeRow
              key={child.person.id}
              node={child}
              depth={depth + 1}
              staff={staff}
              openNodes={openNodes}
              onToggle={onToggle}
              editingId={editingId}
              onEdit={onEdit}
              onCancel={onCancel}
              onSave={onSave}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}

function InlineReassign({
  person,
  staff,
  depth,
  onCancel,
  onSave,
}: {
  person: Staff
  staff: Staff[]
  depth: number
  onCancel: () => void
  onSave: (input: { reportingTo: string | null; team: string }) => void
}) {
  const [reportingTo, setReportingTo] = useState(person.reportingTo ?? '')
  const [team, setTeam] = useState(person.team)

  return (
    <div className="mt-1.5 rounded-[10px] border border-brand/25 bg-brand-soft/40 p-2.5" style={{ marginLeft: depth * 18 + 20 }}>
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <div>
          <label htmlFor={`report-${person.id}`} className="label">Reports to</label>
          <select id={`report-${person.id}`} value={reportingTo} onChange={(event) => setReportingTo(event.target.value)} className="input h-[34px] text-[11px]">
            <option value="">No reporting person</option>
            {staff
              .filter((item) => item.id !== person.id && item.status !== 'inactive')
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {ROLE_BY_KEY[item.role].short}
                </option>
              ))}
          </select>
        </div>
        <div>
          <label htmlFor={`team-${person.id}`} className="label">Team</label>
          <input id={`team-${person.id}`} value={team} onChange={(event) => setTeam(event.target.value)} className="input h-[34px] text-[11px]" />
        </div>
        <div className="flex items-end gap-1.5">
          <button type="button" onClick={() => onSave({ reportingTo: reportingTo || null, team })} className="btn btn-primary btn-sm h-[34px]">
            <Save className="size-3.5" /> Save
          </button>
          <button type="button" onClick={onCancel} className="icon-btn icon-btn--sm h-[34px] w-[34px]">
            <X className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
