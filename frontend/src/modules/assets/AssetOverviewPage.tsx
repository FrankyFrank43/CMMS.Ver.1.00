import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeftRight,
  Box,
  Clock,
  FileWarning,
  ShieldAlert,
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
  useAssetStore,
  type AssetClassification,
  type AssetCriticality,
  type AssetStatus,
} from '@/store/assetStore'

export function AssetOverviewPage() {
  const { assets, operations } = useAssetStore()
  const navigate = useNavigate()

  const [catFilter, setCatFilter] = useState('all')
  const [critFilter, setCritFilter] = useState<'all' | AssetCriticality>('all')
  const [classFilter, setClassFilter] = useState<'all' | AssetClassification>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | AssetStatus>('all')

  const categories = useMemo(
    () => Array.from(new Set(assets.map((a) => a.category))).sort(),
    [assets],
  )

  const filtered = useMemo(() => {
    return assets.filter((a) => {
      if (catFilter !== 'all' && a.category !== catFilter) return false
      if (critFilter !== 'all' && a.criticality !== critFilter) return false
      if (classFilter !== 'all' && a.classification !== classFilter) return false
      if (statusFilter !== 'all' && a.status !== statusFilter) return false
      return true
    })
  }, [assets, catFilter, critFilter, classFilter, statusFilter])

  const activeCount = filtered.filter((a) => a.status === 'Active').length
  const inactiveCount = filtered.filter((a) => a.status === 'Inactive').length
  const disposedCount = filtered.filter((a) => a.status === 'Disposed').length
  const highCritCount = filtered.filter((a) => a.criticality === 'High').length
  const maintOrBreakdown = filtered.filter(
    (a) => a.operationalStatus === 'Under Maintenance' || a.operationalStatus === 'Breakdown',
  ).length
  const pendingOps = operations.filter((o) => o.status === 'Pending Approval').length
  const overduePmCount = filtered.filter((a) => a.pmOverdue).length

  const opStatusData = useMemo(
    () => [
      { status: 'Available', count: filtered.filter((a) => a.operationalStatus === 'Available').length },
      {
        status: 'Under Maint.',
        count: filtered.filter((a) => a.operationalStatus === 'Under Maintenance').length,
      },
      { status: 'Breakdown', count: filtered.filter((a) => a.operationalStatus === 'Breakdown').length },
      { status: 'Offline', count: filtered.filter((a) => a.operationalStatus === 'Offline').length },
    ],
    [filtered],
  )

  const badActors = useMemo(
    () =>
      [...filtered]
        .filter((a) => a.downtimeHours30d > 0 || a.breakdownCount30d > 0)
        .sort((a, b) => b.downtimeHours30d - a.downtimeHours30d)
        .slice(0, 5),
    [filtered],
  )

  const expiringDocs = useMemo(
    () =>
      filtered.flatMap((a) =>
        a.documents
          .filter((d) => d.status === 'Expiring Soon' || d.status === 'Expired')
          .map((d) => ({ asset: a, doc: d })),
      ),
    [filtered],
  )

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-[14px] border border-line bg-surface p-3">
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="h-8 rounded-[9px] border border-line bg-surface-2 px-2.5 text-[12px] text-ink outline-none"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={critFilter}
          onChange={(e) => setCritFilter(e.target.value as 'all' | AssetCriticality)}
          className="h-8 rounded-[9px] border border-line bg-surface-2 px-2.5 text-[12px] text-ink outline-none"
        >
          <option value="all">All Criticality</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>

        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value as 'all' | AssetClassification)}
          className="h-8 rounded-[9px] border border-line bg-surface-2 px-2.5 text-[12px] text-ink outline-none"
        >
          <option value="all">All Classifications</option>
          <option value="Serialized Asset">Serialized Asset</option>
          <option value="Warehouse Spare Unit">Warehouse Spare Unit</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | AssetStatus)}
          className="h-8 rounded-[9px] border border-line bg-surface-2 px-2.5 text-[12px] text-ink outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Pending Buy-off">Pending Buy-off</option>
          <option value="Under Maintenance">Under Maintenance</option>
          <option value="Disposed">Disposed</option>
        </select>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <button
          type="button"
          onClick={() => navigate('/assets/list')}
          className="rounded-[14px] border border-line bg-surface p-4 text-left hover:border-brand/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-muted">Total Assets</span>
            <Box className="size-4 text-brand" />
          </div>
          <p className="mt-2 text-[24px] font-bold text-ink">{filtered.length}</p>
          <p className="mt-1 text-[11px] text-muted">
            {activeCount} Active · {inactiveCount} Inactive · {disposedCount} Disposed
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/assets/list')}
          className="rounded-[14px] border border-line bg-surface p-4 text-left hover:border-brand/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-muted">High Criticality</span>
            <ShieldAlert className="size-4 text-red-600" />
          </div>
          <p className="mt-2 text-[24px] font-bold text-ink">{highCritCount}</p>
          <p className="mt-1 text-[11px] text-muted">Production / Quality / Safety</p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/assets/live-status')}
          className="rounded-[14px] border border-line bg-surface p-4 text-left hover:border-brand/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-muted">Maint. / Breakdown</span>
            <Wrench className="size-4 text-amber-600" />
          </div>
          <p className="mt-2 text-[24px] font-bold text-ink">{maintOrBreakdown}</p>
          <p className="mt-1 text-[11px] text-muted">Requires engineering attention</p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/assets/operations')}
          className="rounded-[14px] border border-line bg-surface p-4 text-left hover:border-brand/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-muted">Pending Operations</span>
            <ArrowLeftRight className="size-4 text-sky-600" />
          </div>
          <p className="mt-2 text-[24px] font-bold text-ink">{pendingOps}</p>
          <p className="mt-1 text-[11px] text-muted">Buy-off / Transfer / Disposal</p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/assets/live-status')}
          className="rounded-[14px] border border-red-500/30 bg-red-500/5 p-4 text-left hover:border-red-500"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-red-600">Overdue PM</span>
            <Clock className="size-4 text-red-600" />
          </div>
          <p className="mt-2 text-[24px] font-bold text-red-600">{overduePmCount}</p>
          <p className="mt-1 text-[11px] text-muted">Assets past PM due date</p>
        </button>
      </div>

      {/* Charts & Watchlists */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-[14px] border border-line bg-surface p-4">
          <h2 className="mb-3 text-[13.5px] font-bold text-ink">Assets by Operational Status</h2>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={opStatusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: 'var(--muted)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#b91c1c" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[14px] border border-line bg-surface p-4">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="size-4 text-amber-600" />
            <h2 className="text-[13.5px] font-bold text-ink">Top Bad-Actor Assets (30d)</h2>
          </div>
          <div className="space-y-2">
            {badActors.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => navigate(`/assets/${a.id}`)}
                className="flex w-full items-center justify-between rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-left hover:border-brand/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-semibold text-ink">
                    {a.assetId} · {a.name}
                  </p>
                  <p className="text-[11px] text-muted">{a.breakdownCount30d} breakdowns</p>
                </div>
                <span className="ml-2 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                  {a.downtimeHours30d}h
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Expiring Statutory Certificates */}
      <div className="rounded-[14px] border border-line bg-surface p-4">
        <div className="mb-3 flex items-center gap-2">
          <FileWarning className="size-4 text-red-600" />
          <h2 className="text-[13.5px] font-bold text-ink">
            Expiring Statutory Certificates ({expiringDocs.length})
          </h2>
        </div>
        {expiringDocs.length === 0 ? (
          <p className="text-[12px] text-muted">No expiring statutory certificates.</p>
        ) : (
          <div className="space-y-2">
            {expiringDocs.map(({ asset, doc }) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => navigate(`/assets/${asset.id}`)}
                className="flex w-full items-center justify-between rounded-[10px] border border-red-500/30 bg-red-500/5 px-3 py-2 text-left hover:border-red-500/60"
              >
                <div>
                  <p className="text-[12.5px] font-semibold text-ink">
                    {asset.assetId} · {doc.name}
                  </p>
                  <p className="text-[11px] text-muted">Expires: {doc.expiryDate}</p>
                </div>
                <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10.5px] font-semibold text-white">
                  {doc.status}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
