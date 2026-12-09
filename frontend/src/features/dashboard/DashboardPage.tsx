import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ClipboardList,
  Gauge,
  Package,
  Plus,
  Repeat,
  ShieldAlert,
  Target,
  Timer,
  TriangleAlert,
  Wrench,
} from 'lucide-react'
import { Avatar, Card, CardBody, CardHeader, Pill, type PillTone } from '@/components/ui'
import { useAuth } from '@/features/auth/auth-context'
import { greeting } from '@/lib/utils'
import {
  ALERTS,
  ASSET_HEALTH,
  AVATARS,
  COMPLIANCE,
  CREW_LOAD,
  HERO_IMAGE,
  RANGES,
  TREND,
  UPCOMING_PM,
  WO_STATUS,
  WORK_ORDERS,
  type RangeKey,
  type WorkOrderRow,
} from './data'

const PRIORITY_TONE: Record<WorkOrderRow['priority'], PillTone> = {
  Critical: 'danger',
  High: 'warning',
  Medium: 'info',
  Low: 'neutral',
}

const STATUS_TONE: Record<WorkOrderRow['status'], PillTone> = {
  Open: 'brand',
  'In progress': 'info',
  'Awaiting parts': 'warning',
  'On hold': 'danger',
  Completed: 'success',
}

const HEALTH_TONE = {
  Healthy: 'text-success bg-success-soft',
  Watch: 'text-warning bg-warning-soft',
  'At risk': 'text-danger bg-danger-soft',
} as const

const ALERT_ICON = {
  parts: Package,
  permit: ShieldAlert,
  pm: Repeat,
  meter: Gauge,
} as const

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-[10px] border border-line bg-surface px-3 py-2 shadow-[var(--shadow-md)]">
      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-faint">{label}</p>
      {payload.map((entry: any) => (
        <p key={entry.dataKey ?? entry.name} className="flex items-center gap-2 text-[11px] text-ink-2">
          <span className="size-2 rounded-sm" style={{ background: entry.color ?? entry.payload?.fill }} />
          <span className="capitalize">{entry.name}</span>
          <b className="ml-auto text-ink">{entry.value}</b>
        </p>
      ))}
    </div>
  )
}

