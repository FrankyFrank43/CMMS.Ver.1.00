import { useMemo, useState } from 'react'
import { Play } from 'lucide-react'
import { toast } from 'sonner'
import { Pill } from '@/components/ui'
import { useAuth } from '@/features/auth/auth-context'
import {
  calculateSlaDueAt,
  createWorkOrderInSupabase,
  generateWoNumber,
  loadWorkOrdersLocal,
  makeWoAuditEntry,
  saveWorkOrdersLocal,
} from '@/modules/work-order/workOrderStore'
import type { WorkOrder } from '@/modules/work-order/types'
import {
  advanceDueDate,
  loadPmGenLogs,
  loadPmSchedules,
  makePmAuditEntry,
  savePmGenLogs,
  savePmSchedules,
} from './pmStore'

export function PmGeneratePage() {
  const { profile, demo } = useAuth()
  const actor = profile?.full_name || 'Current User'

  const [lookaheadDays, setLookaheadDays] = useState(30)
  const [schedules, setSchedules] = useState(() => loadPmSchedules())
  const [genLogs, setGenLogs] = useState(() => loadPmGenLogs())
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const cutoffDate = useMemo(
    () => new Date(Date.now() + lookaheadDays * 86400000).toISOString().slice(0, 10),
    [lookaheadDays],
  )

  const eligible = useMemo(
    () => schedules.filter((s) => s.status === 'active' && s.nextDueDate <= cutoffDate),
    [schedules, cutoffDate],
  )

  function isAlreadyGenerated(scheduleId: string, cycleDate: string) {
    return genLogs.some((g) => g.pmScheduleId === scheduleId && g.dueDateCycle === cycleDate)
  }

  function handleGenerate() {
    const targets = eligible.filter(
      (s) => selectedIds.includes(s.id) && !isAlreadyGenerated(s.id, s.nextDueDate),
    )
    if (targets.length === 0) {
      toast.error('Select at least one eligible schedule that has not already been generated for its due cycle.')
      return
    }

    const existingWos = loadWorkOrdersLocal()
    const newWos: WorkOrder[] = []
    const newLogs = [...genLogs]
    const updatedSchedules = [...schedules]

    for (const sched of targets) {
      const woNumber = generateWoNumber([...existingWos, ...newWos], sched.siteCode)
      const nowIso = new Date().toISOString()
      const newWo: WorkOrder = {
        id: `wo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        woNumber,
        workRequestId: null,
        originType: 'Preventive Maintenance',
        siteCode: sched.siteCode,
        locationId: sched.locationId,
        locationPath: sched.locationPath,
        assetId: sched.assetId,
        assetLabel: sched.assetLabel,
        priority: sched.priority,
        dueAt: calculateSlaDueAt(sched.priority, nowIso),
        assignedTo: sched.assignedTo.join(', ') || null,
        assignedTeam: null,
        status: sched.assignedTo.length > 0 ? 'Assigned' : 'Open',
        findings: `Preventive Maintenance: ${sched.title} (${sched.scheduleCode})`,
        correctiveAction: '',
        faultCode: '',
        causeCode: '',
        actionCode: '',
        delayCode: '',
        eventStartAt: null,
        eventEndAt: null,
        laborHours: 0,
        downtimeHours: 0,
        partsConsumed: [],
        attachments: [],
        completedBy: null,
        completedSignature: null,
        verifiedBy: null,
        closedSignature: null,
        closedAt: null,
        reopenReason: null,
        cancellationReason: null,
        acknowledgedBy: null,
        acknowledgedAt: null,
        createdAt: nowIso,
        auditTrail: [
          makeWoAuditEntry(actor, 'WO Generated from PM', '—', `${sched.scheduleCode} (${woNumber})`),
        ],
      }
      newWos.push(newWo)
      if (!demo) {
        void createWorkOrderInSupabase(newWo, profile?.id ?? null).then(({ error }) => {
          if (error) toast.error(`Supabase WO insert failed: ${error}`)
        })
      }

      newLogs.unshift({
        id: `pmg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pmScheduleId: sched.id,
        woNumber,
        dueDateCycle: sched.nextDueDate,
        generatedBy: actor,
        generatedAt: nowIso,
      })

      const idx = updatedSchedules.findIndex((s) => s.id === sched.id)
      if (idx >= 0) {
        const nextDue = advanceDueDate(
          sched.nextDueDate,
          sched.frequency,
          sched.customInterval,
          sched.customUnit,
        )
        updatedSchedules[idx] = {
          ...sched,
          nextDueDate: nextDue,
          auditTrail: [
            ...sched.auditTrail,
            makePmAuditEntry(actor, 'WO Generated', sched.nextDueDate, `${woNumber} (Next Due: ${nextDue})`),
          ],
        }
      }
    }

    saveWorkOrdersLocal([...newWos, ...existingWos])
    savePmGenLogs(newLogs)
    savePmSchedules(updatedSchedules)
    setGenLogs(newLogs)
    setSchedules(updatedSchedules)
    setSelectedIds([])
    toast.success(`Generated ${newWos.length} Work Order(s).`)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div>
          <h1 className="text-[17px] font-bold tracking-[-0.02em] text-ink">PM Generation (Manual)</h1>
          <p className="text-[12px] text-muted">Preview eligible PM schedules and generate Work Orders without duplicates.</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={lookaheadDays} onChange={(e) => setLookaheadDays(Number(e.target.value))} className="input h-9 w-36">
            <option value={7}>Next 7 Days</option>
            <option value={14}>Next 14 Days</option>
            <option value={30}>Next 30 Days</option>
            <option value={60}>Next 60 Days</option>
          </select>
          <button type="button" onClick={handleGenerate} className="btn btn-primary h-9">
            <Play className="size-3.5" /> Generate Work Orders
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-[12px] border border-line bg-surface">
        <table className="w-full min-w-[780px] border-collapse text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-line bg-surface-2 text-[11px] font-semibold uppercase text-muted">
              <th className="w-8 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={eligible.length > 0 && selectedIds.length === eligible.length}
                  onChange={(e) => setSelectedIds(e.target.checked ? eligible.map((s) => s.id) : [])}
                />
              </th>
              <th className="px-3.5 py-2.5">Schedule</th>
              <th className="px-3.5 py-2.5">Location / Asset</th>
              <th className="px-3.5 py-2.5">Frequency</th>
              <th className="px-3.5 py-2.5">Due Cycle</th>
              <th className="px-3.5 py-2.5">Cycle Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {eligible.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted">
                  No active PM schedules due within the next {lookaheadDays} days.
                </td>
              </tr>
            ) : (
              eligible.map((s) => {
                const dup = isAlreadyGenerated(s.id, s.nextDueDate)
                return (
                  <tr key={s.id} className="hover:bg-surface-2/70">
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        disabled={dup}
                        checked={selectedIds.includes(s.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id),
                          )
                        }
                      />
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="font-mono font-semibold text-ink">{s.scheduleCode}</div>
                      <div className="text-[11.5px] text-muted">{s.title}</div>
                    </td>
                    <td className="px-3.5 py-3 text-muted">{s.locationPath}</td>
                    <td className="px-3.5 py-3">{s.frequency}</td>
                    <td className="px-3.5 py-3 font-mono">{s.nextDueDate}</td>
                    <td className="px-3.5 py-3">
                      {dup ? <Pill tone="warning">Already Generated</Pill> : <Pill tone="success">Eligible</Pill>}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
