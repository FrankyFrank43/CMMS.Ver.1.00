import { Link } from 'react-router-dom'
import { AlertTriangle, CalendarCheck2, CalendarClock, CheckCircle2, Play, Plus } from 'lucide-react'
import { Card, CardBody, CardHeader, Pill } from '@/components/ui'
import { loadPmGenLogs, loadPmSchedules } from './pmStore'

export function PmOverviewPage() {
  const schedules = loadPmSchedules()
  const genLogs = loadPmGenLogs()
  const today = new Date().toISOString().slice(0, 10)
  const in7Days = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  const in30Days = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)

  const active = schedules.filter((s) => s.status === 'active')
  const dueThisWeek = active.filter((s) => s.nextDueDate >= today && s.nextDueDate <= in7Days)
  const overdue = active.filter((s) => s.nextDueDate < today)
  const upcoming30 = active.filter((s) => s.nextDueDate >= today && s.nextDueDate <= in30Days)
  const complianceRate = active.length > 0 ? Math.round(((active.length - overdue.length) / active.length) * 100) : 100

  const kpis = [
    { label: 'Active PM Schedules', value: active.length, icon: CalendarCheck2, tone: 'text-brand' },
    { label: 'Due This Week', value: dueThisWeek.length, icon: CalendarClock, tone: 'text-amber-600' },
    { label: 'Overdue PMs', value: overdue.length, icon: AlertTriangle, tone: 'text-red-600' },
    { label: 'Upcoming (30 Days)', value: upcoming30.length, icon: CalendarClock, tone: 'text-ink' },
    { label: 'PM Compliance Rate', value: `${complianceRate}%`, icon: CheckCircle2, tone: 'text-emerald-600' },
    { label: 'Generated WOs (Month)', value: genLogs.length, icon: Play, tone: 'text-brand' },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div>
          <h1 className="text-[17px] font-bold tracking-[-0.02em] text-ink">PM Overview</h1>
          <p className="text-[12px] text-muted">Preventive Maintenance compliance, upcoming workload, and generation summary.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/pm/schedules" className="btn btn-primary h-9">
            <Plus className="size-3.5" /> PM Schedule
          </Link>
          <Link to="/pm/generate" className="btn h-9">
            <Play className="size-3.5" /> PM Generation
          </Link>
          <Link to="/pm/forecast" className="btn h-9">
            PM Forecast
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {kpis.map((k) => {
          const Icon = k.icon
          return (
            <Card key={k.label}>
              <CardBody className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-muted">{k.label}</p>
                  <p className="mt-1 text-[22px] font-bold text-ink">{k.value}</p>
                </div>
                <Icon className={`size-6 ${k.tone}`} />
              </CardBody>
            </Card>
          )
        })}
      </div>

      <Card>
        <CardHeader title="Recent PM Activity & Exceptions" sub="Overdue schedules and recently generated PM Work Orders." />
        <CardBody className="divide-y divide-line p-0">
          {overdue.length === 0 && genLogs.length === 0 ? (
            <div className="p-6 text-center text-[12.5px] text-muted">
              No overdue schedules or recent generation events yet.
            </div>
          ) : (
            <>
              {overdue.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 px-4 py-3 text-[12.5px]">
                  <div>
                    <span className="font-mono font-semibold text-ink">{s.scheduleCode}</span> · {s.title}
                  </div>
                  <Pill tone="danger">Overdue ({s.nextDueDate})</Pill>
                </div>
              ))}
              {genLogs.slice(0, 5).map((g) => (
                <div key={g.id} className="flex items-center justify-between gap-3 px-4 py-3 text-[12.5px]">
                  <div>
                    Generated <span className="font-mono font-semibold text-brand">{g.woNumber}</span> for cycle {g.dueDateCycle}
                  </div>
                  <Pill tone="success">Generated</Pill>
                </div>
              ))}
            </>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
