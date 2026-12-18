import { useMemo, useState } from 'react'
import { GripVertical, History, Plus, Save, Search, ShieldAlert, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Pill } from '@/components/ui'
import { useAuth } from '@/features/auth/auth-context'
import { Drawer } from '@/modules/shared/kit'
import { cn } from '@/lib/utils'
import { isSuperuserRole, normalizeRoleKey } from '@/lib/roles'
import { loadPmTaskLists, makePmAuditEntry, savePmTaskLists } from './pmStore'
import type { PmStepActionType, PmStepInputType, PmTaskList, PmTaskStep } from './types'

export function PmTaskListPage() {
  const { profile } = useAuth()
  const roleKey = normalizeRoleKey(profile?.role)
  const canEditPm =
    isSuperuserRole(profile?.role) ||
    ['manager', 'pem_manager', 'engineering_manager', 'engineer', 'pem_engineer', 'maintenance_engineer', 'supervisor', 'planner', 'champion', 'site_champion'].includes(roleKey)
  const [taskLists, setTaskLists] = useState<PmTaskList[]>(() => loadPmTaskLists())
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<PmTaskList | null>(null)
  const [editingTask, setEditingTask] = useState(false)
  const [editTaskDraft, setEditTaskDraft] = useState<PmTaskList | null>(null)
  const [tab, setTab] = useState<'steps' | 'audit'>('steps')

  const [createOpen, setCreateOpen] = useState(false)
  const [taskCode, setTaskCode] = useState('')
  const [title, setTitle] = useState('')
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [workGroup, setWorkGroup] = useState('Mechanical')
  const [category, setCategory] = useState('Rotating Equipment')
  const [estimatedDurationHrs, setEstimatedDurationHrs] = useState(1.5)
  const [safetyLotoNotes, setSafetyLotoNotes] = useState('')
  const [revision, setRevision] = useState('Rev 1.0')
  const [status, setStatus] = useState<'active' | 'draft'>('active')
  const [steps, setSteps] = useState<PmTaskStep[]>([
    { id: `step-${Date.now()}`, stepOrder: 1, stepType: 'Inspection', instruction: '', inputType: 'Pass / Fail', isRequired: true, photoRequired: false },
  ])

  function handleCreateTask() {
    const cleanCode = taskCode.trim()
    if (!cleanCode) {
      toast.error('PM Task ID / Code is required.')
      return
    }
    if (taskLists.some((t) => t.code.toLowerCase() === cleanCode.toLowerCase())) {
      toast.error(`PM Task ID "${cleanCode}" already exists.`)
      return
    }
    if (!title.trim() || steps.some((s) => !s.instruction.trim())) {
      toast.error('Title and all checklist step instructions are required.')
      return
    }
    const actor = profile?.full_name || 'Current User'
    const newTl: PmTaskList = {
      id: `tl-${Date.now()}`,
      code: cleanCode,
      title: title.trim(),
      workGroup,
      category,
      estimatedDurationHrs,
      safetyLotoNotes: safetyLotoNotes.trim(),
      revision,
      status,
      steps: steps.map((s, idx) => ({ ...s, stepOrder: idx + 1 })),
      createdAt: new Date().toISOString(),
      auditTrail: [makePmAuditEntry(actor, 'Task List Created', '—', `${cleanCode} (${status})`)],
    }
    const next = [newTl, ...taskLists]
    setTaskLists(next)
    savePmTaskLists(next)
    setCreateOpen(false)
    setTaskCode('')
    setTitle('')
    toast.success(`PM Task ${cleanCode} created.`)
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return taskLists
    return taskLists.filter(
      (t) =>
        t.code.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.workGroup.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q),
    )
  }, [taskLists, search])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div>
          <h1 className="text-[17px] font-bold tracking-[-0.02em] text-ink">PM Task</h1>
          <p className="text-[12px] text-muted">Reusable standardized maintenance procedures and checklists.</p>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="btn btn-primary h-9">
          <Plus className="size-3.5" /> New PM Task
        </button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search task list code, title, work group, or category…"
          className="input h-9 pl-9"
        />
      </div>

      <div className="overflow-x-auto rounded-[12px] border border-line bg-surface">
        <table className="w-full min-w-[780px] border-collapse text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-line bg-surface-2 text-[11px] font-semibold uppercase text-muted">
              <th className="px-3.5 py-2.5">Code</th>
              <th className="px-3.5 py-2.5">Title</th>
              <th className="px-3.5 py-2.5">Work Group</th>
              <th className="px-3.5 py-2.5">Category</th>
              <th className="px-3.5 py-2.5">Steps</th>
              <th className="px-3.5 py-2.5">Est. Duration</th>
              <th className="px-3.5 py-2.5">Revision</th>
              <th className="px-3.5 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-muted">
                  No PM Task Lists found. Click &quot;New PM Task List&quot; to create one.
                </td>
              </tr>
            ) : (
              filtered.map((tl) => (
                <tr
                  key={tl.id}
                  onClick={() => {
                    setSelected(tl)
                    setEditingTask(false)
                    setEditTaskDraft(null)
                    setTab('steps')
                  }}
                  className="cursor-pointer hover:bg-surface-2/70"
                >
                  <td className="px-3.5 py-3 font-mono font-semibold text-ink">{tl.code}</td>
                  <td className="px-3.5 py-3 font-medium text-ink">{tl.title}</td>
                  <td className="px-3.5 py-3 text-muted">{tl.workGroup}</td>
                  <td className="px-3.5 py-3 text-muted">{tl.category}</td>
                  <td className="px-3.5 py-3">{tl.steps.length}</td>
                  <td className="px-3.5 py-3">{tl.estimatedDurationHrs} hrs</td>
                  <td className="px-3.5 py-3">{tl.revision}</td>
                  <td className="px-3.5 py-3">
                    <Pill tone={tl.status === 'active' ? 'success' : 'neutral'}>{tl.status}</Pill>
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
          title={`${selected.code} · ${selected.title}`}
          sub={`${selected.workGroup} · ${selected.category} · ${selected.revision}`}
          onClose={() => setSelected(null)}
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-line pb-2">
              <button
                type="button"
                onClick={() => setTab('steps')}
                className={cn(
                  'rounded-[8px] px-3 py-1.5 text-[12px] font-semibold',
                  tab === 'steps' ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink',
                )}
              >
                Checklist Steps ({selected.steps.length})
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
                Immutable Audit Trail ({selected.auditTrail.length})
              </button>
            </div>

            {tab === 'steps' ? (
              <div className="space-y-3 text-[12.5px]">
                {canEditPm && !editingTask ? (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setEditTaskDraft({ ...selected, steps: selected.steps.map((s) => ({ ...s })) })
                        setEditingTask(true)
                      }}
                      className="btn btn-primary h-8 text-[11.5px]"
                    >
                      Edit
                    </button>
                  </div>
                ) : null}

                {editingTask && editTaskDraft ? (
                  <div className="space-y-3 rounded-[10px] border border-line bg-surface p-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">Work Group</label>
                      <input
                        value={editTaskDraft.workGroup}
                        onChange={(e) => setEditTaskDraft({ ...editTaskDraft, workGroup: e.target.value })}
                        className="input h-9"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">Category</label>
                      <input
                        value={editTaskDraft.category}
                        onChange={(e) => setEditTaskDraft({ ...editTaskDraft, category: e.target.value })}
                        className="input h-9"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">Estimated Duration (hrs)</label>
                      <input
                        type="number"
                        min={0.25}
                        step={0.25}
                        value={editTaskDraft.estimatedDurationHrs}
                        onChange={(e) => setEditTaskDraft({ ...editTaskDraft, estimatedDurationHrs: Number(e.target.value) || 1 })}
                        className="input h-9"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">Safety / LOTO Notes</label>
                      <textarea
                        rows={2}
                        value={editTaskDraft.safetyLotoNotes}
                        onChange={(e) => setEditTaskDraft({ ...editTaskDraft, safetyLotoNotes: e.target.value })}
                        className="w-full rounded-[9px] border border-line bg-surface p-2.5 text-[12px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">Revision</label>
                      <input
                        value={editTaskDraft.revision}
                        onChange={(e) => setEditTaskDraft({ ...editTaskDraft, revision: e.target.value })}
                        className="input h-9"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">Status</label>
                      <select
                        value={editTaskDraft.status}
                        onChange={(e) => setEditTaskDraft({ ...editTaskDraft, status: e.target.value as 'active' | 'draft' | 'inactive' })}
                        className="input h-9"
                      >
                        <option value="active">Active</option>
                        <option value="draft">Draft</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                    <div className="space-y-2 border-t border-line pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11.5px] font-bold text-ink">Checklist Steps</span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditTaskDraft({
                              ...editTaskDraft,
                              steps: [
                                ...editTaskDraft.steps,
                                {
                                  id: `step-${Date.now()}`,
                                  stepOrder: editTaskDraft.steps.length + 1,
                                  stepType: 'Inspection',
                                  instruction: '',
                                  inputType: 'Pass / Fail',
                                  isRequired: true,
                                  photoRequired: false,
                                },
                              ],
                            })
                          }
                          className="btn h-7 text-[11px]"
                        >
                          <Plus className="size-3" /> Add Step
                        </button>
                      </div>
                      {editTaskDraft.steps.map((s, idx) => (
                        <div key={s.id} className="space-y-1.5 rounded-[8px] border border-line bg-surface-2 p-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-ink">Step {idx + 1}</span>
                            {editTaskDraft.steps.length > 1 ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setEditTaskDraft({
                                    ...editTaskDraft,
                                    steps: editTaskDraft.steps.filter((x) => x.id !== s.id),
                                  })
                                }
                                className="text-red-600"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            ) : null}
                          </div>
                          <input
                            value={s.instruction}
                            onChange={(e) =>
                              setEditTaskDraft({
                                ...editTaskDraft,
                                steps: editTaskDraft.steps.map((x) =>
                                  x.id === s.id ? { ...x, instruction: e.target.value } : x,
                                ),
                              })
                            }
                            className="input h-8 bg-surface text-[12px]"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTask(false)
                          setEditTaskDraft(null)
                        }}
                        className="btn h-8 text-[11.5px]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const actor = profile?.full_name || 'Current User'
                          const audit = makePmAuditEntry(
                            actor,
                            'Task List Updated',
                            `${selected.revision} / ${selected.status}`,
                            `${editTaskDraft.revision} / ${editTaskDraft.status} (Future PMs only)`,
                          )
                          const updated = { ...editTaskDraft, auditTrail: [...selected.auditTrail, audit] }
                          const next = taskLists.map((t) => (t.id === selected.id ? updated : t))
                          setTaskLists(next)
                          savePmTaskLists(next)
                          setSelected(updated)
                          setEditingTask(false)
                          setEditTaskDraft(null)
                          toast.success(`${selected.code} updated. Previous PM WOs remain unchanged.`)
                        }}
                        className="btn btn-primary h-8 text-[11.5px]"
                      >
                        <Save className="size-3.5" /> Save Changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="rounded-[10px] border border-line bg-surface-2 p-3 space-y-1">
                      <div><span className="text-muted">Work Group:</span> <b className="text-ink">{selected.workGroup}</b></div>
                      <div><span className="text-muted">Category:</span> <b className="text-ink">{selected.category}</b></div>
                      <div><span className="text-muted">Estimated Duration:</span> <b className="text-ink">{selected.estimatedDurationHrs} hrs</b></div>
                      <div><span className="text-muted">Revision:</span> <b className="text-ink">{selected.revision}</b></div>
                      <div><span className="text-muted">Status:</span> <Pill tone={selected.status === 'active' ? 'success' : 'neutral'}>{selected.status}</Pill></div>
                    </div>
                    {selected.safetyLotoNotes ? (
                      <div className="rounded-[9px] border border-amber-200 bg-amber-50 p-3 text-amber-900">
                        <div className="text-[11px] font-bold uppercase">Safety / LOTO Notes</div>
                        <div>{selected.safetyLotoNotes}</div>
                      </div>
                    ) : null}
                    <div className="divide-y divide-line rounded-[10px] border border-line">
                      {selected.steps.map((s) => (
                        <div key={s.id} className="p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-ink">
                              Step {s.stepOrder}: {s.instruction}
                            </span>
                            <Pill tone="neutral">{s.inputType}</Pill>
                          </div>
                          <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-muted">
                            {s.isRequired ? <span>Required</span> : <span>Optional</span>}
                            {s.photoRequired ? <span>· Photo Required</span> : null}
                            {s.inputType === 'Numeric Reading' ? (
                              <span>· Limits: {s.minLimit ?? '—'} to {s.maxLimit ?? '—'}</span>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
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
          title="New PM Task"
          sub="Enter a unique PM Task ID and build ordered checklist steps."
          onClose={() => setCreateOpen(false)}
          footer={
            <>
              <button type="button" className="btn h-9" onClick={() => setCreateOpen(false)}>Cancel</button>
              <button type="button" className="btn btn-primary h-9" onClick={handleCreateTask}>
                <Save className="size-3.5" /> Save PM Task
              </button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">PM Task ID / Code *</label>
                <input value={taskCode} onChange={(e) => setTaskCode(e.target.value)} placeholder="e.g. PM-TASK-001" className="input h-9 font-mono" />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Title *</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Monthly Chiller Pump Inspection" className="input h-9" />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Work Group</label>
                <select value={workGroup} onChange={(e) => setWorkGroup(e.target.value)} className="input h-9">
                  <option value="Mechanical">Mechanical</option>
                  <option value="Electrical">Electrical</option>
                  <option value="Instrumentation">Instrumentation</option>
                  <option value="Utilities">Utilities</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Category</label>
                <input value={category} onChange={(e) => setCategory(e.target.value)} className="input h-9" />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Estimated Duration (hrs)</label>
                <input type="number" min={0.25} step={0.25} value={estimatedDurationHrs} onChange={(e) => setEstimatedDurationHrs(Number(e.target.value) || 1)} className="input h-9" />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Safety / LOTO Notes</label>
                <textarea rows={2} value={safetyLotoNotes} onChange={(e) => setSafetyLotoNotes(e.target.value)} placeholder="Lockout/Tagout & PPE requirements…" className="w-full rounded-[9px] border border-line bg-surface p-2.5 text-[12.5px] text-ink" />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Revision</label>
                <input value={revision} onChange={(e) => setRevision(e.target.value)} className="input h-9" />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value as 'active' | 'draft')} className="input h-9">
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-line pt-3">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-bold text-ink">Checklist Steps</span>
                <button
                  type="button"
                  onClick={() =>
                    setSteps((prev) => [
                      ...prev,
                      { id: `step-${Date.now()}-${prev.length}`, stepOrder: prev.length + 1, instruction: '', inputType: 'Pass / Fail', isRequired: true, photoRequired: false },
                    ])
                  }
                  className="btn h-8 text-[11.5px]"
                >
                  <Plus className="size-3.5" /> Add Step
                </button>
              </div>
              {steps.map((step, idx) => (
                <div
                  key={step.id}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx === null || dragIdx === idx) return
                    setSteps((prev) => {
                      const copy = [...prev]
                      const [moved] = copy.splice(dragIdx, 1)
                      copy.splice(idx, 0, moved)
                      return copy
                    })
                    setDragIdx(null)
                  }}
                  className="space-y-2 rounded-[9px] border border-line bg-surface-2 p-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink">
                      <GripVertical className="size-3.5 cursor-grab text-muted" />
                      Step {idx + 1}
                    </span>
                    {steps.length > 1 ? (
                      <button type="button" onClick={() => setSteps((prev) => prev.filter((s) => s.id !== step.id))} className="text-red-600">
                        <Trash2 className="size-3.5" />
                      </button>
                    ) : null}
                  </div>
                  <select
                    value={step.stepType ?? 'Inspection'}
                    onChange={(e) => setSteps((prev) => prev.map((s) => (s.id === step.id ? { ...s, stepType: e.target.value as PmStepActionType } : s)))}
                    className="input h-8 bg-surface text-[12px]"
                  >
                    <option value="Inspection">Inspection</option>
                    <option value="Service">Service</option>
                    <option value="Swap">Swap</option>
                    <option value="Transfer">Transfer</option>
                  </select>
                  <input
                    value={step.instruction}
                    onChange={(e) => setSteps((prev) => prev.map((s) => (s.id === step.id ? { ...s, instruction: e.target.value } : s)))}
                    placeholder="Step instruction…"
                    className="input h-8 bg-surface text-[12px]"
                  />
                  <select
                    value={step.inputType}
                    onChange={(e) => setSteps((prev) => prev.map((s) => (s.id === step.id ? { ...s, inputType: e.target.value as PmStepInputType } : s)))}
                    className="input h-8 bg-surface text-[12px]"
                  >
                    <option value="Pass / Fail">Pass / Fail</option>
                    <option value="Yes / No">Yes / No</option>
                    <option value="Numeric Reading">Numeric Reading</option>
                    <option value="Text / Observation">Text / Observation</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        </Drawer>
      ) : null}
    </div>
  )
}
