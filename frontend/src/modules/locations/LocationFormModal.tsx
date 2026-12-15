import { useMemo, useState } from 'react'
import { ChevronDown, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/auth-context'
import { useWorkspace } from '@/modules/shared/workspace-context'
import {
  LOCATION_LEVELS,
  LOCATION_TYPES,
  isValidParentForLevel,
  suggestLocationCode,
  useLocationStore,
  type Criticality,
  type LocationLevel,
  type LocationNode,
  type LocationType,
} from '@/store/locationStore'
import { ReauthModal } from './ReauthModal'

interface LocationFormModalProps {
  open: boolean
  editingNode?: LocationNode | null
  defaultParentId?: string | null
  onClose: () => void
}

export function LocationFormModal({
  open,
  editingNode,
  defaultParentId,
  onClose,
}: LocationFormModalProps) {
  const { locations, addLocation, updateLocation } = useLocationStore()
  const { state: workspace, update: updateWorkspace } = useWorkspace()
  const { profile } = useAuth()

  const departments = useMemo(
    () => workspace.core.filter((c) => c.type === 'department' && c.status === 'active'),
    [workspace.core],
  )
  const problemTemplates = workspace.problemTemplates
  const staffList = workspace.staff.filter((s) => s.status === 'active')

  const defaultLevel: LocationLevel = useMemo(() => {
    if (editingNode) return editingNode.level
    if (defaultParentId) {
      const parent = locations.find((l) => l.id === defaultParentId)
      if (parent?.level === 'Site') return 'Plant'
      if (parent?.level === 'Plant') return 'Area'
      if (parent?.level === 'Line') return 'Zone'
      if (parent?.level === 'Zone') return 'Area'
      if (parent?.level === 'Area') return 'Functional Location'
    }
    return 'Area'
  }, [editingNode, defaultParentId, locations])

  const [level, setLevel] = useState<LocationLevel>(defaultLevel)
  const [parentId, setParentId] = useState<string>(editingNode?.parentId ?? defaultParentId ?? '')
  const [locationCode, setLocationCode] = useState<string>(() => {
    if (editingNode) return editingNode.locationCode
    const parent = locations.find((l) => l.id === (defaultParentId ?? ''))
    return suggestLocationCode(parent?.locationCode, defaultLevel, locations.map((l) => l.locationCode))
  })
  const [name, setName] = useState(editingNode?.name ?? '')
  const [locationType, setLocationType] = useState<LocationType>(editingNode?.locationType ?? 'Production')
  const [department, setDepartment] = useState(
    editingNode?.department ?? departments[0]?.name ?? 'Production',
  )
  const [ownerId, setOwnerId] = useState(editingNode?.ownerId ?? staffList[0]?.id ?? '')
  const [criticality, setCriticality] = useState<Criticality>(editingNode?.criticality ?? 'Medium')
  const [isWrSelectableArea, setIsWrSelectableArea] = useState(
    editingNode?.isWrSelectableArea ?? (defaultLevel === 'Area' || defaultLevel === 'Functional Location'),
  )
  const [problemTemplateId, setProblemTemplateId] = useState(
    editingNode?.problemDescriptionTemplateId ?? '',
  )
  const [expectedAssetSlot, setExpectedAssetSlot] = useState(
    editingNode?.expectedAssetSlot ?? defaultLevel === 'Functional Location',
  )
  const [notes, setNotes] = useState(editingNode?.notes ?? '')
  const [error, setError] = useState('')
  const [reauthOpen, setReauthOpen] = useState(false)
  const [parentDropdownOpen, setParentDropdownOpen] = useState(false)
  const [parentSearch, setParentSearch] = useState('')

  const validParents = useMemo(
    () =>
      locations.filter(
        (loc) =>
          loc.status === 'Active' &&
          isValidParentForLevel(level, loc, editingNode?.id, locations),
      ),
    [locations, level, editingNode?.id],
  )

  const filteredParents = useMemo(() => {
    const q = parentSearch.trim().toLowerCase()
    if (!q) return validParents
    return validParents.filter(
      (p) =>
        p.locationCode.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.level.toLowerCase().includes(q),
    )
  }, [validParents, parentSearch])

  const selectedParent = validParents.find((p) => p.id === parentId)

  if (!open) return null

  function handleLevelChange(nextLevel: LocationLevel) {
    setLevel(nextLevel)
    const nextValid = locations.filter(
      (loc) =>
        loc.status === 'Active' &&
        isValidParentForLevel(nextLevel, loc, editingNode?.id, locations),
    )
    const nextParent = nextValid.find((p) => p.id === parentId) ?? nextValid[0]
    setParentId(nextParent?.id ?? '')
    if (!editingNode) {
      setLocationCode(
        suggestLocationCode(nextParent?.locationCode, nextLevel, locations.map((l) => l.locationCode)),
      )
      setExpectedAssetSlot(nextLevel === 'Functional Location')
      setIsWrSelectableArea(nextLevel === 'Area' || nextLevel === 'Functional Location')
    }
  }

  function handleParentChange(nextParentId: string) {
    setParentId(nextParentId)
    if (!editingNode) {
      const parent = locations.find((l) => l.id === nextParentId)
      setLocationCode(
        suggestLocationCode(parent?.locationCode, level, locations.map((l) => l.locationCode)),
      )
    }
  }

  function handleValidateAndPrompt(e: React.FormEvent) {
    e.preventDefault()
    const trimmedCode = locationCode.trim().toUpperCase()
    const trimmedName = name.trim()

    if (!trimmedCode || !trimmedName) {
      setError('Location Code and Name are required.')
      return
    }
    if (level !== 'Site' && !parentId) {
      setError(`A valid parent location is required for ${level}.`)
      return
    }
    const duplicate = locations.some(
      (loc) =>
        loc.status === 'Active' &&
        loc.id !== editingNode?.id &&
        loc.locationCode.toUpperCase() === trimmedCode,
    )
    if (duplicate) {
      setError(`Location Code "${trimmedCode}" already exists on an active location.`)
      return
    }
    setError('')
    setReauthOpen(true)
  }

  function handleConfirmed(reason: string) {
    const actorName = profile?.full_name ?? 'System User'
    const trimmedCode = locationCode.trim().toUpperCase()
    const trimmedName = name.trim()

    if (editingNode) {
      updateLocation(editingNode.id, {
        locationCode: trimmedCode,
        name: trimmedName,
        level,
        locationType,
        parentId: level === 'Site' ? null : parentId,
        department,
        ownerId,
        criticality,
        isWrSelectableArea,
        problemDescriptionTemplateId: problemTemplateId || undefined,
        expectedAssetSlot: level === 'Functional Location' ? expectedAssetSlot : false,
        lastUpdatedBy: actorName,
        notes: notes.trim(),
      })
      updateWorkspace(
        () => {},
        {
          module: 'Locations',
          entity: `${trimmedCode} · ${trimmedName}`,
          action: 'Updated',
          detail: reason,
        },
        {
          module: 'Locations',
          event: 'edit',
          reference: trimmedCode,
          detail: `${trimmedCode} · ${trimmedName} updated: ${reason}`,
          reason,
        },
      )
      toast.success(`Updated ${trimmedCode}`)
    } else {
      addLocation({
        locationCode: trimmedCode,
        name: trimmedName,
        level,
        locationType,
        parentId: level === 'Site' ? null : parentId,
        department,
        ownerId,
        status: 'Active',
        criticality,
        isWrSelectableArea,
        problemDescriptionTemplateId: problemTemplateId || undefined,
        expectedAssetSlot: level === 'Functional Location' ? expectedAssetSlot : false,
        operationalStatus: 'Available',
        openWrCount: 0,
        openWoCount: 0,
        overduePmCount: 0,
        activePtwCount: 0,
        downtimeHours30d: 0,
        lastUpdatedBy: actorName,
        notes: notes.trim(),
      })
      updateWorkspace(
        () => {},
        {
          module: 'Locations',
          entity: `${trimmedCode} · ${trimmedName}`,
          action: 'Created',
          detail: reason,
        },
        {
          module: 'Locations',
          event: 'create',
          reference: trimmedCode,
          detail: `${trimmedCode} · ${trimmedName} created (${level}): ${reason}`,
          reason,
        },
      )
      toast.success(`Created ${trimmedCode}`)
    }

    setReauthOpen(false)
    onClose()
  }

  return (
    <>
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
        <button
          type="button"
          aria-label="Close modal"
          onClick={onClose}
          className="absolute inset-0 bg-[#020617]/60 backdrop-blur-sm"
        />
        <form
          onSubmit={handleValidateAndPrompt}
          className="animate-pop relative max-h-[90vh] w-full max-w-[620px] overflow-y-auto rounded-[16px] border border-line bg-surface p-5 shadow-[var(--shadow-lg)]"
        >
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div>
              <h2 className="text-[16px] font-bold text-ink">
                {editingNode ? `Edit ${editingNode.locationCode}` : 'Add Location'}
              </h2>
              <p className="text-[11.5px] text-muted">
                ISO 14224 hierarchy — Area can attach to Plant, Line, or Zone
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="grid size-7 place-items-center rounded-lg text-faint hover:bg-surface-3 hover:text-ink"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Level</label>
              <select
                value={level}
                onChange={(e) => handleLevelChange(e.target.value as LocationLevel)}
                className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-2.5 text-[12.5px] text-ink outline-none focus:border-brand"
              >
                {LOCATION_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Parent Location</label>
              <button
                type="button"
                disabled={level === 'Site'}
                onClick={() => setParentDropdownOpen((o) => !o)}
                className="flex h-9 w-full items-center justify-between gap-2 rounded-[10px] border border-line bg-surface-2 px-2.5 text-left text-[12.5px] text-ink outline-none focus:border-brand disabled:opacity-50"
              >
                <span className="truncate">
                  {level === 'Site'
                    ? 'Root (No Parent)'
                    : selectedParent
                      ? `[${selectedParent.level}] ${selectedParent.locationCode} · ${selectedParent.name}`
                      : 'Select parent location…'}
                </span>
                <ChevronDown className="size-3.5 shrink-0 text-muted" />
              </button>

              {parentDropdownOpen && level !== 'Site' ? (
                <div className="absolute left-0 right-0 top-[62px] z-30 rounded-[12px] border border-line bg-surface p-2 shadow-[var(--shadow-lg)]">
                  <div className="relative mb-1.5">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
                    <input
                      value={parentSearch}
                      onChange={(e) => setParentSearch(e.target.value)}
                      placeholder="Search parent by code, name, or level…"
                      className="h-8 w-full rounded-[8px] border border-line bg-surface-2 pl-8 pr-2.5 text-[12px] text-ink outline-none focus:border-brand"
                      autoFocus
                    />
                  </div>
                  <div className="max-h-48 space-y-0.5 overflow-y-auto">
                    {filteredParents.length === 0 ? (
                      <p className="px-2 py-3 text-center text-[11.5px] text-muted">
                        No matching parent locations
                      </p>
                    ) : (
                      filteredParents.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            handleParentChange(p.id)
                            setParentDropdownOpen(false)
                            setParentSearch('')
                          }}
                          className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[12px] text-ink hover:bg-surface-3"
                        >
                          <span className="shrink-0 rounded bg-surface-3 px-1.5 py-0.5 text-[10px] font-semibold text-muted">
                            {p.level}
                          </span>
                          <span className="truncate font-medium">
                            {p.locationCode} · {p.name}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Location ID / Code</label>
              <input
                value={locationCode}
                onChange={(e) => setLocationCode(e.target.value)}
                placeholder="e.g. FL-OVN-03"
                className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-3 text-[12.5px] text-ink outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Location Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Cooling Tunnel Slot"
                className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-3 text-[12.5px] text-ink outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Location Type</label>
              <select
                value={locationType}
                onChange={(e) => setLocationType(e.target.value as LocationType)}
                className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-2.5 text-[12.5px] text-ink outline-none focus:border-brand"
              >
                {LOCATION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-2.5 text-[12.5px] text-ink outline-none focus:border-brand"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Location Owner</label>
              <select
                value={ownerId}
                onChange={(e) => setOwnerId(e.target.value)}
                className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-2.5 text-[12.5px] text-ink outline-none focus:border-brand"
              >
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.department})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Criticality</label>
              <select
                value={criticality}
                onChange={(e) => setCriticality(e.target.value as Criticality)}
                className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-2.5 text-[12.5px] text-ink outline-none focus:border-brand"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            {(level === 'Area' || level === 'Functional Location') && (
              <>
                <div className="flex items-center justify-between rounded-[10px] border border-line bg-surface-2 px-3 py-2 sm:col-span-2">
                  <div>
                    <p className="text-[12px] font-semibold text-ink">WR Selectable Area</p>
                    <p className="text-[11px] text-muted">
                      Allow operators to select this location when submitting Work Requests
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={isWrSelectableArea}
                    onChange={(e) => setIsWrSelectableArea(e.target.checked)}
                    className="size-4 accent-brand"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11.5px] font-semibold text-ink">
                    Linked Problem Description Area Template
                  </label>
                  <select
                    value={problemTemplateId}
                    onChange={(e) => setProblemTemplateId(e.target.value)}
                    className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-2.5 text-[12.5px] text-ink outline-none focus:border-brand"
                  >
                    <option value="">None linked</option>
                    {problemTemplates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name} ({tpl.problemIds.length} problems)
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {level === 'Functional Location' && (
              <div className="flex items-center justify-between rounded-[10px] border border-line bg-surface-2 px-3 py-2 sm:col-span-2">
                <div>
                  <p className="text-[12px] font-semibold text-ink">Expected Asset Slot</p>
                  <p className="text-[11px] text-muted">
                    {editingNode?.installedAssetId
                      ? `Installed: ${editingNode.installedAssetId} · ${editingNode.installedAssetName}`
                      : 'Flag if this active slot has no installed asset'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={expectedAssetSlot}
                  onChange={(e) => setExpectedAssetSlot(e.target.checked)}
                  className="size-4 accent-brand"
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional operational or safety notes…"
                className="w-full rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-[12.5px] text-ink outline-none focus:border-brand"
              />
            </div>
          </div>

          {error ? <p className="mt-3 text-[12px] font-medium text-red-600">{error}</p> : null}

          <div className="mt-5 flex justify-end gap-2 border-t border-line pt-3">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-[10px] border border-line px-3.5 text-[12.5px] font-semibold text-muted hover:bg-surface-3 hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 rounded-[10px] bg-brand px-4 text-[12.5px] font-semibold text-white shadow-sm hover:opacity-95"
            >
              {editingNode ? 'Save Changes' : 'Create Location'}
            </button>
          </div>
        </form>
      </div>

      <ReauthModal
        open={reauthOpen}
        title={editingNode ? 'Confirm Location Update' : 'Confirm New Location'}
        description={`Re-authenticate to ${editingNode ? 'update' : 'create'} ${locationCode.toUpperCase()}.`}
        onCancel={() => setReauthOpen(false)}
        onConfirm={handleConfirmed}
      />
    </>
  )
}
