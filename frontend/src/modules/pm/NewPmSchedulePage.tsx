import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FolderTree, Save } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/auth-context'
import { useWorkspace } from '@/modules/shared/workspace-context'
import { HierarchyPickerModal } from '@/modules/work-request/HierarchyPickerModal'
import { SearchableSelect, type SelectOption } from '@/modules/work-request/SearchableSelect'
import {
  generateScheduleCode,
  loadPmSchedules,
  loadPmTaskLists,
  makePmAuditEntry,
  savePmSchedules,
} from './pmStore'
import type { PmFrequency, PmSchedule, PmScheduleStatus } from './types'

export function NewPmSchedulePage() {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const { state: workspace } = useWorkspace()
  const existing = loadPmSchedules()
  const taskLists = loadPmTaskLists()

  const [siteCode, setSiteCode] = useState('SITE1')
  const [title, setTitle] = useState('')
  const [locationId, setLocationId] = useState('')
  const [locationPath, setLocationPath] = useState('')
  const [assetId, setAssetId] = useState('')
  const [assetLabel, setAssetLabel] = useState('')
  const [taskListId, setTaskListId] = useState('')
  const [frequency, setFrequency] = useState<PmFrequency>('Monthly')
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [nextDueDate, setNextDueDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [leadTimeDays, setLeadTimeDays] = useState(7)
  const [priority, setPriority] = useState('P3 — Normal')
  const [workGroup, setWorkGroup] = useState('Mechanical')
  const [assignedTo, setAssignedTo] = useState<string[]>([])
  const [schedulingMode, setSchedulingMode] = useState<'fixed' | 'floating'>('fixed')
  const [status, setStatus] = useState<PmScheduleStatus>('active')
  const [hierarchyMode, setHierarchyMode] = useState<'location' | 'asset' | null>(null)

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

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !locationId || !taskListId) {
      toast.error('Schedule Title, Location, and PM Task List are required.')
      return
    }
    const actor = profile?.full_name || 'Current User'
    const code = generateScheduleCode(existing, siteCode)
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
      nextDueDate,
      leadTimeDays,
      priority,
      workGroup,
      assignedTo,
      schedulingMode,
      status,
      createdAt: new Date().toISOString(),
      auditTrail: [makePmAuditEntry(actor, 'Schedule Created', '—', `${code} (${status})`)],
    }
    savePmSchedules([newSched, ...existing])
    toast.success(`PM Schedule ${code} created.`)
    navigate('/pm/schedules')
  }

  return (
    <form onSubmit={handleSave} className="max-w-2xl space-y-4">
      <div className="border-b border-line pb-3">
        <h1 className="text-[17px] font-bold tracking-[-0.02em] text-ink">New PM Schedule</h1>
        <p className="text-[12px] text-muted">Configure preventive maintenance frequency, task list, and assignment.</p>
      </div>

      <div className="space-y-3 rounded-[12px] border border-line bg-surface p-4">
        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Schedule Code</label>
          <input value={generateScheduleCode(existing, siteCode)} disabled className="input h-9 bg-surface-2 font-mono text-muted" />
        </div>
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
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">PM Task List *</label>
          <select value={taskListId} onChange={(e) => setTaskListId(e.target.value)} className="input h-9">
            <option value="">Select PM Task List…</option>
            {taskLists.map((t) => (
              <option key={t.id} value={t.id}>
                {t.code} · {t.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Frequency</label>
          <select value={frequency} onChange={(e) => setFrequency(e.target.value as PmFrequency)} className="input h-9">
            <option value="Daily">Daily</option>
            <option value="Weekly">Weekly</option>
            <option value="Monthly">Monthly</option>
            <option value="Quarterly">Quarterly</option>
            <option value="Semi-Annual">Semi-Annual</option>
            <option value="Annual">Annual</option>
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
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Start Date</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input h-9" />
        </div>
        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Next Due Date</label>
          <input type="date" value={nextDueDate} onChange={(e) => setNextDueDate(e.target.value)} className="input h-9" />
        </div>
        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Lead Time (Days)</label>
          <input type="number" min={0} value={leadTimeDays} onChange={(e) => setLeadTimeDays(Number(e.target.value) || 0)} className="input h-9" />
        </div>
        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Priority (Sets SLA)</label>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className="input h-9">
            <option value="P1 — Emergency">P1 — Emergency</option>
            <option value="P2 — Urgent">P2 — Urgent</option>
            <option value="P3 — Normal">P3 — Normal</option>
            <option value="P4 — Planned">P4 — Planned</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Work Group / Department</label>
          <input value={workGroup} onChange={(e) => setWorkGroup(e.target.value)} className="input h-9" />
        </div>
        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Assigned To (Teams &amp; Individuals)</label>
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

      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => navigate('/pm/schedules')} className="btn h-9">Cancel</button>
        <button type="submit" className="btn btn-primary h-9">
          <Save className="size-3.5" /> Save PM Schedule
        </button>
      </div>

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
    </form>
  )
}
