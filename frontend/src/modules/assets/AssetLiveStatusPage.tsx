import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ExternalLink, Search } from 'lucide-react'
import { useAssetStore, type AssetOperationalStatus } from '@/store/assetStore'
import { cn } from '@/lib/utils'

const OP_BADGE: Record<AssetOperationalStatus, string> = {
  Available: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  'Under Maintenance': 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  Breakdown: 'bg-red-500/15 text-red-600',
  Offline: 'bg-slate-500/15 text-slate-600',
}

export function AssetLiveStatusPage() {
  const { assets } = useAssetStore()
  const navigate = useNavigate()

  const [search, setSearch] = useState('')
  const [opFilter, setOpFilter] = useState<'all' | AssetOperationalStatus>('all')
  const [overdueOnly, setOverdueOnly] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return assets.filter((a) => {
      if (q && !a.assetId.toLowerCase().includes(q) && !a.name.toLowerCase().includes(q)) return false
      if (opFilter !== 'all' && a.operationalStatus !== opFilter) return false
      if (overdueOnly && !a.pmOverdue) return false
      return true
    })
  }, [assets, search, opFilter, overdueOnly])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-[14px] border border-line bg-surface p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Asset ID or Name…"
            className="h-8 w-full rounded-[9px] border border-line bg-surface-2 pl-8 pr-3 text-[12px] text-ink outline-none focus:border-brand"
          />
        </div>

        <select
          value={opFilter}
          onChange={(e) => setOpFilter(e.target.value as 'all' | AssetOperationalStatus)}
          className="h-8 rounded-[9px] border border-line bg-surface-2 px-2.5 text-[12px] text-ink outline-none"
        >
          <option value="all">All Operational Status</option>
          <option value="Available">Available</option>
          <option value="Under Maintenance">Under Maintenance</option>
          <option value="Breakdown">Breakdown</option>
          <option value="Offline">Offline</option>
        </select>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[9px] border border-line bg-surface-2 px-2.5 py-1.5 text-[11.5px] font-medium text-ink">
          <input
            type="checkbox"
            checked={overdueOnly}
            onChange={(e) => setOverdueOnly(e.target.checked)}
            className="accent-brand"
          />
          Overdue PM Only
        </label>
      </div>

      <div className="overflow-x-auto rounded-[14px] border border-line bg-surface">
        <table className="w-full border-collapse text-left text-[12px]">
          <thead>
            <tr className="border-b border-line bg-surface-2 text-[11px] font-semibold text-muted">
              <th className="px-3 py-2.5">Asset ID &amp; Name</th>
              <th className="px-3 py-2.5">Category</th>
              <th className="px-3 py-2.5">Full Location Path</th>
              <th className="px-3 py-2.5">Operational Status</th>
              <th className="px-3 py-2.5">Current Work</th>
              <th className="px-3 py-2.5">PM Status</th>
              <th className="px-3 py-2.5">Last Update</th>
              <th className="px-3 py-2.5 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.map((a) => (
              <tr key={a.id} className="hover:bg-surface-2/60">
                <td className="px-3 py-2.5">
                  <p className="font-mono text-[11px] font-semibold text-brand">{a.assetId}</p>
                  <p className="font-semibold text-ink">{a.name}</p>
                </td>
                <td className="px-3 py-2.5 text-muted">{a.category}</td>
                <td className="max-w-[260px] truncate px-3 py-2.5 text-[11px] text-muted" title={a.locationPath}>
                  {a.locationPath}
                </td>
                <td className="px-3 py-2.5">
                  <span className={cn('rounded-full px-2 py-0.5 text-[10.5px] font-semibold', OP_BADGE[a.operationalStatus])}>
                    {a.operationalStatus}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-muted">
                  {a.openWoCount > 0 ? (
                    <span className="rounded bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand">
                      {a.openWoCount} Open WOs
                    </span>
                  ) : (
                    'None'
                  )}
                </td>
                <td className="px-3 py-2.5">
                  {a.pmOverdue ? (
                    <span className="rounded bg-red-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-red-600">
                      Overdue ({a.nextPmDate})
                    </span>
                  ) : (
                    <span className="text-muted">{a.nextPmDate ?? '—'}</span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-[11px] text-muted">
                  {a.lastUpdatedBy} · {new Date(a.lastUpdatedAt).toLocaleDateString()}
                </td>
                <td className="px-3 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => navigate(`/assets/${a.id}`)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-brand hover:bg-brand/10"
                  >
                    Open
                    <ExternalLink className="size-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
