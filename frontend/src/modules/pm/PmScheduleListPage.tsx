import { useMemo, useState } from 'react'
import { FolderTree, History, Plus, Save, Search, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Pill, type PillTone } from '@/components/ui'
import { useAuth } from '@/features/auth/auth-context'
import { Drawer, Modal } from '@/modules/shared/kit'
import { useWorkspace } from '@/modules/shared/workspace-context'
import { departmentOptions } from '@/modules/shared/workspace-data'
import { loadMasterAutoGenPresets, loadMasterPmFrequencies } from '@/modules/master-settings/masterPmStore'
import { HierarchyPickerModal } from '@/modules/work-request/HierarchyPickerModal'
import { SearchableSelect, type SelectOption } from '@/modules/work-request/SearchableSelect'
import { cn } from '@/lib/utils'
import { isSuperuserRole, normalizeRoleKey } from '@/lib/roles'
import {
  generateScheduleCode,
  loadPmGenLogs,
  loadPmSchedules,
  loadPmTaskLists,
  makePmAuditEntry,
  savePmSchedules,
} from './pmStore'
import type { PmFrequency, PmSchedule, PmScheduleStatus } from './types'

const STATUS_TONE: Record<PmScheduleStatus, PillTone> = {
  active: 'success',
  draft: 'neutral',
  suspended: 'warning',
  inactive: 'danger',
}

