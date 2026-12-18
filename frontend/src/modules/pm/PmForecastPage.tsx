import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { Pill } from '@/components/ui'
import { loadPmSchedules, loadPmTaskLists } from './pmStore'

export function PmForecastPage() {
  const [horizonDays, setHorizonDays] = useState(90)
  const schedules = useMemo(() => loadPmSchedules().filter((s) => s.status === 'active'), [])
  const taskLists = useMemo(() => new Map(loadPmTaskLists().map((t) => [t.id, t])), [])
  const today = new Date().toISOString().slice(0, 10)
  const cutoff = useMemo(
    () => new Date(Date.now() + horizonDays * 86400000).toISOString().slice(0, 10),
    [horizonDays],
  )

  const projected = useMemo(
    () => schedules.filter((s) => s.nextDueDate <= cutoff).sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate)),
    [schedules, cutoff],
  )

  const totalEstHours = useMemo(
    () => projected.reduce((sum, s) => sum + (taskLists.get(s.taskListId)?.estimatedDurationHrs ?? 1), 0),
    [projected, taskLists],
  )

  function handleExportCsv() {
    const rows = [['Schedule Code', 'Title', 'Location', 'Asset', 'Frequency', 'Next Due', 'Est. Hours', 'Status']]
    for (const s of projected) {
      rows.push([
        s.scheduleCode,
        s.title,
        s.locationPath,
        s.assetLabel ?? '',
        s.frequency,
        s.nextDueDate,
        String(taskLists.get(s.taskListId)?.estimatedDurationHrs ?? 1),
        s.nextDueDate < today ? 'Overdue' : 'Upcoming',
      ])
    }
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `pm-forecast-${horizonDays}d.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div>
          <h1 className="text-[17px] font-bold tracking-[-0.02em] text-ink">PM Forecast</h1>
          <p className="text-[12px] text-muted">
            {projected.length} projected PMs · {totalEstHours.toFixed(1)} est. labor hours over next {horizonDays} days.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select value={horizonDays} onChange={(e) => setHorizonDays(Number(e.target.value))} className="input h-9 w-36">
            <option value={30}>Next 30 Days</option>
            <option value={60}>Next 60 Days</option>
            <option value={90}>Next 90 Days</option>
            <option value={365}>Next 365 Days</option>
          </select>
          <button type="button" onClick={handleExportCsv} className="btn h-9">
            <Download className="size-3.5" /> Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-[12px] border border-line bg-surface">
        <table className="w-full min-w-[780px] border-collapse text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-line bg-surface-2 text-[11px] font-semibold uppercase text-muted">
              <th className="px-3.5 py-2.5">Due Date</th>
              <th className="px-3.5 py-2.5">Schedule</th>
              <th className="px-3.5 py-2.5">Location / Asset</th>
              <th className="px-3.5 py-2.5">Frequency</th>
              <th className="px-3.5 py-2.5">Est. Hours</th>
              <th className="px-3.5 py-2.5">Forecast Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {projected.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted">
                  No PMs projected within the next {horizonDays} days.
                </td>
              </tr>
            ) : (
              projected.map((s) => (
                <tr key={s.id} className="hover:bg-surface-2/70">
                  <td className="px-3.5 py-3 font-mono font-semibold text-ink">{s.nextDueDate}</td>
                  <td className="px-3.5 py-3">
                    <div className="font-mono font-semibold text-ink">{s.scheduleCode}</div>
                    <div className="text-[11.5px] text-muted">{s.title}</div>
                  </td>
                  <td className="px-3.5 py-3 text-muted">{s.locationPath}</td>
                  <td className="px-3.5 py-3">{s.frequency}</td>
                  <td className="px-3.5 py-3">{taskLists.get(s.taskListId)?.estimatedDurationHrs ?? 1} hrs</td>
                  <td className="px-3.5 py-3">
                    {s.nextDueDate < today ? <Pill tone="danger">Overdue</Pill> : <Pill tone="info">Upcoming</Pill>}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
