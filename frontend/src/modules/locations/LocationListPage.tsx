import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ChevronDown,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  GitBranch,
  List,
  Plus,
  Power,
  Search,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/auth-context'
import { useWorkspace } from '@/modules/shared/workspace-context'
import { downloadCsv } from '@/modules/shared/kit'
import {
  LOCATION_LEVELS,
  LOCATION_TYPES,
  getLocationPath,
  getLocationPathString,
  isMissingExpectedAsset,
  useLocationStore,
  type LocationLevel,
  type LocationNode,
  type LocationStatus,
  type LocationType,
} from '@/store/locationStore'
import { cn } from '@/lib/utils'
import { canEditLocations } from './LocationsLayout'
import { LocationFormModal } from './LocationFormModal'
import { ReauthModal } from './ReauthModal'

const LEVEL_BADGE: Record<LocationLevel, string> = {
  Site: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
  Plant: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
  Line: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  Zone: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  Area: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  'Functional Location': 'bg-brand/15 text-brand',
}

export function LocationListPage() {
  const { locations, deactivateLocation, reactivateLocation } = useLocationStore()
  const { state: workspace, update: updateWorkspace } = useWorkspace()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const editable = canEditLocations(profile?.role)

  const [view, setView] = useState<'table' | 'tree'>('tree')
  const [search, setSearch] = useState('')
  const [levelFilter, setLevelFilter] = useState<'all' | LocationLevel>('all')
  const [typeFilter, setTypeFilter] = useState<'all' | LocationType>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | LocationStatus>('all')
  const [wrOnly, setWrOnly] = useState(false)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingNode, setEditingNode] = useState<LocationNode | null>(null)
  const [defaultParentId, setDefaultParentId] = useState<string | null>(null)
  const [toggleTarget, setToggleTarget] = useState<LocationNode | null>(null)

  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {}
    for (const loc of locations) init[loc.id] = true
    return init
  })

  const staffMap = useMemo(
    () => new Map(workspace.staff.map((s) => [s.id, s.name])),
    [workspace.staff],
  )
  const locationMap = useMemo(() => new Map(locations.map((l) => [l.id, l])), [locations])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return locations.filter((loc) => {
      if (q && !loc.locationCode.toLowerCase().includes(q) && !loc.name.toLowerCase().includes(q)) {
        return false
      }
      if (levelFilter !== 'all' && loc.level !== levelFilter) return false
      if (typeFilter !== 'all' && loc.locationType !== typeFilter) return false
      if (statusFilter !== 'all' && loc.status !== statusFilter) return false
      if (wrOnly && !loc.isWrSelectableArea) return false
      return true
    })
  }, [locations, search, levelFilter, typeFilter, statusFilter, wrOnly])

  const childrenMap = useMemo(() => {
    const map = new Map<string | null, LocationNode[]>()
    for (const loc of locations) {
      const list = map.get(loc.parentId) ?? []
      list.push(loc)
      map.set(loc.parentId, list)
    }
    return map
  }, [locations])

  function handleExportCsv() {
    const headers = [
      'Location Code',
      'Location Name',
      'Level',
      'Type',
      'Parent',
      'Full Path',
      'Department',
      'Owner',
      'Status',
    ]
    const rows = filtered.map((loc) => [
      loc.locationCode,
      loc.name,
      loc.level,
      loc.locationType,
      loc.parentId ? locationMap.get(loc.parentId)?.locationCode ?? '' : 'Root',
      getLocationPathString(loc.id, locations),
      loc.department,
      staffMap.get(loc.ownerId) ?? loc.ownerId,
      loc.status,
    ])
    downloadCsv('kossan-locations.csv', [headers, ...rows])
    toast.success(`Exported ${filtered.length} locations`)
  }

  function handleConfirmToggle(reason: string) {
    if (!toggleTarget) return
    const actorName = profile?.full_name ?? 'System User'
    const isDeactivating = toggleTarget.status === 'Active'
    if (isDeactivating) {
      deactivateLocation(toggleTarget.id, actorName)
    } else {
      reactivateLocation(toggleTarget.id, actorName)
    }
    updateWorkspace(
      () => {},
      {
        module: 'Locations',
        entity: `${toggleTarget.locationCode} · ${toggleTarget.name}`,
        action: isDeactivating ? 'Deactivated' : 'Reactivated',
        detail: reason,
      },
      {
        module: 'Locations',
        event: 'status',
        reference: toggleTarget.locationCode,
        detail: `${toggleTarget.locationCode} · ${toggleTarget.name} ${isDeactivating ? 'deactivated' : 'reactivated'}: ${reason}`,
        reason,
      },
    )
    toast.success(`${toggleTarget.locationCode} ${isDeactivating ? 'deactivated' : 'reactivated'}`)
    setToggleTarget(null)
  }

  function renderTreeNodes(parentId: string | null, depth = 0) {
    const nodes = childrenMap.get(parentId) ?? []
    return nodes.map((node) => {
      const kids = childrenMap.get(node.id) ?? []
      const isOpen = expanded[node.id] ?? true
      const missing = isMissingExpectedAsset(node)

      return (
        <div key={node.id}>
          <div
            className="flex flex-wrap items-center gap-2 rounded-[10px] border border-transparent px-2.5 py-2 hover:border-line hover:bg-surface-2"
            style={{ marginLeft: `${depth * 18}px` }}
          >
            {kids.length > 0 ? (
              <button
                type="button"
                onClick={() => setExpanded((prev) => ({ ...prev, [node.id]: !isOpen }))}
                className="grid size-5 place-items-center text-muted hover:text-ink"
              >
                {isOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
              </button>
            ) : (
              <span className="size-5" />
            )}

            <span className={cn('rounded-md px-2 py-0.5 text-[10.5px] font-semibold', LEVEL_BADGE[node.level])}>
              {node.level}
            </span>

            <button
              type="button"
              onClick={() => navigate(`/locations/${node.id}`)}
              className="text-left text-[12.5px] font-semibold text-ink hover:text-brand"
            >
              {node.locationCode} · {node.name}
            </button>

            {missing ? (
              <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-600">
                Missing Expected Asset
              </span>
            ) : null}

            <div className="ml-auto flex items-center gap-1">
              {editable && node.level !== 'Functional Location' ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingNode(null)
                    setDefaultParentId(node.id)
                    setModalOpen(true)
                  }}
                  className="rounded-md px-2 py-1 text-[11px] font-semibold text-muted hover:bg-surface-3 hover:text-ink"
                >
                  + Child
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => navigate(`/locations/${node.id}`)}
                className="rounded-md px-2 py-1 text-[11px] font-semibold text-brand hover:bg-brand/10"
              >
                Details
              </button>
            </div>
          </div>
          {kids.length > 0 && isOpen ? renderTreeNodes(node.id, depth + 1) : null}
        </div>
      )
    })
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-[14px] border border-line bg-surface p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Location Code or Name…"
            className="h-8 w-full rounded-[9px] border border-line bg-surface-2 pl-8 pr-3 text-[12px] text-ink outline-none focus:border-brand"
          />
        </div>

        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value as 'all' | LocationLevel)}
          className="h-8 rounded-[9px] border border-line bg-surface-2 px-2.5 text-[12px] text-ink outline-none"
        >
          <option value="all">All Levels</option>
          {LOCATION_LEVELS.map((l) => (
            <option key={l} value={l}>
              {l}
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
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | LocationStatus)}
          className="h-8 rounded-[9px] border border-line bg-surface-2 px-2.5 text-[12px] text-ink outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[9px] border border-line bg-surface-2 px-2.5 py-1.5 text-[11.5px] font-medium text-ink">
          <input
            type="checkbox"
            checked={wrOnly}
            onChange={(e) => setWrOnly(e.target.checked)}
            className="accent-brand"
          />
          WR Selectable
        </label>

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

      {/* Content */}
      {view === 'tree' ? (
        <div className="max-h-[calc(100vh-290px)] overflow-y-auto rounded-[14px] border border-line bg-surface p-4">
          {renderTreeNodes(null)}
        </div>
      ) : (
        <div className="max-h-[calc(100vh-290px)] overflow-auto rounded-[14px] border border-line bg-surface">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-line bg-surface-2 text-[11px] font-semibold text-muted">
                <th className="px-3 py-2.5">Location ID</th>
                <th className="px-3 py-2.5">Location Name</th>
                <th className="px-3 py-2.5">Level</th>
                <th className="px-3 py-2.5">Type</th>
                <th className="px-3 py-2.5">Parent</th>
                <th className="px-3 py-2.5">Full Path</th>
                <th className="px-3 py-2.5">Department</th>
                <th className="px-3 py-2.5">Owner</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((loc) => {
                const parent = loc.parentId ? locationMap.get(loc.parentId) : null
                const pathStr = getLocationPath(loc.id, locations)
                  .map((p) => p.locationCode)
                  .join(' › ')
                return (
                  <tr key={loc.id} className="hover:bg-surface-2/60">
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11.5px] font-semibold text-ink">
                      {loc.locationCode}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-ink">
                      <button
                        type="button"
                        onClick={() => navigate(`/locations/${loc.id}`)}
                        className="text-left hover:text-brand"
                      >
                        {loc.name}
                      </button>
                      {isMissingExpectedAsset(loc) ? (
                        <span className="ml-2 rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">
                          Missing Asset
                        </span>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className={cn('rounded-md px-2 py-0.5 text-[10.5px] font-semibold', LEVEL_BADGE[loc.level])}>
                        {loc.level}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-muted">{loc.locationType}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-muted">
                      {parent ? parent.locationCode : '—'}
                    </td>
                    <td className="max-w-[220px] truncate px-3 py-2.5 text-[11px] text-muted" title={pathStr}>
                      {pathStr}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-muted">{loc.department}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-muted">
                      {staffMap.get(loc.ownerId) ?? loc.ownerId}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10.5px] font-semibold',
                          loc.status === 'Active'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-500/15 text-slate-600',
                        )}
                      >
                        {loc.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => navigate(`/locations/${loc.id}`)}
                          title="View Details"
                          className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-3 hover:text-ink"
                        >
                          <Eye className="size-3.5" />
                        </button>
                        {editable ? (
                          <>
                            {loc.level !== 'Functional Location' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingNode(null)
                                  setDefaultParentId(loc.id)
                                  setModalOpen(true)
                                }}
                                title="Add Child Location"
                                className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-3 hover:text-ink"
                              >
                                <Plus className="size-3.5" />
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNode(loc)
                                setDefaultParentId(loc.parentId)
                                setModalOpen(true)
                              }}
                              title="Edit Location"
                              className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-3 hover:text-ink"
                            >
                              <Edit3 className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setToggleTarget(loc)}
                              title={loc.status === 'Active' ? 'Deactivate' : 'Reactivate'}
                              className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-3 hover:text-red-600"
                            >
                              <Power className="size-3.5" />
                            </button>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen ? (
        <LocationFormModal
          open={modalOpen}
          editingNode={editingNode}
          defaultParentId={defaultParentId}
          onClose={() => setModalOpen(false)}
        />
      ) : null}

      <ReauthModal
        open={Boolean(toggleTarget)}
        title={toggleTarget?.status === 'Active' ? 'Deactivate Location' : 'Reactivate Location'}
        description={`Confirm status change for ${toggleTarget?.locationCode ?? ''}. History is always preserved.`}
        onCancel={() => setToggleTarget(null)}
        onConfirm={handleConfirmToggle}
      />
    </div>
  )
}
