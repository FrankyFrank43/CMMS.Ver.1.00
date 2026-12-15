import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Box,
  ClipboardList,
  Clock,
  Layers,
  MapPin,
  Wrench,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  LOCATION_TYPES,
  getLocationPath,
  getLocationPathString,
  isMissingExpectedAsset,
  useLocationStore,
  type Criticality,
  type LocationStatus,
  type LocationType,
} from '@/store/locationStore'
import { cn } from '@/lib/utils'

export function LocationOverviewPage() {
  const { locations } = useLocationStore()
  const navigate = useNavigate()

  const [siteFilter, setSiteFilter] = useState('all')
  const [plantFilter, setPlantFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState<'all' | LocationType>('all')
  const [deptFilter, setDeptFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | LocationStatus>('all')
  const [critFilter, setCritFilter] = useState<'all' | Criticality>('all')

  const sites = useMemo(() => locations.filter((l) => l.level === 'Site'), [locations])
  const plants = useMemo(() => locations.filter((l) => l.level === 'Plant'), [locations])
  const departments = useMemo(
    () => Array.from(new Set(locations.map((l) => l.department))).sort(),
    [locations],
  )

  const filtered = useMemo(() => {
    return locations.filter((loc) => {
      const path = getLocationPath(loc.id, locations)
      if (siteFilter !== 'all' && !path.some((p) => p.id === siteFilter)) return false
      if (plantFilter !== 'all' && !path.some((p) => p.id === plantFilter)) return false
      if (typeFilter !== 'all' && loc.locationType !== typeFilter) return false
      if (deptFilter !== 'all' && loc.department !== deptFilter) return false
      if (statusFilter !== 'all' && loc.status !== statusFilter) return false
      if (critFilter !== 'all' && loc.criticality !== critFilter) return false
      return true
    })
  }, [locations, siteFilter, plantFilter, typeFilter, deptFilter, statusFilter, critFilter])

  const activeCount = filtered.filter((l) => l.status === 'Active').length
  const inactiveCount = filtered.filter((l) => l.status === 'Inactive').length

  const flSlots = filtered.filter((l) => l.level === 'Functional Location' && l.expectedAssetSlot)
  const installedCount = flSlots.filter((l) => Boolean(l.installedAssetId)).length
  const missingSlots = filtered.filter(isMissingExpectedAsset)

  const openWoTotal = filtered.reduce((sum, l) => sum + l.openWoCount, 0)
  const overduePmTotal = filtered.reduce((sum, l) => sum + l.overduePmCount, 0)

  const topBreakdownByArea = useMemo(
    () =>
      filtered
        .filter((l) => l.level === 'Area')
        .sort((a, b) => b.downtimeHours30d - a.downtimeHours30d)
        .slice(0, 10)
        .map((l) => ({
          area: l.locationCode,
          hours: l.downtimeHours30d,
        })),
    [filtered],
  )

  const topOpenWos = useMemo(
    () => [...filtered].sort((a, b) => b.openWoCount - a.openWoCount).slice(0, 5),
    [filtered],
  )

  const topDowntime = useMemo(
    () =>
      [...filtered]
        .filter((l) => l.downtimeHours30d > 0 || l.operationalStatus === 'Breakdown')
        .sort((a, b) => b.downtimeHours30d - a.downtimeHours30d)
        .slice(0, 5),
    [filtered],
  )

  const underMaintenance = useMemo(
    () => filtered.filter((l) => l.operationalStatus === 'Under Maintenance').slice(0, 5),
    [filtered],
  )

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-[14px] border border-line bg-surface p-3 shadow-xs">
        <select
          value={siteFilter}
          onChange={(e) => setSiteFilter(e.target.value)}
          className="h-8 rounded-[9px] border border-line bg-surface-2 px-2.5 text-[12px] text-ink outline-none"
        >
          <option value="all">All Sites</option>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={plantFilter}
          onChange={(e) => setPlantFilter(e.target.value)}
          className="h-8 rounded-[9px] border border-line bg-surface-2 px-2.5 text-[12px] text-ink outline-none"
        >
          <option value="all">All Plants</option>
          {plants.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | LocationType)}
          className="h-8 rounded-[9px] border border-line bg-surface-2 px-2.5 text-[12px] text-ink outline-none"
        >
          <option value="all">All Types</option>
          {LOCATION_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="h-8 rounded-[9px] border border-line bg-surface-2 px-2.5 text-[12px] text-ink outline-none"
        >
          <option value="all">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | LocationStatus)}
          className="h-8 rounded-[9px] border border-line bg-surface-2 px-2.5 text-[12px] text-ink outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>

        <select
          value={critFilter}
          onChange={(e) => setCritFilter(e.target.value as 'all' | Criticality)}
          className="h-8 rounded-[9px] border border-line bg-surface-2 px-2.5 text-[12px] text-ink outline-none"
        >
          <option value="all">All Criticality</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <button
          type="button"
          onClick={() => navigate('/locations/list')}
          className="rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-muted">Total Locations</span>
            <MapPin className="size-4 text-brand" />
          </div>
          <p className="mt-2 text-[24px] font-bold tracking-[-0.03em] text-ink">{filtered.length}</p>
          <p className="mt-1 text-[11px] text-muted">
            {activeCount} Active · {inactiveCount} Inactive
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/locations/list')}
          className="rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-muted">Installed vs. Expected</span>
            <Box className="size-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-[24px] font-bold tracking-[-0.03em] text-ink">
            {installedCount} / {flSlots.length}
          </p>
          <p className="mt-1 text-[11px] text-muted">Functional Location slots filled</p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/locations/live-status')}
          className="rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-muted">Open Work Orders</span>
            <ClipboardList className="size-4 text-sky-600" />
          </div>
          <p className="mt-2 text-[24px] font-bold tracking-[-0.03em] text-ink">{openWoTotal}</p>
          <p className="mt-1 text-[11px] text-muted">Across filtered locations</p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/locations/live-status')}
          className="rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-muted">Overdue PMs</span>
            <Clock className="size-4 text-amber-600" />
          </div>
          <p className="mt-2 text-[24px] font-bold tracking-[-0.03em] text-ink">{overduePmTotal}</p>
          <p className="mt-1 text-[11px] text-muted">Requires scheduling attention</p>
        </button>

        <button
          type="button"
          onClick={() => {
            if (missingSlots[0]) navigate(`/locations/${missingSlots[0].id}`)
          }}
          className={cn(
            'rounded-[14px] border p-4 text-left transition-colors',
            missingSlots.length > 0
              ? 'border-red-500/40 bg-red-500/5 hover:border-red-500'
              : 'border-line bg-surface',
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-red-600 dark:text-red-400">
              Missing Expected Asset
            </span>
            <AlertTriangle className="size-4 text-red-600" />
          </div>
          <p className="mt-2 text-[24px] font-bold tracking-[-0.03em] text-red-600 dark:text-red-400">
            {missingSlots.length}
          </p>
          <p className="mt-1 text-[11px] text-muted">Active FL slots with no asset</p>
        </button>
      </div>

      {/* Charts & Watchlists */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Top 10 Breakdown by Area */}
        <div className="rounded-[14px] border border-line bg-surface p-4">
          <div className="mb-3 flex items-center gap-2">
            <Layers className="size-4 text-brand" />
            <h2 className="text-[13.5px] font-bold text-ink">Top 10 Breakdown by Area (30d Hours)</h2>
          </div>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topBreakdownByArea}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="area" tick={{ fontSize: 11, fill: 'var(--muted)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
                <Tooltip />
                <Bar dataKey="hours" fill="#b91c1c" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Watchlist: Missing Expected Assets */}
        <div className="rounded-[14px] border border-line bg-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-red-600" />
              <h2 className="text-[13.5px] font-bold text-ink">
                Functional Locations Missing Expected Assets
              </h2>
            </div>
            <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[11px] font-semibold text-red-600">
              {missingSlots.length} flagged
            </span>
          </div>
          {missingSlots.length === 0 ? (
            <p className="py-10 text-center text-[12px] text-muted">
              All active Functional Location slots have an installed asset.
            </p>
          ) : (
            <div className="space-y-2">
              {missingSlots.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => navigate(`/locations/${slot.id}`)}
                  className="flex w-full items-center justify-between rounded-[10px] border border-red-500/25 bg-red-500/5 px-3 py-2.5 text-left transition-colors hover:border-red-500/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-ink">
                      {slot.locationCode} · {slot.name}
                    </p>
                    <p className="truncate text-[11px] text-muted">
                      {getLocationPathString(slot.id, locations)}
                    </p>
                  </div>
                  <span className="ml-3 shrink-0 rounded-md bg-red-600 px-2 py-0.5 text-[10.5px] font-semibold text-white">
                    Inspect
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom 3 Watchlists */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Highest Open WOs */}
        <div className="rounded-[14px] border border-line bg-surface p-4">
          <h3 className="mb-3 text-[13px] font-bold text-ink">Highest Open Work Orders</h3>
          <div className="space-y-2">
            {topOpenWos.map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => navigate(`/locations/${loc.id}`)}
                className="flex w-full items-center justify-between rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-left hover:border-brand/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-semibold text-ink">{loc.name}</p>
                  <p className="text-[10.5px] text-muted">{loc.locationCode}</p>
                </div>
                <span className="ml-2 rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-bold text-brand">
                  {loc.openWoCount} WOs
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Most Breakdowns / Downtime */}
        <div className="rounded-[14px] border border-line bg-surface p-4">
          <h3 className="mb-3 text-[13px] font-bold text-ink">Most Downtime (30 Days)</h3>
          <div className="space-y-2">
            {topDowntime.map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => navigate(`/locations/${loc.id}`)}
                className="flex w-full items-center justify-between rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-left hover:border-brand/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-semibold text-ink">{loc.name}</p>
                  <p className="text-[10.5px] text-muted">{loc.operationalStatus}</p>
                </div>
                <span className="ml-2 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                  {loc.downtimeHours30d}h
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Under Maintenance */}
        <div className="rounded-[14px] border border-line bg-surface p-4">
          <div className="mb-3 flex items-center gap-2">
            <Wrench className="size-4 text-amber-600" />
            <h3 className="text-[13px] font-bold text-ink">Assets Under Maintenance</h3>
          </div>
          {underMaintenance.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-muted">No locations under maintenance.</p>
          ) : (
            <div className="space-y-2">
              {underMaintenance.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => navigate(`/locations/${loc.id}`)}
                  className="flex w-full items-center justify-between rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-left hover:border-brand/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-ink">{loc.name}</p>
                    <p className="text-[10.5px] text-muted">
                      {loc.activePtwCount} Active PTW · {loc.openWoCount} Open WOs
                    </p>
                  </div>
                  <span className="size-2.5 shrink-0 rounded-full bg-amber-500" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