function KpiCard({
  icon: Icon,
  label,
  value,
  unit,
  hint,
  delta,
  good,
  tone,
}: {
  icon: typeof Wrench
  label: string
  value: number
  unit?: string
  hint: string
  delta: string
  good: boolean
  tone: string
}) {
  const TrendIcon = good ? ArrowUpRight : ArrowDownRight
  return (
    <Card className="p-4">
      <div className="flex items-start gap-3">
        <span className={`grid size-9 shrink-0 place-items-center rounded-[10px] ${tone}`}>
          <Icon className="size-[17px]" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10.5px] font-semibold uppercase tracking-[0.06em] text-faint">{label}</p>
          <p className="mt-1 text-[26px] font-bold leading-none tracking-[-0.04em] text-ink">
            {value}
            {unit ? <span className="ml-1 text-[13px] font-semibold text-muted">{unit}</span> : null}
          </p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-1 text-[10px] font-bold ${
            good ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'
          }`}
        >
          <TrendIcon className="size-3" />
          {delta}
        </span>
      </div>
      <p className="mt-3 truncate text-[10.5px] text-muted">{hint}</p>
    </Card>
  )
}

export function DashboardPage() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [range, setRange] = useState<RangeKey>('month')
  const stats = RANGES[range]

  const statusTotal = useMemo(() => WO_STATUS.reduce((sum, item) => sum + item.value, 0), [])

  return (
    <div className="space-y-4">
      {/* Page header */}
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand">
            {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <h1 className="mt-1 text-[24px] font-bold tracking-[-0.035em] text-ink">
            {greeting()}, {profile?.full_name?.split(' ')[0] ?? 'there'}
          </h1>
          <p className="mt-0.5 text-[12.5px] text-muted">
            Here is how the plant is running and what needs attention today.
          </p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="inline-flex gap-0.5 rounded-[11px] border border-line bg-surface-3 p-[3px]">
            {(Object.keys(RANGES) as RangeKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={`h-[30px] rounded-lg px-3 text-[11.5px] font-semibold transition-colors ${
                  range === key ? 'bg-surface text-ink shadow-[var(--shadow-xs)]' : 'text-muted hover:text-ink'
                }`}
              >
                {key === 'week' ? '7 days' : key === 'month' ? '30 days' : '90 days'}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => navigate('/work-order')} className="btn btn-primary">
            <Plus className="size-4" /> New work order
          </button>
        </div>
      </div>

      {/* Hero */}
      <section className="relative isolate flex min-h-[168px] overflow-hidden rounded-[18px] border border-line bg-[#0b1224] text-white shadow-sm">
        <img
          src={HERO_IMAGE}
          alt="Maintenance team on the plant floor"
          className="absolute inset-0 -z-20 h-full w-full object-cover opacity-45 [mask-image:linear-gradient(90deg,transparent_0%,#000_38%)]"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#0b1224_6%,rgba(11,18,36,0.92)_42%,rgba(11,18,36,0.3)_78%,rgba(11,18,36,0.1)_100%)]" />
        <div className="flex w-full flex-col justify-between gap-4 p-5 md:flex-row md:items-center">
          <div className="max-w-lg">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-indigo-100">
              <span className="size-1.5 rounded-full bg-emerald-400 live-dot" />
              Shift A · 07:00 – 19:00
            </span>
            <h2 className="mt-2.5 text-[21px] font-bold leading-tight tracking-[-0.03em]">
              Five of six lines running. Two jobs need a decision.
            </h2>
            <p className="mt-1.5 max-w-md text-[11.5px] leading-relaxed text-slate-300">
              Line 3 is back after a conveyor repair. The agitator seal on AG-11 is waiting on a part that
              arrives this afternoon.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/work-order')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-[11.5px] font-bold text-[#0b1224] transition-colors hover:bg-indigo-50"
              >
                Open work orders <ArrowRight className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/ptw')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 text-[11.5px] font-semibold text-white transition-colors hover:bg-white/10"
              >
                <ShieldAlert className="size-3.5" /> 2 permits expiring
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 md:min-w-[280px]">
            {[
              { label: 'Lines running', value: '5 / 6', hint: 'Line 3 restored 09:40' },
              { label: 'Jobs due today', value: '8', hint: '2 overdue by priority' },
              { label: 'PM compliance', value: `${stats.compliance}%`, hint: 'Target 95%' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-white/10 bg-white/[0.07] px-2.5 py-2 backdrop-blur-sm">
                <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">{stat.label}</p>
                <p className="mt-0.5 text-[17px] font-bold tracking-[-0.02em]">{stat.value}</p>
                <p className="mt-0.5 text-[9px] leading-tight text-slate-400">{stat.hint}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* KPIs */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={ClipboardList}
          label="Open work orders"
          value={stats.open}
          hint={stats.openHint}
          delta={range === 'week' ? '+4' : '+12'}
          good={false}
          tone="bg-brand-soft text-brand"
        />
        <KpiCard
          icon={Target}
          label="PM compliance"
          value={stats.compliance}
          unit="%"
          hint={stats.complianceHint}
          delta="+2.1"
          good
          tone="bg-success-soft text-success"
        />
        <KpiCard
          icon={Timer}
          label="Mean time to repair"
          value={stats.mttr}
          unit="h"
          hint={stats.mttrHint}
          delta={range === 'quarter' ? '+0.2' : '-0.3'}
          good={range !== 'quarter'}
          tone="bg-info-soft text-info"
        />
        <KpiCard
          icon={TriangleAlert}
          label="Assets down"
          value={stats.down}
          hint={stats.downHint}
          delta="-2"
          good
          tone="bg-danger-soft text-danger"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-3 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHeader
            title="Work order volume"
            sub={`Opened vs closed · ${stats.label.toLowerCase()}`}
            action={
              <button type="button" onClick={() => navigate('/work-order')} className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand hover:text-brand-600">
                View all <ArrowUpRight className="size-3.5" />
              </button>
            }
          />
          <CardBody className="pt-2">
            <div className="h-[228px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={TREND} margin={{ top: 12, right: 8, left: -22, bottom: 0 }}>
                  <defs>
                    <linearGradient id="opened" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="closed" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 3" />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: 'var(--faint)' }} dy={6} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: 'var(--faint)' }} width={46} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="opened" name="Opened" stroke="#6366f1" strokeWidth={2.2} fill="url(#opened)" dot={false} activeDot={{ r: 4 }} />
                  <Area type="monotone" dataKey="closed" name="Closed" stroke="#10b981" strokeWidth={2.2} fill="url(#closed)" dot={false} activeDot={{ r: 4 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-1 flex items-center gap-4 border-t border-line pt-3 text-[10.5px] text-muted">
              <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#6366f1]" /> Opened</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#10b981]" /> Closed</span>
              <span className="ml-auto hidden sm:inline">Backlog reduced by 6 this month</span>
            </div>
          </CardBody>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader title="Work order status" sub="All open and recently closed jobs" />
          <CardBody>
            <div className="relative mx-auto size-[164px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={WO_STATUS} dataKey="value" nameKey="label" innerRadius={58} outerRadius={80} paddingAngle={2} strokeWidth={0}>
                    {WO_STATUS.map((entry) => (
                      <Cell key={entry.label} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                <p className="text-[24px] font-bold leading-none tracking-[-0.03em] text-ink">{statusTotal}</p>
                <p className="mt-1 text-[9.5px] font-semibold uppercase tracking-wider text-faint">Total</p>
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              {WO_STATUS.map((item) => (
                <div key={item.label} className="flex items-center gap-2 text-[11.5px]">
                  <span className="size-2 shrink-0 rounded-sm" style={{ background: item.color }} />
                  <span className="text-muted">{item.label}</span>
                  <span className="ml-auto font-semibold text-ink">{item.value}</span>
                  <span className="w-8 text-right text-[10px] text-faint">{Math.round((item.value / statusTotal) * 100)}%</span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Work orders + alerts */}
      <div className="grid gap-3 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHeader
            title="Priority work orders"
            sub="Sorted by urgency · 24 open today"
            action={
              <button type="button" onClick={() => navigate('/work-order')} className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand hover:text-brand-600">
                All work orders <ArrowUpRight className="size-3.5" />
              </button>
            }
            className="pb-4"
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-[12px]">
              <thead>
                <tr>
                  {['Work order', 'Asset / area', 'Priority', 'Status', 'Owner', 'Due'].map((head) => (
                    <th key={head} className="border-y border-line bg-surface-2 px-4 py-2 text-left text-[9.5px] font-bold uppercase tracking-[0.07em] text-faint">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {WORK_ORDERS.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => navigate('/work-order')}
                    className="cursor-pointer border-b border-line transition-colors last:border-0 hover:bg-surface-2"
                  >
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-ink">{row.title}</p>
                      <p className="mt-0.5 text-[10px] text-faint">{row.id}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="text-ink-2">{row.asset}</p>
                      <p className="mt-0.5 text-[10px] text-faint">{row.location}</p>
                    </td>
                    <td className="px-4 py-2.5"><Pill tone={PRIORITY_TONE[row.priority]}>{row.priority}</Pill></td>
                    <td className="px-4 py-2.5"><Pill tone={STATUS_TONE[row.status]}>{row.status}</Pill></td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <Avatar name={row.ownerName} src={AVATARS[row.owner]} size="sm" />
                        <span className="whitespace-nowrap text-[11px] text-ink-2">{row.ownerName.split(' ')[0]}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-[11px] text-muted">{row.due}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader
            title="Attention needed"
            sub="Escalations across the plant"
            action={<span className="rounded-md bg-danger-soft px-2 py-1 text-[10px] font-bold text-danger">17 open</span>}
          />
          <CardBody className="space-y-1 pt-3">
            {ALERTS.map((alert) => {
              const Icon = ALERT_ICON[alert.icon]
              return (
                <button
                  key={alert.title}
                  type="button"
                  onClick={() => navigate(alert.to)}
                  className="flex w-full items-start gap-2.5 rounded-[11px] border border-transparent px-2.5 py-2.5 text-left transition-colors hover:border-line hover:bg-surface-2"
                >
                  <span
                    className={`mt-0.5 grid size-[30px] shrink-0 place-items-center rounded-[9px] ${
                      alert.tone === 'danger'
                        ? 'bg-danger-soft text-danger'
                        : alert.tone === 'warning'
                          ? 'bg-warning-soft text-warning'
                          : 'bg-info-soft text-info'
                    }`}
                  >
                    <Icon className="size-[15px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11.5px] font-semibold leading-snug text-ink">{alert.title}</span>
                    <span className="mt-0.5 block text-[10px] leading-snug text-muted">{alert.meta}</span>
                  </span>
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                      alert.tone === 'danger'
                        ? 'bg-danger-soft text-danger'
                        : alert.tone === 'warning'
                          ? 'bg-warning-soft text-warning'
                          : 'bg-info-soft text-info'
                    }`}
                  >
                    {alert.count}
                  </span>
                </button>
              )
            })}
          </CardBody>
        </Card>
      </div>

      {/* Upcoming PM + asset health */}
      <div className="grid gap-3 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader
            title="Upcoming preventive maintenance"
            sub="Next 7 days · 6 tasks scheduled"
            action={
              <button type="button" onClick={() => navigate('/calendar')} className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand hover:text-brand-600">
                Calendar <ArrowUpRight className="size-3.5" />
              </button>
            }
            className="pb-2"
          />
          <div>
            {UPCOMING_PM.map((pm) => (
              <div key={pm.title} className="flex cursor-pointer items-center gap-3 border-b border-line px-5 py-[11px] transition-colors last:border-0 hover:bg-surface-2" onClick={() => navigate('/preventive-maintenance')}>
                <div className={`flex size-10 shrink-0 flex-col items-center justify-center rounded-[10px] border leading-none ${pm.today ? 'border-transparent bg-brand-soft' : 'border-line bg-surface-2'}`}>
                  <b className={`text-[14px] font-bold tracking-[-0.02em] ${pm.today ? 'text-brand' : 'text-ink'}`}>{pm.day}</b>
                  <span className={`mt-0.5 text-[9px] font-bold uppercase tracking-[0.04em] ${pm.today ? 'text-brand' : 'text-faint'}`}>{pm.month}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-semibold text-ink">{pm.title}</p>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[10.5px] text-muted">
                    <Package className="size-3 shrink-0" /> {pm.asset} · {pm.due}
                  </p>
                </div>
                {pm.today ? <Pill tone="danger">Due today</Pill> : <span className="hidden rounded-md border border-line bg-surface-2 px-2 py-1 text-[10px] font-semibold text-muted sm:inline">{pm.frequency}</span>}
                <Avatar name={pm.owner} src={AVATARS[pm.owner]} size="sm" />
              </div>
            ))}
          </div>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader
            title="Asset health"
            sub="Condition score from PM, downtime and meters"
            action={
              <button type="button" onClick={() => navigate('/assets')} className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand hover:text-brand-600">
                Register <ArrowUpRight className="size-3.5" />
              </button>
            }
          />
          <CardBody className="space-y-3 pt-3">
            {ASSET_HEALTH.map((asset) => (
              <div key={asset.code}>
                <div className="flex items-center gap-2 text-[11.5px]">
                  <span className="min-w-0 flex-1 truncate font-medium text-ink-2">{asset.name}</span>
                  <span className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold ${HEALTH_TONE[asset.status]}`}>{asset.status}</span>
                  <span className="w-9 text-right font-bold text-ink">{asset.score}</span>
                  <span className={`w-7 text-right text-[9.5px] font-semibold ${asset.trend.startsWith('-') ? 'text-danger' : asset.trend === '0' ? 'text-faint' : 'text-success'}`}>{asset.trend}</span>
                </div>
                <div className="mt-1.5 h-[5px] overflow-hidden rounded-full bg-surface-3">
                  <span
                    className={`block h-full rounded-full ${asset.score >= 85 ? 'bg-gradient-to-r from-emerald-500 to-emerald-400' : asset.score >= 70 ? 'bg-gradient-to-r from-amber-500 to-amber-400' : 'bg-gradient-to-r from-rose-500 to-rose-400'}`}
                    style={{ width: `${asset.score}%` }}
                  />
                </div>
              </div>
            ))}
            <button type="button" onClick={() => navigate('/assets')} className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-line-strong py-2 text-[11px] font-semibold text-muted transition-colors hover:border-brand hover:text-brand">
              <Wrench className="size-3.5" /> 248 assets in the register
            </button>
          </CardBody>
        </Card>
      </div>

      {/* Compliance + crew */}
      <div className="grid gap-3 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader
            title="Preventive maintenance compliance"
            sub="On-time completion by month"
            action={<span className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-2 px-2 py-1 text-[10px] font-semibold text-muted"><Target className="size-3" /> Target 95%</span>}
          />
          <CardBody className="pt-2">
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={COMPLIANCE} margin={{ top: 12, right: 4, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 3" />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: 'var(--faint)' }} dy={6} />
                  <YAxis domain={[80, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: 'var(--faint)' }} width={38} tickFormatter={(v) => `${v}%`} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--surface-2)' }} />
                  <Bar dataKey="value" name="Compliance" radius={[6, 6, 0, 0]} barSize={26}>
                    {COMPLIANCE.map((entry) => (
                      <Cell key={entry.month} fill={entry.value >= 95 ? '#10b981' : entry.value >= 93 ? '#6366f1' : '#a5b4fc'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex items-center gap-1.5 border-t border-line pt-3 text-[11px] text-muted">
              <ArrowUpRight className="size-3.5 text-success" />
              94.2% month to date · <b className="text-success">+2.1 pts</b> vs November
            </div>
          </CardBody>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader
            title="Technician workload"
            sub="Open jobs against daily capacity"
            action={
              <button type="button" onClick={() => navigate('/administration')} className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand hover:text-brand-600">
                Manage <ArrowUpRight className="size-3.5" />
              </button>
            }
          />
          <CardBody className="space-y-3.5 pt-3">
            {CREW_LOAD.map((person) => {
              const pct = Math.round((person.open / person.capacity) * 100)
              return (
                <div key={person.name} className="flex items-center gap-3">
                  <Avatar name={person.name} src={AVATARS[person.avatar]} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <p className="truncate text-[11.5px] font-semibold text-ink">{person.name}</p>
                      <span className="text-[10px] text-faint">{person.trade}</span>
                      <span className="ml-auto shrink-0 text-[10px] font-bold text-ink-2">{person.open}/{person.capacity}</span>
                    </div>
                    <div className="mt-1.5 h-[5px] overflow-hidden rounded-full bg-surface-3">
                      <span
                        className={`block h-full rounded-full ${pct >= 90 ? 'bg-gradient-to-r from-rose-500 to-rose-400' : pct >= 70 ? 'bg-gradient-to-r from-amber-500 to-amber-400' : 'bg-gradient-to-r from-indigo-500 to-violet-500'}`}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
            <button type="button" onClick={() => navigate('/work-order')} className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand-soft py-2 text-[11px] font-semibold text-brand transition-colors hover:bg-brand-soft-2">
              <CalendarDays className="size-3.5" /> Balance assignment board
            </button>
          </CardBody>
        </Card>
      </div>
    </div>
  )
}
