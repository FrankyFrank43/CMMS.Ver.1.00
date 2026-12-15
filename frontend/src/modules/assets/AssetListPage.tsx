import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, ChevronRight, Download, Eye, GitBranch, List, QrCode, Search } from 'lucide-react'
import { toast } from 'sonner'
import { downloadCsv } from '@/modules/shared/kit'
import {
  useAssetStore,
  type AssetClassification,
  type AssetCriticality,
  type AssetStatus,
} from '@/store/assetStore'
import { useLocationStore } from '@/store/locationStore'
import { cn } from '@/lib/utils'

export function AssetListPage() {
  const { assets } = useAssetStore()
  const { locations } = useLocationStore()
  const navigate = useNavigate()

  const [view, setView] = useState<'table' | 'tree'>('tree')
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {}
    for (const loc of locations) init[loc.id] = true
    return init
  })
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('all')
  const [critFilter, setCritFilter] = useState<'all' | AssetCriticality>('all')
  const [classFilter, setClassFilter] = useState<'all' | AssetClassification>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | AssetStatus>('all')

  const categories = useMemo(
    () => Array.from(new Set(assets.map((a) => a.category))).sort(),
    [assets],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return assets.filter((a) => {
      if (
        q &&
        !a.assetId.toLowerCase().includes(q) &&
        !a.sapCode.toLowerCase().includes(q) &&
        !a.name.toLowerCase().includes(q) &&
        !a.serialNumber.toLowerCase().includes(q)
      ) {
        return false
      }
      if (catFilter !== 'all' && a.category !== catFilter) return false
      if (critFilter !== 'all' && a.criticality !== critFilter) return false
      if (classFilter !== 'all' && a.classification !== classFilter) return false
      if (statusFilter !== 'all' && a.status !== statusFilter) return false
      return true
    })
  }, [assets, search, catFilter, critFilter, classFilter, statusFilter])

  function handleExportCsv() {
    const headers = [
      'Asset ID',
      'SAP Code',
      'Asset Name',
      'Category',
      'Location',
      'Criticality',
      'Classification',
      'Status',
    ]
    const rows = filtered.map((a) => [
      a.assetId,
      a.sapCode,
      a.name,
      a.category,
      a.locationPath,
      a.criticality,
      a.classification,
      a.status,
    ])
    downloadCsv('kossan-assets.csv', [headers, ...rows])
    toast.success(`Exported ${filtered.length} assets`)
  }

  const childrenMap = useMemo(() => {
    const map = new Map<string | null, typeof locations>()
    for (const loc of locations) {
      const list = map.get(loc.parentId) ?? []
      list.push(loc)
      map.set(loc.parentId, list)
    }
    return map
  }, [locations])

  function renderHierarchyTree(parentId: string | null, depth = 0) {
    const nodes = childrenMap.get(parentId) ?? []
    return nodes.map((loc) => {
      const locAssets = filtered.filter((a) => a.locationId === loc.id)
      const kids = childrenMap.get(loc.id) ?? []
      const hasChildren = kids.length > 0 || locAssets.length > 0
      const isOpen = expanded[loc.id] ?? true
      return (
        <div key={loc.id} style={{ marginLeft: `${depth * 16}px` }} className="mt-1">
          <div className="flex items-center gap-2 rounded-lg bg-surface-2 px-2.5 py-1.5 text-[12px]">
            {hasChildren ? (
              <button
                type="button"
                onClick={() => setExpanded((prev) => ({ ...prev, [loc.id]: !isOpen }))}
                className="grid size-4 shrink-0 place-items-center text-muted hover:text-ink"
              >
                {isOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
              </button>
            ) : (
              <span className="size-4 shrink-0" />
            )}
            <span className="rounded bg-surface-3 px-1.5 py-0.5 text-[10px] font-semibold text-muted">
              {loc.level}
            </span>
            <span className="font-semibold text-ink">
              {loc.locationCode} · {loc.name}
            </span>
          </div>
          {isOpen && locAssets.length > 0 ? (
            <div className="mt-1 space-y-1 pl-5">
              {locAssets.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => navigate(`/assets/${a.id}`)}
                  className="flex w-full items-center justify-between rounded-md border border-line bg-surface px-2.5 py-1.5 text-left text-[12px] hover:border-brand/40"
                >
                  <span>
                    <span className="font-mono font-semibold text-brand">{a.assetId}</span> · {a.name}
                  </span>
                  <span className="text-[11px] text-muted">{a.status}</span>
                </button>
              ))}
            </div>
          ) : null}
          {isOpen && kids.length > 0 ? renderHierarchyTree(loc.id, depth + 1) : null}
        </div>
      )
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-[14px] border border-line bg-surface p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Asset ID, SAP Code, Name, Serial…"
            className="h-8 w-full rounded-[9px] border border-line bg-surface-2 pl-8 pr-3 text-[12px] text-ink outline-none focus:border-brand"
          />
        </div>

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

        <div className="ml-auto flex items-center gap-2">
          <div className="inline-flex rounded-[9px] border border-line bg-surface-2 p-0.5">
            <button
              type="button"
              onClick={() => setView('table')}
              className={cn(
                'inline-flex items-center gap-1 rounded-[7px] px-2.5 py-1 text-[11.5px] font-semibold',
                view === 'table' ? 'bg-surface text-ink shadow-xs' : 'text-muted',
              )}
            >
              <List className="size-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setView('tree')}
              className={cn(
                'inline-flex items-center gap-1 rounded-[7px] px-2.5 py-1 text-[11.5px] font-semibold',
                view === 'tree' ? 'bg-surface text-ink shadow-xs' : 'text-muted',
              )}
            >
              <GitBranch className="size-3.5" />
              Tree
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-line bg-surface-2 px-3 text-[12px] font-semibold text-ink hover:bg-surface-3"
          >
            <Download className="size-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {view === 'tree' ? (
        <div className="max-h-[calc(100vh-290px)] space-y-1 overflow-y-auto rounded-[14px] border border-line bg-surface p-4">
          {renderHierarchyTree(null)}
        </div>
      ) : (
        <div className="max-h-[calc(100vh-290px)] overflow-auto rounded-[14px] border border-line bg-surface">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-line bg-surface-2 text-[11px] font-semibold text-muted">
                <th className="px-3 py-2.5">Asset ID</th>
                <th className="px-3 py-2.5">SAP Code</th>
                <th className="px-3 py-2.5">Asset Name</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Location</th>
                <th className="px-3 py-2.5">Criticality</th>
                <th className="px-3 py-2.5">Classification</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-surface-2/60">
                  <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11.5px] font-semibold text-brand">
                    {a.assetId}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-muted">
                    {a.sapCode}
                  </td>
                  <td className="px-3 py-2.5 font-semibold text-ink">
                    <button
                      type="button"
                      onClick={() => navigate(`/assets/${a.id}`)}
                      className="text-left hover:text-brand"
                    >
                      {a.name}
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-muted">{a.category}</td>
                  <td className="max-w-[200px] truncate px-3 py-2.5 text-[11px] text-muted" title={a.locationPath}>
                    {a.locationPath}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <span className="font-semibold text-ink">{a.criticality}</span>
                    <span className="ml-1.5 text-[10px] text-muted">
                      {[a.affectsProduction && 'P', a.affectsQuality && 'Q', a.affectsSafety && 'S']
                        .filter(Boolean)
                        .join('/')}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-muted">{a.classification}</td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10.5px] font-semibold',
                        a.status === 'Active'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : a.status === 'Disposed'
                            ? 'bg-slate-500/15 text-slate-600'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                      )}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => navigate(`/assets/${a.id}`)}
                        title="Open Details"
                        className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-3 hover:text-ink"
                      >
                        <Eye className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/assets/${a.id}`)}
                        title="QR Label"
                        className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-3 hover:text-ink"
                      >
                        <QrCode className="size-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
