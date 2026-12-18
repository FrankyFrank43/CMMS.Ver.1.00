import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/auth-context'
import {
  generateTaskListCode,
  loadPmTaskLists,
  makePmAuditEntry,
  savePmTaskLists,
} from './pmStore'
import type { PmStepInputType, PmTaskList, PmTaskStep } from './types'

export function NewPmTaskListPage() {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const existing = loadPmTaskLists()

  const [code] = useState(() => generateTaskListCode(existing))
  const [title, setTitle] = useState('')
  const [workGroup, setWorkGroup] = useState('Mechanical')
  const [category, setCategory] = useState('Rotating Equipment')
  const [estimatedDurationHrs, setEstimatedDurationHrs] = useState(1.5)
  const [safetyLotoNotes, setSafetyLotoNotes] = useState('')
  const [revision, setRevision] = useState('Rev 1.0')
  const [status, setStatus] = useState<'active' | 'draft'>('active')
  const [steps, setSteps] = useState<PmTaskStep[]>([
    {
      id: `step-${Date.now()}`,
      stepOrder: 1,
      instruction: '',
      inputType: 'Pass / Fail',
      isRequired: true,
      photoRequired: false,
    },
  ])

  function addStep() {
    setSteps((prev) => [
      ...prev,
      {
        id: `step-${Date.now()}-${prev.length}`,
        stepOrder: prev.length + 1,
        instruction: '',
        inputType: 'Pass / Fail',
        isRequired: true,
        photoRequired: false,
      },
    ])
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || steps.some((s) => !s.instruction.trim())) {
      toast.error('Title and all checklist step instructions are required.')
      return
    }
    const actor = profile?.full_name || 'Current User'
    const newTl: PmTaskList = {
      id: `tl-${Date.now()}`,
      code,
      title: title.trim(),
      workGroup,
      category,
      estimatedDurationHrs,
      safetyLotoNotes: safetyLotoNotes.trim(),
      revision,
      status,
      steps: steps.map((s, idx) => ({ ...s, stepOrder: idx + 1 })),
      createdAt: new Date().toISOString(),
      auditTrail: [makePmAuditEntry(actor, 'Task List Created', '—', `${code} (${status})`)],
    }
    savePmTaskLists([newTl, ...existing])
    toast.success(`PM Task List ${code} created.`)
    navigate('/pm/tasks')
  }

  return (
    <form onSubmit={handleSave} className="max-w-2xl space-y-4">
      <div className="border-b border-line pb-3">
        <h1 className="text-[17px] font-bold tracking-[-0.02em] text-ink">New PM Task List</h1>
        <p className="text-[12px] text-muted">Create a reusable maintenance procedure and ordered checklist.</p>
      </div>

      <div className="space-y-3 rounded-[12px] border border-line bg-surface p-4">
        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Task List Code</label>
          <input value={code} disabled className="input h-9 bg-surface-2 font-mono text-muted" />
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
          <input
            type="number"
            min={0.25}
            step={0.25}
            value={estimatedDurationHrs}
            onChange={(e) => setEstimatedDurationHrs(Number(e.target.value) || 1)}
            className="input h-9"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Safety / LOTO Notes</label>
          <textarea
            rows={2}
            value={safetyLotoNotes}
            onChange={(e) => setSafetyLotoNotes(e.target.value)}
            placeholder="Lockout/Tagout & PPE requirements…"
            className="w-full rounded-[9px] border border-line bg-surface p-2.5 text-[12.5px] text-ink"
          />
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

      <div className="space-y-3 rounded-[12px] border border-line bg-surface p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[13.5px] font-bold text-ink">Checklist Steps</h2>
          <button type="button" onClick={addStep} className="btn h-8 text-[11.5px]">
            <Plus className="size-3.5" /> Add Step
          </button>
        </div>

        {steps.map((step, idx) => (
          <div key={step.id} className="space-y-2 rounded-[9px] border border-line bg-surface-2 p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-bold text-ink">Step {idx + 1}</span>
              {steps.length > 1 ? (
                <button
                  type="button"
                  onClick={() => setSteps((prev) => prev.filter((s) => s.id !== step.id))}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="size-3.5" />
                </button>
              ) : null}
            </div>
            <input
              value={step.instruction}
              onChange={(e) =>
                setSteps((prev) => prev.map((s) => (s.id === step.id ? { ...s, instruction: e.target.value } : s)))
              }
              placeholder="Step instruction…"
              className="input h-9 bg-surface"
            />
            <select
              value={step.inputType}
              onChange={(e) =>
                setSteps((prev) =>
                  prev.map((s) => (s.id === step.id ? { ...s, inputType: e.target.value as PmStepInputType } : s)),
                )
              }
              className="input h-9 bg-surface"
            >
              <option value="Pass / Fail">Pass / Fail</option>
              <option value="Yes / No">Yes / No</option>
              <option value="Numeric Reading">Numeric Reading</option>
              <option value="Text / Observation">Text / Observation</option>
            </select>
            <div className="flex flex-wrap gap-4 text-[11.5px] text-ink">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={step.isRequired}
                  onChange={(e) =>
                    setSteps((prev) => prev.map((s) => (s.id === step.id ? { ...s, isRequired: e.target.checked } : s)))
                  }
                />
                Required
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={step.photoRequired}
                  onChange={(e) =>
                    setSteps((prev) =>
                      prev.map((s) => (s.id === step.id ? { ...s, photoRequired: e.target.checked } : s)),
                    )
                  }
                />
                Photo Evidence Required
              </label>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => navigate('/pm/tasks')} className="btn h-9">
          Cancel
        </button>
        <button type="submit" className="btn btn-primary h-9">
          <Save className="size-3.5" /> Save Task List
        </button>
      </div>
    </form>
  )
}
