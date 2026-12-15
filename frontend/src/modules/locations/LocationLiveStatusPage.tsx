import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Search,
  ShieldAlert,
} from 'lucide-react'
import {
  getLocationPathString,
  useLocationStore,
  type LocationNode,
  type OperationalStatus,
} from '@/store/locationStore'
import { cn } from '@/lib/utils'

const STATUS_DOT: Record<OperationalStatus, string> = {
  Available: 'bg-emerald-500',
  'Under Maintenance': 'bg-amber-500',
  Breakdown: 'bg-red-500',
  Offline: 'bg-slate-400',
}

export function LocationLiveStatusPage() {
  const { locations } = useLocationStore()
  const navigate = useNavigate()

  const [selectedId, setSelectedId] = useState<string>(() => locations[0]?.id ?? '')
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {}
    for (const loc of locations) init[loc.id] = true
    return init
  })
  const [search, setSearch] = useState('')
  const [opFilter, setOpFilter] = useState<'all' | OperationalStatus>('all')
  const [ptwOnly, setPtwOnly] = useState(false)
  const [openWorkOnly, setOpenWorkOnly] = useState(false)

  const childrenMap = useMemo(() => {
    const map = new Map<string | null, LocationNode[]>()
    for (const loc of locations) {
      const list = map.get(loc.parentId) ?? []
      list.push(loc)
      map.set(loc.parentId, list)
    }
    return map
  }, [locations])

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase()
    return locations.filter((loc) => {
      if (q && !loc.name.toLowerCase().includes(q) && !loc.locationCode.toLowerCase().includes(q)) {
        return false
      }
      if (opFilter !== 'all' && loc.operationalStatus !== opFilter) return false
      if (ptwOnly && loc.activePtwCount === 0) return false
      if (openWorkOnly && loc.openWoCount === 0 && loc.openWrCount === 0) return false
      return true
    })
  }, [locations, search, opFilter, ptwOnly, openWorkOnly])

  const selected = locations.find((l) => l.id === selectedId) ?? filteredList[0] ?? locations[0]

  const rolledUpWos = useMemo(() => {
    if (!selected) return []
    const scopeIds = new Set<string>([selected.id])
    const queue = [selected.id]
    while (queue.length > 0) {
      const current = queue.shift()!
      const kids = childrenMap.get(current) ?? []
      for (const kid of kids) {
        if (!scopeIds.has(kid.id)) {
          scopeIds.add(kid.id)
          queue.push(kid.id)
        }
      }
    }

    const items: {
      id: string
      type: 'Corrective WO' | 'PM WO'
      title: string
      locationCode: string
      locationName: string
      priority: string
    }[] = []

    for (const loc of locations) {
      if (!scopeIds.has(loc.id)) continue
      if (loc.openWoCount > 0) {
        items.push({
          id: `CWO-${loc.locationCode}`,
          type: 'Corrective WO',
          title: `Corrective repair at ${loc.name}`,
          locationCode: loc.locationCode,
          locationName: loc.name,
          priority: loc.operationalStatus === 'Breakdown' ? 'Emergency' : 'High',
        })
      }
      if (loc.overduePmCount > 0) {
        items.push({
          id: `PMO-${loc.locationCode}`,
          type: 'PM WO',
          title: `Overdue preventive maintenance at ${loc.name}`,
          locationCode: loc.locationCode,
          locationName: loc.name,
          priority: 'Scheduled',
        })
      }
    }
    return items
  }, [selected, childrenMap, locations])

  function renderTree(parentId: string | null, depth = 0) {
    const nodes = childrenMap.get(parentId) ?? []
    return nodes.map((node) => {
      const kids = childrenMap.get(node.id) ?? []
      const isOpen = expanded[node.id] ?? true
      const isSelected = selected?.id === node.id

      return (
        <div key={node.id}>
          <div
            className={cn(
              'flex items-center gap-1.5 rounded-[9px] px-2 py-1.5 text-[12px] transition-colors',
              isSelected ? 'bg-brand/10 font-semibold text-brand' : 'text-ink hover:bg-surface-3',
            )}
            style={{ paddingLeft: `${depth * 14 + 8}px` }}
          >
            {kids.length > 0 ? (
              <button
                type="button"
                onClick={() => setExpanded((prev) => ({ ...prev, [node.id]: !isOpen }))}
                className="grid size-4 shrink-0 place-items-center text-muted hover:text-ink"
              >
                {isOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
              </button>
            ) : (
              <span className="size-4 shrink-0" />
            )}

            <span className={cn('size-2 shrink-0 rounded-full', STATUS_DOT[node.operationalStatus])} />

            <button
              type="button"
              onClick={() => setSelectedId(node.id)}
              className="min-w-0 flex-1 truncate text-left"
            >
              {node.name}
            </button>

            {node.openWoCount > 0 ? (
              <span className="rounded bg-surface-3 px-1.5 py-0.5 text-[10px] font-semibold text-muted">
                {node.openWoCount}
              </span>
            ) : null}
          </div>
          {kids.length > 0 && isOpen ? renderTree(node.id, depth + 1) : null}
        </div>
      )
    })
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
      {/* Left Panel: Expandable Tree */}
      <div className="rounded-[14px] border border-line bg-surface p-3">
        <div className="mb-2 flex items-center justify-between px-1">
          <h2 className="text-[13px] font-bold text-ink">Hierarchy Tree</h2>
          <div className="flex items-center gap-2 text-[10px] text-muted">
            <span className="inline-flex items-center gap-1">
              <span className="size-2 rounded-full bg-emerald-500" /> Ok
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-2 rounded-full bg-amber-500" /> Maint
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-2 rounded-full bg-red-500" /> Down
            </span>
          </div>
        </div>
        <div className="max-h-[560px] space-y-0.5 overflow-y-auto pr-1">{renderTree(null)}</div>
      </div>

      {/* Right Panel: Live Status & Filters */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 rounded-[14px] border border-line bg-surface p-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter live status by code or name…"
              className="h-8 w-full rounded-[9px] border border-line bg-surface-2 pl-8 pr-3 text-[12px] text-ink outline-none focus:border-brand"
            />
          </div>

          <select
            value={opFilter}
            onChange={(e) => setOpFilter(e.target.value as 'all' | OperationalStatus)}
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
              checked={ptwOnly}
              onChange={(e) => setPtwOnly(e.target.checked)}
              className="accent-brand"
            />
            Active PTW
          </label>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[9px] border border-line bg-surface-2 px-2.5 py-1.5 text-[11.5px] font-medium text-ink">
            <input
              type="checkbox"
              checked={openWorkOnly}
              onChange={(e) => setOpenWorkOnly(e.target.checked)}
              className="accent-brand"
            />
            Open Work
          </label>
        </div>

        {selected ? (
          <div className="rounded-[14px] border border-line bg-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-brand">
                  {getLocationPathString(selected.id, locations)}
                </p>
                <h2 className="mt-1 text-[18px] font-bold text-ink">
                  {selected.locationCode} · {selected.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/locations/${selected.id}`)}
                className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-brand px-3 text-[12px] font-semibold text-white hover:opacity-95"
              >
                Open Details
                <ExternalLink className="size-3.5" />
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              <div className="rounded-[10px] border border-line bg-surface-2 p-3">
                <p className="text-[11px] text-muted">Operational Status</p>
                <p className="mt-1 flex items-center gap-1.5 text-[13px] font-bold text-ink">
                  <span className={cn('size-2.5 rounded-full', STATUS_DOT[selected.operationalStatus])} />
                  {selected.operationalStatus}
                </p>
              </div>
              <div className="rounded-[10px] border border-line bg-surface-2 p-3">
                <p className="text-[11px] text-muted">Open Work Requests</p>
                <p className="mt-1 text-[16px] font-bold text-ink">{selected.openWrCount}</p>
              </div>
              <div className="rounded-[10px] border border-line bg-surface-2 p-3">
                <p className="text-[11px] text-muted">Open Work Orders</p>
                <p className="mt-1 text-[16px] font-bold text-ink">{selected.openWoCount}</p>
              </div>
              <div className="rounded-[10px] border border-line bg-surface-2 p-3">
                <p className="text-[11px] text-muted">Overdue PMs</p>
                <p className="mt-1 text-[16px] font-bold text-ink">{selected.overduePmCount}</p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11.5px] font-semibold text-muted">Active PTWs:</span>
                {selected.activePtwCount > 0 ? (
                  (selected.activePtwTypes ?? ['PTW Active']).map((ptw) => (
                    <span
                      key={ptw}
                      className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300"
                    >
                      <ShieldAlert className="size-3" />
                      {ptw}
                    </span>
                  ))
                ) : (
                  <span className="text-[11.5px] text-muted">None</span>
                )}
              </div>

              <p className="text-[11px] text-muted">
                Last updated {new Date(selected.lastUpdatedAt).toLocaleString()} by {selected.lastUpdatedBy}
              </p>
            </div>

            {/* Pending Corrective WO & PM WO Listing (rolled up from descendants) */}
            <div className="mt-4 border-t border-line pt-4">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-[13px] font-bold text-ink">
                  Pending Corrective WO & PM WO ({rolledUpWos.length})
                </h3>
                <span className="text-[11px] text-muted">
                  Includes {selected.locationCode} &amp; child locations
                </span>
              </div>
              {rolledUpWos.length === 0 ? (
                <p className="rounded-[10px] border border-line bg-surface-2 py-4 text-center text-[12px] text-muted">
                  No pending Corrective or PM Work Orders for this location branch.
                </p>
              ) : (
                <div className="max-h-[240px] space-y-2 overflow-y-auto pr-1">
                  {rolledUpWos.map((wo) => (
                    <div
                      key={wo.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-line bg-surface-2 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'rounded px-1.5 py-0.5 text-[10px] font-bold',
                              wo.type === 'Corrective WO'
                                ? 'bg-red-500/15 text-red-600'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                            )}
                          >
                            {wo.type}
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-ink">{wo.id}</span>
                        </div>
                        <p className="mt-0.5 truncate text-[12px] font-medium text-ink">{wo.title}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-[11px] text-muted">{wo.locationCode}</p>
                        <p className="text-[10.5px] font-semibold text-brand">{wo.priority}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
