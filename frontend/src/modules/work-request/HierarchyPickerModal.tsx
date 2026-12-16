import { useMemo, useState } from 'react'
import { ChevronRight, FolderTree, MapPin, Search, Wrench } from 'lucide-react'
import { Modal } from '@/modules/shared/kit'
import { useLocationStore } from '@/store/locationStore'
import { useAssetStore } from '@/store/assetStore'

export interface HierarchySelection {
  siteCode: string
  locationId: string
  locationPath: string
  assetId: string | null
  assetLabel: string | null
}

export function HierarchyPickerModal({
  mode,
  onSelect,
  onClose,
}: {
  mode: 'location' | 'asset'
  onSelect: (selection: HierarchySelection) => void
  onClose: () => void
}) {
  const { locations } = useLocationStore()
  const { assets } = useAssetStore()
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  const locationMap = useMemo(
    () => new Map(locations.map((l) => [l.id, l])),
    [locations],
  )

  function getTrail(locationId: string) {
    const trail: typeof locations = []
    let cur = locationMap.get(locationId)
    while (cur) {
      trail.unshift(cur)
      cur = cur.parentId ? locationMap.get(cur.parentId) : undefined
    }
    return trail
  }

  function buildPath(locationId: string): string {
    const trail = getTrail(locationId)
    if (trail.length > 0) return trail.map((n) => n.name).join(' > ')
    return locationMap.get(locationId)?.name ?? locationId
  }

  function resolveSiteCode(locationId: string): string {
    const trail = getTrail(locationId)
    const root = trail[0] ?? locationMap.get(locationId)
    return root?.locationCode ?? 'SITE1'
  }

  const q = query.trim().toLowerCase()

  const filteredLocations = useMemo(() => {
    if (!q) return locations
    return locations.filter(
      (loc) =>
        loc.name.toLowerCase().includes(q) ||
        loc.locationCode.toLowerCase().includes(q) ||
        loc.level.toLowerCase().includes(q),
    )
  }, [locations, q])

  const filteredAssets = useMemo(() => {
    if (!q) return assets
    return assets.filter(
      (ast) =>
        ast.name.toLowerCase().includes(q) ||
        ast.id.toLowerCase().includes(q) ||
        (ast.locationId && buildPath(ast.locationId).toLowerCase().includes(q)),
    )
  }, [assets, q])

  const childrenByParent = useMemo(() => {
    const map = new Map<string | null, typeof locations>()
    for (const loc of locations) {
      const key = loc.parentId ?? null
      const list = map.get(key) ?? []
      list.push(loc)
      map.set(key, list)
    }
    return map
  }, [locations])

  function renderTree(parentId: string | null, depth = 0) {
    const nodes = childrenByParent.get(parentId) ?? []
    return nodes.map((node) => {
      const kids = childrenByParent.get(node.id) ?? []
      const nodeAssets = mode === 'asset' ? assets.filter((a) => a.locationId === node.id) : []
      const hasChildren = kids.length > 0 || nodeAssets.length > 0
      const isOpen = expanded[node.id] ?? depth < 1

      return (
        <div key={node.id}>
          <div
            className="flex items-center gap-1.5 rounded-[7px] px-2 py-1.5 text-[12.5px] hover:bg-surface-2"
            style={{ paddingLeft: `${depth * 16 + 8}px` }}
          >
            {hasChildren ? (
              <button
                type="button"
                onClick={() => setExpanded((prev) => ({ ...prev, [node.id]: !isOpen }))}
                className="grid size-5 shrink-0 place-items-center rounded text-muted hover:text-ink"
                aria-label="Toggle children"
              >
                <ChevronRight className={`size-3.5 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
              </button>
            ) : (
              <span className="inline-block size-5 shrink-0" />
            )}

            <MapPin className="size-3.5 shrink-0 text-brand" />
            <button
              type="button"
              onClick={() => {
                if (mode === 'location') {
                  onSelect({
                    siteCode: resolveSiteCode(node.id),
                    locationId: node.id,
                    locationPath: buildPath(node.id),
                    assetId: null,
                    assetLabel: null,
                  })
                  onClose()
                } else {
                  setExpanded((prev) => ({ ...prev, [node.id]: !isOpen }))
                }
              }}
              className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
              title={`${node.locationCode} · ${node.name} (${node.level})`}
            >
              <span className="truncate font-medium text-ink">
                {node.name}
              </span>
              <span className="shrink-0 rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted">
                {node.level}
              </span>
            </button>
          </div>

          {isOpen ? (
            <>
              {renderTree(node.id, depth + 1)}
              {nodeAssets.map((ast) => (
                <button
                  key={ast.id}
                  type="button"
                  onClick={() => {
                    onSelect({
                      siteCode: resolveSiteCode(node.id),
                      locationId: node.id,
                      locationPath: buildPath(node.id),
                      assetId: ast.id,
                      assetLabel: `${ast.id} · ${ast.name}`,
                    })
                    onClose()
                  }}
                  style={{ paddingLeft: `${(depth + 1) * 16 + 28}px` }}
                  className="flex w-full items-center gap-2 rounded-[7px] py-1.5 pr-2 text-left text-[12px] text-ink hover:bg-brand-soft/60"
                  title={`${ast.id} · ${ast.name}`}
                >
                  <Wrench className="size-3.5 shrink-0 text-emerald-600" />
                  <span className="truncate font-medium">{ast.id} · {ast.name}</span>
                </button>
              ))}
            </>
          ) : null}
        </div>
      )
    })
  }

  return (
    <Modal
      title={mode === 'asset' ? 'Select Asset from Hierarchy' : 'Select Location from Hierarchy'}
      sub={
        mode === 'asset'
          ? 'Selecting an asset automatically populates its parent location hierarchy.'
          : 'Select any site, plant, line, zone, area, or functional location.'
      }
      icon={<FolderTree className="size-4" />}
      onClose={onClose}
      wide
    >
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={mode === 'asset' ? 'Search asset code, name, or location…' : 'Search location code, name, or type…'}
            autoFocus
            className="h-9 w-full rounded-[9px] border border-line bg-surface pl-9 pr-3 text-[12.5px] text-ink placeholder:text-faint focus:border-brand focus:outline-none"
          />
        </div>

        <div className="max-h-[360px] overflow-y-auto rounded-[10px] border border-line bg-surface p-2">
          {q ? (
            mode === 'asset' ? (
              filteredAssets.length === 0 ? (
                <div className="p-4 text-center text-[12.5px] text-muted">No matching assets found.</div>
              ) : (
                filteredAssets.map((ast) => (
                  <button
                    key={ast.id}
                    type="button"
                    onClick={() => {
                      const locId = ast.locationId ?? ''
                      onSelect({
                        siteCode: resolveSiteCode(locId),
                        locationId: locId,
                        locationPath: buildPath(locId),
                        assetId: ast.id,
                        assetLabel: `${ast.id} · ${ast.name}`,
                      })
                      onClose()
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-[8px] px-3 py-2 text-left hover:bg-surface-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] font-semibold text-ink">
                        {ast.id} · {ast.name}
                      </div>
                      <div className="truncate text-[11px] text-muted">{buildPath(ast.locationId ?? '')}</div>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-brand">Select</span>
                  </button>
                ))
              )
            ) : filteredLocations.length === 0 ? (
              <div className="p-4 text-center text-[12.5px] text-muted">No matching locations found.</div>
            ) : (
              filteredLocations.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => {
                    onSelect({
                      siteCode: resolveSiteCode(loc.id),
                      locationId: loc.id,
                      locationPath: buildPath(loc.id),
                      assetId: null,
                      assetLabel: null,
                    })
                    onClose()
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-[8px] px-3 py-2 text-left hover:bg-surface-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-semibold text-ink">
                      {loc.locationCode} · {loc.name}
                    </div>
                    <div className="truncate text-[11px] text-muted">{buildPath(loc.id)}</div>
                  </div>
                  <span className="shrink-0 rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted">
                    {loc.level}
                  </span>
                </button>
              ))
            )
          ) : (
            renderTree(null, 0)
          )}
        </div>
      </div>
    </Modal>
  )
}