export function PmScheduleListPage() {
  const { profile } = useAuth()
  const roleKey = normalizeRoleKey(profile?.role)
  const canEditPm =
    isSuperuserRole(profile?.role) ||
    ['manager', 'pem_manager', 'engineering_manager', 'engineer', 'pem_engineer', 'maintenance_engineer', 'supervisor', 'planner', 'champion', 'site_champion'].includes(roleKey)
  const { state: workspace } = useWorkspace()
  const actor = profile?.full_name || 'Current User'
  const [schedules, setSchedules] = useState<PmSchedule[]>(() => loadPmSchedules())
  const taskListsArr = useMemo(() => loadPmTaskLists(), [])
  const taskLists = useMemo(() => new Map(taskListsArr.map((t) => [t.id, t])), [taskListsArr])
  const genLogs = useMemo(() => loadPmGenLogs(), [])

  const [createOpen, setCreateOpen] = useState(false)
  const [siteCode, setSiteCode] = useState('SITE1')
  const [title, setTitle] = useState('')
  const [locationId, setLocationId] = useState('')
  const [locationPath, setLocationPath] = useState('')
  const [assetId, setAssetId] = useState('')
  const [assetLabel, setAssetLabel] = useState('')
  const [taskListId, setTaskListId] = useState('')
  const [generateType, setGenerateType] = useState<'generated' | 'one-time'>('generated')
  const [autoGenPreset, setAutoGenPreset] = useState(() => loadMasterAutoGenPresets()[1] ?? '3 Days')
  const [frequency, setFrequency] = useState<PmFrequency>('Monthly')
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [workGroup, setWorkGroup] = useState<string>(departmentOptions[0] ?? 'Mechanical Maintenance')
  const [sparePartsList, setSparePartsList] = useState<{ id: string; code: string; name: string; onHand: number; qty: number }[]>([])
  const [selectedPart, setSelectedPart] = useState('')
  const [consumable, setConsumable] = useState('')
  const [vendorId, setVendorId] = useState('')
  const [assignedTo, setAssignedTo] = useState<string[]>([])
  const [schedulingMode, setSchedulingMode] = useState<'fixed' | 'floating'>('fixed')
  const [status, setStatus] = useState<PmScheduleStatus>('active')
  const [hierarchyMode, setHierarchyMode] = useState<'location' | 'asset' | null>(null)

  const masterFrequencies = useMemo(() => loadMasterPmFrequencies(), [])
  const masterAutoGenPresets = useMemo(() => loadMasterAutoGenPresets(), [])

  const staffOptions: SelectOption[] = useMemo(() => {
    const teams = Array.from(new Set(workspace.staff.map((s) => s.team).filter(Boolean))).map((t) => ({
      value: `Team: ${t}`,
      label: `Team: ${t}`,
      hint: 'Functional Team',
    }))
    const people = workspace.staff
      .filter((s) => s.status === 'active')
      .map((s) => ({ value: s.name, label: s.name, hint: s.department }))
    return [...teams, ...people]
  }, [workspace.staff])

  function handleCreateSchedule() {
    if (!title.trim() || !locationId || !taskListId) {
      toast.error('Schedule Title, Location, and PM Task are required.')
      return
    }
    const code = generateScheduleCode(schedules, siteCode)
    const newSched: PmSchedule = {
      id: `pm-${Date.now()}`,
      scheduleCode: code,
      title: title.trim(),
      siteCode,
      locationId,
      locationPath,
      assetId: assetId || null,
      assetLabel: assetLabel || null,
      taskListId,
      frequency,
      startDate,
      nextDueDate: startDate,
      leadTimeDays: generateType === 'generated' ? 3 : 0,
      priority: 'P3 — Normal',
      workGroup,
      assignedTo,
      spareParts: sparePartsList,
      consumable,
      vendorId,
      schedulingMode,
      status,
      createdAt: new Date().toISOString(),
      auditTrail: [makePmAuditEntry(actor, 'Schedule Created', '—', `${code} (${status})`)],
    }
    const next = [newSched, ...schedules]
    setSchedules(next)
    savePmSchedules(next)
    setCreateOpen(false)
    toast.success(`PM Schedule ${code} created.`)
  }

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selected, setSelected] = useState<PmSchedule | null>(null)
  const [editingSchedule, setEditingSchedule] = useState(false)
  const [editDraft, setEditDraft] = useState<PmSchedule | null>(null)
  const [tab, setTab] = useState<'details' | 'audit'>('details')
  const [suspendTarget, setSuspendTarget] = useState<PmSchedule | null>(null)
  const [suspendReason, setSuspendReason] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return schedules.filter((s) => {
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false
      if (!q) return true
      return (
        s.scheduleCode.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.locationPath.toLowerCase().includes(q) ||
        (s.assetLabel ?? '').toLowerCase().includes(q)
      )
    })
  }, [schedules, search, statusFilter])

  function handleSuspendConfirm() {
    if (!suspendTarget || !suspendReason.trim()) {
      toast.error('Mandatory reason is required to suspend/deactivate a PM schedule.')
      return
    }
    const reason = suspendReason.trim()
    const audit = makePmAuditEntry(actor, 'Schedule Suspended', suspendTarget.status, 'suspended', reason)
    const next = schedules.map((s) =>
      s.id === suspendTarget.id
        ? { ...s, status: 'suspended' as const, suspendReason: reason, auditTrail: [...s.auditTrail, audit] }
        : s,
    )
    setSchedules(next)
    savePmSchedules(next)
    if (selected?.id === suspendTarget.id) {
      setSelected(next.find((s) => s.id === suspendTarget.id) ?? null)
    }
    toast.success(`${suspendTarget.scheduleCode} suspended.`)
    setSuspendTarget(null)
    setSuspendReason('')
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div>
          <h1 className="text-[17px] font-bold tracking-[-0.02em] text-ink">PM Schedule</h1>
          <p className="text-[12px] text-muted">Manage active, draft, and suspended preventive maintenance schedules.</p>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="btn btn-primary h-9">
          <Plus className="size-3.5" /> New PM Schedule
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search PM code, title, location, or asset…"
            className="input h-9 pl-9"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input h-9 w-40">
          <option value="ALL">All Statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="suspended">Suspended</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-[12px] border border-line bg-surface">
        <table className="w-full min-w-[860px] border-collapse text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-line bg-surface-2 text-[11px] font-semibold uppercase text-muted">
              <th className="px-3.5 py-2.5">Code</th>
              <th className="px-3.5 py-2.5">Title</th>
              <th className="px-3.5 py-2.5">Location / Asset</th>
              <th className="px-3.5 py-2.5">Frequency</th>
              <th className="px-3.5 py-2.5">Next Due</th>
              <th className="px-3.5 py-2.5">Assigned To</th>
              <th className="px-3.5 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted">
                  No PM Schedules found. Click &quot;New PM Schedule&quot; to create one.
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr
                  key={s.id}
                  onClick={() => {
                    setSelected(s)
                    setEditingSchedule(false)
                    setEditDraft(null)
                    setTab('details')
                  }}
                  className="cursor-pointer hover:bg-surface-2/70"
                >
                  <td className="px-3.5 py-3 font-mono font-semibold text-ink">{s.scheduleCode}</td>
                  <td className="px-3.5 py-3 font-medium text-ink">{s.title}</td>
                  <td className="max-w-[240px] px-3.5 py-3">
                    <div className="truncate text-ink" title={s.locationPath}>{s.locationPath}</div>
                    {s.assetLabel ? <div className="truncate text-[11px] text-muted">{s.assetLabel}</div> : null}
                  </td>
                  <td className="px-3.5 py-3">{s.frequency}</td>
                  <td className="px-3.5 py-3 font-mono text-[12px]">{s.nextDueDate}</td>
                  <td className="px-3.5 py-3 text-muted">{s.assignedTo.join(', ') || 'Unassigned'}</td>
                  <td className="px-3.5 py-3">
                    <Pill tone={STATUS_TONE[s.status]}>{s.status}</Pill>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selected ? (
        <Drawer
          side="right"
          title={`${selected.scheduleCode} · ${selected.title}`}
          sub={`${selected.frequency} (${selected.schedulingMode}) · Next Due: ${selected.nextDueDate}`}
          onClose={() => setSelected(null)}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab('details')}
                  className={cn(
                    'rounded-[8px] px-3 py-1.5 text-[12px] font-semibold',
                    tab === 'details' ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink',
                  )}
                >
                  Schedule Details
                </button>
                <button
                  type="button"
                  onClick={() => setTab('audit')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[12px] font-semibold',
                    tab === 'audit' ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink',
                  )}
                >
                  <History className="size-3.5" />
                  Audit Trail ({selected.auditTrail.length})
                </button>
              </div>
              {selected.status === 'active' && canEditPm ? (
                <button
                  type="button"
                  onClick={() => {
                    setSuspendTarget(selected)
                    setSuspendReason('')
                  }}
                  className="btn h-8 text-[11.5px] text-amber-700"
                >
                  Suspend
                </button>
              ) : null}
            </div>

            {tab === 'details' ? (
              <div className="space-y-3 text-[12.5px]">
                {canEditPm && !editingSchedule ? (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setEditDraft({ ...selected })
                        setEditingSchedule(true)
                      }}
                      className="btn btn-primary h-8 text-[11.5px]"
                    >
                      Edit
                    </button>
                  </div>
                ) : null}

                {editingSchedule && editDraft ? (
                  <div className="space-y-3 rounded-[10px] border border-line bg-surface p-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">PM Task</label>
                      <select
                        value={editDraft.taskListId}
                        onChange={(e) => setEditDraft({ ...editDraft, taskListId: e.target.value })}
                        className="input h-9"
                      >
                        {taskListsArr.map((t) => (
                          <option key={t.id} value={t.id}>{t.code} · {t.title}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">Frequency</label>
                      <select
                        value={editDraft.frequency}
                        onChange={(e) => setEditDraft({ ...editDraft, frequency: e.target.value as PmFrequency })}
                        className="input h-9"
                      >
                        {masterFrequencies.map((f) => (
                          <option key={f.name} value={f.name}>{f.name} ({f.intervalDays}d)</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">Next PM Start / Planned Date</label>
                      <input
                        type="date"
                        value={editDraft.nextDueDate}
                        onChange={(e) => setEditDraft({ ...editDraft, nextDueDate: e.target.value })}
                        className="input h-9"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">Lead Time (Days)</label>
                      <input
                        type="number"
                        min={0}
                        value={editDraft.leadTimeDays}
                        onChange={(e) => setEditDraft({ ...editDraft, leadTimeDays: Number(e.target.value) || 0 })}
                        className="input h-9"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">Work Group / Department</label>
                      <select
                        value={editDraft.workGroup}
                        onChange={(e) => setEditDraft({ ...editDraft, workGroup: e.target.value })}
                        className="input h-9"
                      >
                        {departmentOptions.map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">Assigned To</label>
                      <SearchableSelect
                        value=""
                        onChange={(val) => {
                          if (val && !editDraft.assignedTo.includes(val)) {
                            setEditDraft({ ...editDraft, assignedTo: [...editDraft.assignedTo, val] })
                          }
                        }}
                        options={staffOptions}
                        placeholder="Add team or individual…"
                      />
                      {editDraft.assignedTo.length > 0 ? (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {editDraft.assignedTo.map((a) => (
                            <span key={a} className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-2 px-2 py-0.5 text-[11px]">
                              {a}
                              <button
                                type="button"
                                onClick={() => setEditDraft({ ...editDraft, assignedTo: editDraft.assignedTo.filter((x) => x !== a) })}
                                className="text-red-600"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">Consumable</label>
                      <input
                        value={editDraft.consumable ?? ''}
                        onChange={(e) => setEditDraft({ ...editDraft, consumable: e.target.value })}
                        placeholder="e.g. Grease, Cleaning Solvent"
                        className="input h-9"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">Vendor</label>
                      <select
                        value={editDraft.vendorId ?? ''}
                        onChange={(e) => setEditDraft({ ...editDraft, vendorId: e.target.value })}
                        className="input h-9"
                      >
                        <option value="">Internal / No Vendor</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">Status</label>
                      <select
                        value={editDraft.status}
                        onChange={(e) => setEditDraft({ ...editDraft, status: e.target.value as PmScheduleStatus })}
                        className="input h-9"
                      >
                        <option value="active">Active</option>
                        <option value="draft">Draft</option>
                        <option value="suspended">Suspended</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSchedule(false)
                          setEditDraft(null)
                        }}
                        className="btn h-8 text-[11.5px]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const audit = makePmAuditEntry(
                            actor,
                            'Schedule Updated',
                            `${selected.frequency} / ${selected.status}`,
                            `${editDraft.frequency} / ${editDraft.status} (Future PMs only)`,
                          )
                          const updated = { ...editDraft, auditTrail: [...selected.auditTrail, audit] }
                          const next = schedules.map((s) => (s.id === selected.id ? updated : s))
                          setSchedules(next)
                          savePmSchedules(next)
                          setSelected(updated)
                          setEditingSchedule(false)
                          setEditDraft(null)
                          toast.success(`${selected.scheduleCode} updated. Previous PM WOs remain unchanged.`)
                        }}
                        className="btn btn-primary h-8 text-[11.5px]"
                      >
                        <Save className="size-3.5" /> Save Changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-[10px] border border-line bg-surface-2 p-3 space-y-1.5">
                    <div><span className="text-muted">Location:</span> <b className="text-ink">{selected.locationPath}</b></div>
                    {selected.assetLabel ? <div><span className="text-muted">Asset:</span> <b className="text-ink">{selected.assetLabel}</b></div> : null}
                    <div><span className="text-muted">Task List:</span> <b className="text-ink">{taskLists.get(selected.taskListId)?.title ?? '—'}</b></div>
                    <div><span className="text-muted">Assigned To:</span> <b className="text-ink">{selected.assignedTo.join(', ') || 'Unassigned'}</b></div>
                    <div><span className="text-muted">Lead Time:</span> <b className="text-ink">{selected.leadTimeDays} days</b></div>
                    <div><span className="text-muted">Frequency:</span> <b className="text-ink">{selected.frequency}</b></div>
                    <div><span className="text-muted">Next PM Start / Planned Date:</span> <b className="text-ink">{selected.nextDueDate}</b></div>
                    <div><span className="text-muted">Work Group / Department:</span> <b className="text-ink">{selected.workGroup}</b></div>
                    <div><span className="text-muted">Spare Part:</span> <b className="text-ink">{selected.spareParts && selected.spareParts.length > 0 ? selected.spareParts.map((p) => `${p.code} (×${p.qty})`).join(', ') : 'None'}</b></div>
                    <div><span className="text-muted">Consumable:</span> <b className="text-ink">{selected.consumable || 'None'}</b></div>
                    <div><span className="text-muted">Vendor:</span> <b className="text-ink">{selected.vendorId || 'Internal / No Vendor'}</b></div>
                    <div><span className="text-muted">Status:</span> <Pill tone={STATUS_TONE[selected.status]}>{selected.status}</Pill></div>
                  </div>
                )}
                <div>
                  <div className="mb-1 text-[11px] font-bold uppercase text-muted">Generation History</div>
                  <div className="divide-y divide-line rounded-[10px] border border-line">
                    {genLogs.filter((g) => g.pmScheduleId === selected.id).length === 0 ? (
                      <div className="p-3 text-muted">No Work Orders generated yet.</div>
                    ) : (
                      genLogs
                        .filter((g) => g.pmScheduleId === selected.id)
                        .map((g) => (
                          <div key={g.id} className="flex justify-between p-2.5 text-[12px]">
                            <span className="font-mono font-semibold text-brand">{g.woNumber}</span>
                            <span className="text-muted">Cycle: {g.dueDateCycle}</span>
                          </div>
                        ))
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 rounded-[8px] border border-line bg-surface-2 px-3 py-2 text-[11.5px] text-muted">
                  <ShieldAlert className="size-3.5 text-brand" />
                  21 CFR Part 11 / ALCOA+ — Append-only audit trail.
                </div>
                <div className="divide-y divide-line rounded-[10px] border border-line">
                  {selected.auditTrail.map((a) => (
                    <div key={a.id} className="p-3 text-[12px]">
                      <div className="font-semibold text-ink">{a.action}</div>
                      <div className="text-muted">By {a.by} · {a.previousValue} → {a.newValue}</div>
                      {a.reason ? <div className="text-ink">Reason: {a.reason}</div> : null}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Drawer>
      ) : null}

      {createOpen ? (
        <Drawer
          side="right"
          title="New PM Schedule"
          sub={`Auto-generated Code: ${generateScheduleCode(schedules, siteCode)}`}
          onClose={() => setCreateOpen(false)}
          footer={
            <>
              <button type="button" className="btn h-9" onClick={() => setCreateOpen(false)}>Cancel</button>
              <button type="button" className="btn btn-primary h-9" onClick={handleCreateSchedule}>
                <Save className="size-3.5" /> Save PM Schedule
              </button>
            </>
          }
        >
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Schedule Title *</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Monthly Chiller Pump PM" className="input h-9" />
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Location / Area *</label>
              <div className="flex items-center gap-2">
                <input value={locationPath} readOnly placeholder="Select via Hierarchy Tree…" className="input h-9 flex-1 bg-surface-2" />
                <button type="button" onClick={() => setHierarchyMode('location')} className="btn h-9">
                  <FolderTree className="size-4 text-brand" /> Tree
                </button>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Asset (Optional)</label>
              <div className="flex items-center gap-2">
                <input value={assetLabel} readOnly placeholder="Select asset via Tree…" className="input h-9 flex-1 bg-surface-2" />
                <button type="button" onClick={() => setHierarchyMode('asset')} className="btn h-9">
                  <FolderTree className="size-4 text-emerald-600" /> Tree
                </button>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">PM Task *</label>
              <select value={taskListId} onChange={(e) => setTaskListId(e.target.value)} className="input h-9">
                <option value="">Select PM Task…</option>
                {taskListsArr.map((t) => (
                  <option key={t.id} value={t.id}>{t.code} · {t.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Generate Type</label>
              <select value={generateType} onChange={(e) => setGenerateType(e.target.value as 'generated' | 'one-time')} className="input h-9">
                <option value="generated">Generated (Auto-recurring)</option>
                <option value="one-time">One-time</option>
              </select>
            </div>
            {generateType === 'generated' ? (
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">PM Auto-Generate Day</label>
                <select value={autoGenPreset} onChange={(e) => setAutoGenPreset(e.target.value)} className="input h-9">
                  {masterAutoGenPresets.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            ) : null}
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Frequency</label>
              <select value={frequency} onChange={(e) => setFrequency(e.target.value as PmFrequency)} className="input h-9">
                {masterFrequencies.map((f) => (
                  <option key={f.name} value={f.name}>{f.name} ({f.intervalDays}d)</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Scheduling Mode</label>
              <select value={schedulingMode} onChange={(e) => setSchedulingMode(e.target.value as 'fixed' | 'floating')} className="input h-9">
                <option value="fixed">Fixed (from original schedule date)</option>
                <option value="floating">Floating (from last completion date)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Start / Planned Date</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input h-9" />
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Work Group / Department</label>
              <select value={workGroup} onChange={(e) => setWorkGroup(e.target.value)} className="input h-9">
                {departmentOptions.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="rounded-[10px] border border-line bg-surface p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-bold text-ink">Spare Part</span>
                <button type="button" onClick={() => toast.info('Barcode / QR scanner ready.')} className="text-[11px] font-semibold text-brand hover:underline">
                  Scan Parts
                </button>
              </div>
              <select
                value={selectedPart}
                onChange={(e) => {
                  const val = e.target.value
                  setSelectedPart('')
                  if (!val) return
                  const [code, name, onHandStr] = val.split('|')
                  setSparePartsList((prev) => [...prev, { id: `sp-${Date.now()}`, code, name, onHand: Number(onHandStr) || 10, qty: 1 }])
                }}
                className="input h-9 text-[12px]"
              >
                <option value="">Select to add spare Part</option>
                <option value="SP-BRG-6205|SKF Deep Groove Bearing 6205|18">SP-BRG-6205 · SKF Deep Groove Bearing 6205</option>
                <option value="SP-SEAL-40|Mechanical Seal 40mm|6">SP-SEAL-40 · Mechanical Seal 40mm</option>
                <option value="SP-BELT-B42|V-Belt B42|12">SP-BELT-B42 · V-Belt B42</option>
              </select>
              {sparePartsList.map((sp) => (
                <div key={sp.id} className="flex items-center justify-between gap-2 rounded-[8px] border border-line bg-surface-2 px-3 py-2 text-[12px]">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-ink">{sp.code} · {sp.name}</div>
                    <div className="text-[11px] text-muted">On Hand : {sp.onHand}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-muted">Qty:</span>
                    <input
                      type="number"
                      min={1}
                      value={sp.qty}
                      onChange={(e) =>
                        setSparePartsList((prev) =>
                          prev.map((item) => (item.id === sp.id ? { ...item, qty: Math.max(1, Number(e.target.value) || 1) } : item)),
                        )
                      }
                      className="input h-7 w-16 text-[12px]"
                    />
                    <button
                      type="button"
                      onClick={() => setSparePartsList((prev) => prev.filter((item) => item.id !== sp.id))}
                      className="grid size-6 shrink-0 place-items-center rounded-full bg-red-600 text-[11px] font-bold text-white"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Consumable</label>
              <input value={consumable} onChange={(e) => setConsumable(e.target.value)} placeholder="e.g. Grease, Cleaning Solvent" className="input h-9" />
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Vendor</label>
              <select value={vendorId} onChange={(e) => setVendorId(e.target.value)} className="input h-9">
                <option value="">Internal / No Vendor</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Assigned To</label>
              <SearchableSelect
                value=""
                onChange={(val) => {
                  if (val && !assignedTo.includes(val)) setAssignedTo((prev) => [...prev, val])
                }}
                options={staffOptions}
                placeholder="Add team or individual…"
              />
              {assignedTo.length > 0 ? (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {assignedTo.map((a) => (
                    <span key={a} className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-2 px-2 py-0.5 text-[11px]">
                      {a}
                      <button type="button" onClick={() => setAssignedTo((prev) => prev.filter((x) => x !== a))} className="text-red-600">×</button>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as PmScheduleStatus)} className="input h-9">
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>
        </Drawer>
      ) : null}

      {hierarchyMode ? (
        <HierarchyPickerModal
          mode={hierarchyMode}
          onSelect={(sel) => {
            setSiteCode(sel.siteCode)
            setLocationId(sel.locationId)
            setLocationPath(sel.locationPath)
            setAssetId(sel.assetId ?? '')
            setAssetLabel(sel.assetLabel ?? '')
          }}
          onClose={() => setHierarchyMode(null)}
        />
      ) : null}

      {suspendTarget ? (
        <Modal
          title={`Suspend ${suspendTarget.scheduleCode}`}
          sub="A mandatory reason is required (GxP lifecycle preservation)."
          onClose={() => setSuspendTarget(null)}
          footer={
            <>
              <button type="button" className="btn h-9" onClick={() => setSuspendTarget(null)}>Cancel</button>
              <button type="button" className="btn btn-primary h-9" onClick={handleSuspendConfirm}>Confirm Suspend</button>
            </>
          }
        >
          <textarea
            rows={3}
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
            placeholder="Enter mandatory suspension reason…"
            className="w-full rounded-[9px] border border-line bg-surface p-3 text-[12.5px] text-ink"
          />
        </Modal>
      ) : null}
    </div>
  )
}
