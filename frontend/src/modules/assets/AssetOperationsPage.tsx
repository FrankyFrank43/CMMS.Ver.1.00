import { useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  Clock,
  MapPin,
  Pencil,
  Plus,
  QrCode,
  Save,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/auth-context'
import { useWorkspace } from '@/modules/shared/workspace-context'
import { ROLE_BY_KEY, SELF_STAFF_ID } from '@/modules/shared/workspace-data'
import { ReauthModal } from '@/modules/locations/ReauthModal'
import {
  useAssetStore,
  type Asset,
  type AssetOperation,
  type OperationApprover,
  type OperationStatus,
  type OperationType,
} from '@/store/assetStore'
import { getLocationPathString, useLocationStore, type LocationNode } from '@/store/locationStore'
import { useNotifications } from '@/store/notificationStore'
import { cn } from '@/lib/utils'
import { canApproveAssetOps, canEditAssets } from './AssetsLayout'

interface WorkspaceRow {
  assetId: string
  assetCode: string
  assetName: string
  toLocationId: string
  toSectionId: string
  resultingStatus: string
  possession: string
  status: string
  notes: string
  /** Set when the row was loaded from a saved draft, so Save/Submit updates it. */
  draftOpId?: string
}

/**
 * Active Zone/Area nodes that sit underneath the chosen destination location.
 * Functional locations are asset slots, not sections, so they are excluded.
 */
function getActiveSectionsUnder(locationId: string, locations: LocationNode[]): LocationNode[] {
  if (!locationId) return []
  const childrenByParent = new Map<string, LocationNode[]>()
  for (const node of locations) {
    const key = node.parentId ?? '__root__'
    const list = childrenByParent.get(key)
    if (list) list.push(node)
    else childrenByParent.set(key, [node])
  }

  const sections: LocationNode[] = []
  const visit = (parentId: string) => {
    for (const child of childrenByParent.get(parentId) ?? []) {
      if (child.status !== 'Active') continue
      if (child.level === 'Zone' || child.level === 'Area') sections.push(child)
      visit(child.id)
    }
  }
  visit(locationId)
  return sections.sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * Nearest Zone/Area ancestor of a location — used as the "current section"
 * when disposing an asset, where no destination needs to be chosen.
 */
function getSectionForLocation(
  locationId: string,
  locations: LocationNode[],
): LocationNode | undefined {
  const byId = new Map(locations.map((l) => [l.id, l]))
  let current = byId.get(locationId)
  while (current) {
    if (current.level === 'Zone' || current.level === 'Area') return current
    current = current.parentId ? byId.get(current.parentId) : undefined
  }
  return undefined
}

/** Post-operation status defaults per operation type. */
function defaultResultStatus(type: OperationType | ''): string {
  if (type === 'Dispose') return 'Dispose'
  return 'Active'
}

/** Compact audit timestamp used in the operation detail view. */
function formatStamp(value?: string) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function durationBetween(start?: string, end?: string) {
  if (!start || !end) return null
  const ms = new Date(end).getTime() - new Date(start).getTime()
  if (!Number.isFinite(ms) || ms < 0) return null
  const minutes = Math.round(ms / 60000)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  if (days > 0) return `${days}d ${hours % 24}h`
  if (hours > 0) return `${hours}h ${minutes % 60}m`
  return `${minutes}m`
}

function formatDay(value?: string) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function operationStatusClass(status: OperationStatus) {
  return cn(
    'rounded-full px-2 py-0.5 text-[10.5px] font-semibold',
    status === 'Draft'
      ? 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
      : status === 'Completed'
        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
        : status === 'Rejected'
          ? 'bg-red-500/15 text-red-600'
          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  )
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-2 py-0.5">
      <dt className="w-[86px] shrink-0 text-[10px] font-semibold uppercase tracking-wide text-faint">
        {label}
      </dt>
      <dd className="min-w-0 flex-1 break-words text-[11.5px] text-ink">{children}</dd>
    </div>
  )
}

export function AssetOperationsPage() {
  const {
    assets,
    operations,
    assetStatuses,
    addOperations,
    updateOperation,
    decideOperationStep,
  } = useAssetStore()
  const { locations } = useLocationStore()
  const { state: workspace, update: updateWorkspace } = useWorkspace()
  const { profile } = useAuth()
  const { pushNotification } = useNotifications()

  const editable = canEditAssets(profile?.role)
  const approvable = canApproveAssetOps(profile?.role)

  const [newOpen, setNewOpen] = useState(false)
  const [reviewOp, setReviewOp] = useState<AssetOperation | null>(null)
  const [reauthAction, setReauthAction] = useState<{
    op: AssetOperation
    kind: 'approve' | 'reject'
  } | null>(null)

  // Image 2: Step 1 Create Form State
  const [opType, setOpType] = useState<OperationType | ''>('')
  const [opLocationId, setOpLocationId] = useState('')
  const [opSection, setOpSection] = useState('')
  const [opTitle, setOpTitle] = useState('')
  const [opRemarks, setOpRemarks] = useState('')
  const [locDropdownOpen, setLocDropdownOpen] = useState(false)
  const [locSearch, setLocSearch] = useState('')
  const [secDropdownOpen, setSecDropdownOpen] = useState(false)
  const [secSearch, setSecSearch] = useState('')

  // Image 3: Step 2 Operation Workspace State
  const [workspaceOpen, setWorkspaceOpen] = useState(false)
  const [wsRows, setWsRows] = useState<WorkspaceRow[]>([])
  const [wsSearch, setWsSearch] = useState('')
  const [createdAtLabel, setCreatedAtLabel] = useState(() => new Date().toLocaleString())

  const autoApprovers: OperationApprover[] = useMemo(() => {
    const requester =
      workspace.staff.find((s) => s.id === SELF_STAFF_ID) ?? workspace.staff[0]
    const chain: OperationApprover[] = []
    let cursorId = requester?.reportingTo
    const visited = new Set<string>()
    let step = 1
    while (cursorId && !visited.has(cursorId) && step <= 3) {
      visited.add(cursorId)
      const mgr = workspace.staff.find((s) => s.id === cursorId)
      if (!mgr) break
      chain.push({
        stepOrder: step++,
        staffId: mgr.id,
        staffName: mgr.name,
        role: ROLE_BY_KEY[mgr.role]?.name ?? mgr.role,
        status: 'Pending',
      })
      cursorId = mgr.reportingTo
    }
    if (chain.length === 0 && workspace.staff[0]) {
      const fallback = workspace.staff[0]
      chain.push({
        stepOrder: 1,
        staffId: fallback.id,
        staffName: fallback.name,
        role: ROLE_BY_KEY[fallback.role]?.name ?? fallback.role,
        status: 'Pending',
      })
    }
    return chain
  }, [workspace.staff])

  function handleSaveStep1(e: React.FormEvent) {
    e.preventDefault()
    if (!opType || !opTitle.trim()) {
      toast.error('Please choose a Type and enter a Title.')
      return
    }
    setNewOpen(false)
    setWorkspaceOpen(true)
  }

  function resetWorkspaceState() {
    setWsRows([])
    setWsSearch('')
    setOpType('')
    setOpTitle('')
    setOpRemarks('')
    setOpLocationId('')
    setOpSection('')
    setLocDropdownOpen(false)
    setLocSearch('')
    setSecDropdownOpen(false)
    setSecSearch('')
    setCreatedAtLabel(new Date().toLocaleString())
  }

  function handleOpenNewOperation() {
    resetWorkspaceState()
    setNewOpen(true)
  }

  function handleCloseWorkspace() {
    resetWorkspaceState()
    setWorkspaceOpen(false)
  }

  function buildOperationPayload(
    row: WorkspaceRow,
    target: Asset,
    status: OperationStatus,
    approvers: OperationApprover[],
  ): Omit<AssetOperation, 'id' | 'operationNo' | 'createdAt'> {
    if (!opType) throw new Error('Operation type is required')
    const isDispose = opType === 'Dispose'
    const section = isDispose
      ? getSectionForLocation(target.locationId, locations)
      : locations.find((l) => l.id === row.toSectionId)
    const toLocationId = isDispose ? target.locationId : row.toLocationId
    return {
      type: opType,
      title: opTitle,
      remarks: opRemarks,
      notes: row.notes,
      assetId: target.id,
      assetName: target.name,
      fromLocationId: target.locationId,
      fromLocationPath: target.locationPath,
      toLocationId,
      toLocationPath: isDispose
        ? target.locationPath
        : getLocationPathString(toLocationId, locations),
      toSectionId: section?.id,
      toSectionName: section?.name,
      resultingAssetStatus: row.resultingStatus,
      requestedDate: new Date().toISOString().slice(0, 10),
      effectiveDate: new Date().toISOString().slice(0, 10),
      reason: `${opTitle}${row.notes ? ` — ${row.notes}` : opRemarks ? ` — ${opRemarks}` : ''}`,
      requestedById: SELF_STAFF_ID,
      requestedByName: profile?.full_name ?? 'System User',
      approvalMode: 'Auto (Staff Hierarchy)',
      approvers,
      status,
    }
  }

  function handleAddAssetToWorkspace(assetId: string) {
    const asset = assets.find((a) => a.id === assetId)
    if (!asset) return
    if (wsRows.some((r) => r.assetId === asset.id)) {
      toast.info(`${asset.assetId} is already in the listing.`)
      return
    }
    const currentSection = getSectionForLocation(asset.locationId, locations)
    setWsRows((prev) => [
      ...prev,
      {
        assetId: asset.id,
        assetCode: asset.assetId,
        assetName: asset.name,
        toLocationId:
          opType === 'Dispose' ? asset.locationId : opLocationId || locations[0]?.id || '',
        toSectionId: opType === 'Dispose' ? (currentSection?.id ?? '') : '',
        resultingStatus: defaultResultStatus(opType),
        possession: workspace.staff[0]?.name ?? 'Unassigned',
        status: 'ACTIVE',
        notes: '',
      },
    ])
  }

  function handleResumeDraft(op: AssetOperation) {
    const asset = assets.find((a) => a.id === op.assetId)
    if (!asset) {
      toast.error('The asset for this draft no longer exists.')
      return
    }
    resetWorkspaceState()
    setReviewOp(null)
    setNewOpen(false)
    setOpType(op.type)
    setOpTitle(op.title ?? op.reason)
    setOpRemarks(op.remarks ?? '')
    setOpLocationId(op.fromLocationId ?? asset.locationId)
    setOpSection(op.toSectionName ?? '')
    setCreatedAtLabel(new Date(op.createdAt).toLocaleString())
    setWsRows([
      {
        assetId: asset.id,
        assetCode: asset.assetId,
        assetName: asset.name,
        toLocationId: op.toLocationId ?? asset.locationId,
        toSectionId: op.toSectionId ?? '',
        resultingStatus: op.resultingAssetStatus ?? defaultResultStatus(op.type),
        possession: workspace.staff[0]?.name ?? 'Unassigned',
        status: 'ACTIVE',
        notes: op.notes ?? '',
        draftOpId: op.id,
      },
    ])
    setWorkspaceOpen(true)
  }

  function handleSaveDraft() {
    if (!opType || !opTitle.trim()) {
      toast.error('Choose a Type and enter a Title before saving.')
      return
    }
    if (wsRows.length === 0) {
      toast.error('Add at least one asset to save this draft.')
      return
    }
    let saved = 0
    const newPayloads: Array<Omit<AssetOperation, 'id' | 'operationNo' | 'createdAt'>> = []
    for (const row of wsRows) {
      const target = assets.find((a) => a.id === row.assetId)
      if (!target) continue
      const payload = buildOperationPayload(row, target, 'Draft', [])
      if (row.draftOpId) updateOperation(row.draftOpId, payload)
      else newPayloads.push(payload)
      saved += 1
    }
    addOperations(newPayloads)
    toast.success(`Saved ${saved} draft operation${saved === 1 ? '' : 's'} — continue any time.`)
    handleCloseWorkspace()
  }

  function handleSubmitWorkspace() {
    if (!opType || wsRows.length === 0) {
      toast.error('Add at least one asset to submit the operation.')
      return
    }
    if (opType === 'Transfer' || opType === 'Swap') {
      const missingSection = wsRows.filter((row) => {
        const options = getActiveSectionsUnder(row.toLocationId, locations)
        return options.length > 0 && !options.some((s) => s.id === row.toSectionId)
      })
      if (missingSection.length > 0) {
        toast.error(
          `Select a valid To Section for ${missingSection.length} asset(s) in the listing.`,
        )
        return
      }
    }
    let submitted = 0
    const newPayloads: Array<Omit<AssetOperation, 'id' | 'operationNo' | 'createdAt'>> = []
    const newAssetNames: string[] = []
    for (const row of wsRows) {
      const target = assets.find((a) => a.id === row.assetId)
      if (!target) continue
      const payload = buildOperationPayload(row, target, 'Pending Approval', autoApprovers)
      if (row.draftOpId) {
        const operationNo = operations.find((o) => o.id === row.draftOpId)?.operationNo ?? 'Operation'
        updateOperation(row.draftOpId, payload)
        pushNotification({
          title: `New ${opType} Operation`,
          message: `${operationNo} for ${target.name} submitted for approval.`,
          tone: 'info',
          link: '/assets/operations',
        })
      } else {
        newPayloads.push(payload)
        newAssetNames.push(target.name)
      }
      submitted += 1
    }
    const created = addOperations(newPayloads)
    created.forEach((op, index) =>
      pushNotification({
        title: `New ${op.type} Operation`,
        message: `${op.operationNo} for ${newAssetNames[index]} submitted for approval.`,
        tone: 'info',
        link: '/assets/operations',
      }),
    )
    toast.success(`Submitted ${submitted} ${opType} operation${submitted === 1 ? '' : 's'}`)
    handleCloseWorkspace()
  }

  function handleConfirmedReauth(reauthReason: string) {
    if (!reauthAction) return
    const { op, kind } = reauthAction
    const actorName = profile?.full_name ?? 'System User'
    const pendingStep = op.approvers.find((a) => a.status === 'Pending')
    if (!pendingStep) {
      setReauthAction(null)
      setReviewOp(null)
      return
    }

    const nextStatus = decideOperationStep(
      op.id,
      pendingStep.stepOrder,
      kind === 'approve' ? 'Approved' : 'Rejected',
      reauthReason,
      actorName,
    )
    const executed = nextStatus === 'Completed'

    if (executed) {
      updateWorkspace(
        () => {},
        {
          module: 'Assets',
          entity: `${op.operationNo} · ${op.assetName}`,
          action: op.type,
          detail: reauthReason,
        },
        {
          module: 'Master Data',
          event: 'edit',
          reference: op.operationNo,
          detail: `Approved and executed ${op.type} for ${op.assetName}: ${reauthReason}`,
          reason: reauthReason,
        },
      )
    }

    pushNotification({
      title: `${op.operationNo} ${executed ? 'Approved & Executed' : kind === 'approve' ? 'Approved' : 'Rejected'}`,
      message: executed
        ? `${op.type} for ${op.assetName} was approved by ${actorName} and synced with the Location Registry.`
        : `${op.type} for ${op.assetName} was ${kind === 'approve' ? 'approved' : 'rejected'} by ${actorName}.`,
      tone: kind === 'approve' ? 'success' : 'warning',
      link: '/assets/operations',
    })
    toast.success(
      executed
        ? `${op.operationNo} approved, executed & Location Registry synced`
        : `${op.operationNo} ${kind === 'approve' ? 'approved' : 'rejected'}`,
    )

    setReauthAction(null)
    setReviewOp(null)
  }

  const pendingCount = operations.filter((o) => o.status === 'Pending Approval').length
  const draftCount = operations.filter((o) => o.status === 'Draft').length

  const reviewAsset = reviewOp ? assets.find((a) => a.id === reviewOp.assetId) : undefined
  const reviewFinalStatus = reviewOp
    ? (reviewOp.resultingAssetStatus ??
      (reviewOp.status === 'Completed' && reviewAsset
        ? reviewAsset.status
        : defaultResultStatus(reviewOp.type)))
    : ''
  const reviewLastDecisionAt = reviewOp?.approvers
    .filter((ap) => ap.decidedAt)
    .sort((a, b) => new Date(a.decidedAt!).getTime() - new Date(b.decidedAt!).getTime())
    .at(-1)?.decidedAt
  const reviewCompletedAt =
    reviewOp?.completedAt ?? (reviewOp?.status === 'Completed' ? reviewLastDecisionAt : undefined)
  const reviewDuration =
    reviewOp && reviewCompletedAt ? durationBetween(reviewOp.createdAt, reviewCompletedAt) : null
  const reviewExecutedBy =
    reviewOp?.executedByName ??
    reviewOp?.approvers.find((ap) => ap.status === 'Approved')?.staffName ??
    'System'

  if (workspaceOpen) {
    const isDispose = opType === 'Dispose'
    const locName = locations.find((l) => l.id === opLocationId)?.name || 'No location'
    const filteredRows = wsRows.filter(
      (r) =>
        !wsSearch.trim() ||
        r.assetName.toLowerCase().includes(wsSearch.toLowerCase()) ||
        r.assetCode.toLowerCase().includes(wsSearch.toLowerCase()),
    )

    return (
      <div className="space-y-4">
        <div className="grid gap-4 rounded-[14px] border border-line bg-surface p-5 lg:grid-cols-2">
          {/* Top Left: OPERATION DETAILS & AUDIT TRAIL */}
          <div className="space-y-4">
            <div>
              <h2 className="text-[12px] font-bold uppercase tracking-[0.06em] text-muted">
                Operation Details
              </h2>
              <div className="mt-2 divide-y divide-line text-[12.5px]">
                <div className="flex py-1.5">
                  <span className="w-28 shrink-0 text-muted">Title</span>
                  <span className="font-semibold text-ink">: {opTitle}</span>
                </div>
                <div className="flex py-1.5">
                  <span className="w-28 shrink-0 text-muted">Location</span>
                  <span className="text-ink">: {locName}</span>
                </div>
                <div className="flex py-1.5">
                  <span className="w-28 shrink-0 text-muted">Section</span>
                  <span className="text-ink">: {opSection || 'No section'}</span>
                </div>
                <div className="flex py-1.5">
                  <span className="w-28 shrink-0 text-muted">Remarks</span>
                  <span className="text-ink">: {opRemarks || 'No remarks'}</span>
                </div>
              </div>
            </div>

            <div className="border-t border-line pt-3">
              <h3 className="text-[12px] font-bold uppercase tracking-[0.06em] text-muted">
                Audit Trail
              </h3>
              <p className="mt-1.5 text-[12px] text-ink">
                Created By: <b>{profile?.full_name ?? 'System User'}</b> ·{' '}
                {createdAtLabel}
              </p>
            </div>
          </div>

          {/* Top Right: ADD ASSETS */}
          <div className="space-y-3">
            <h2 className="text-[12px] font-bold uppercase tracking-[0.06em] text-muted">
              Add Assets
            </h2>
            <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-line bg-surface-2 p-5 text-center">
              <QrCode className="size-8 text-muted" />
              <p className="mt-1.5 text-[12px] text-muted">
                Scan asset QR code or select from list
              </p>
              <button
                type="button"
                onClick={() => toast.info('QR Scanner ready — select an asset below for demo')}
                className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-brand px-3.5 text-[12px] font-semibold text-white"
              >
                <Camera className="size-3.5" />
                Start Scanner
              </button>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-muted">
                Or search asset manually
              </label>
              <select
                value=""
                onChange={(e) => handleAddAssetToWorkspace(e.target.value)}
                className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-3 text-[12.5px] text-ink outline-none"
              >
                <option value="">Select Assets…</option>
                {assets
                  .filter((a) => a.status !== 'Dispose')
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.assetId} · {a.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>
        </div>

        {/* Bottom: ASSET LISTING */}
        <div className="rounded-[14px] border border-line bg-surface p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[12.5px] font-bold uppercase tracking-[0.06em] text-ink">
              Asset Listing ({filteredRows.length})
            </h2>
            <div className="relative w-56">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
              <input
                value={wsSearch}
                onChange={(e) => setWsSearch(e.target.value)}
                placeholder="Search…"
                className="h-8 w-full rounded-[9px] border border-line bg-surface-2 pl-8 pr-3 text-[12px] text-ink outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[12px]">
              <thead>
                <tr className="bg-brand text-[11px] font-semibold text-white">
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Asset</th>
                  <th className="px-3 py-2">{isDispose ? 'Current Location' : 'To Location'}</th>
                  <th className="px-3 py-2">{isDispose ? 'Current Section' : 'To Section'}</th>
                  <th className="px-3 py-2">Asset Status</th>
                  <th className="px-3 py-2">Possession</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Notes</th>
                  <th className="px-3 py-2 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-6 text-center text-muted">
                      No assets added yet. Use the selector above to add assets.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row, idx) => {
                    const sectionOptions = getActiveSectionsUnder(row.toLocationId, locations)
                    const rowAsset = assets.find((a) => a.id === row.assetId)
                    const currentSection = isDispose
                      ? getSectionForLocation(rowAsset?.locationId ?? '', locations)
                      : undefined
                    return (
                      <tr key={row.assetId}>
                        <td className="px-3 py-2">{idx + 1}</td>
                        <td className="px-3 py-2">
                          <p className="font-semibold text-brand">{row.assetName}</p>
                          <p className="font-mono text-[10.5px] text-muted">{row.assetCode}</p>
                        </td>
                        <td className="px-3 py-2">
                          {isDispose ? (
                            <p
                              title={rowAsset?.locationPath}
                              className="max-w-[240px] truncate text-[11.5px] text-muted"
                            >
                              {rowAsset?.locationPath ?? '—'}
                            </p>
                          ) : (
                            <select
                              value={row.toLocationId}
                              onChange={(e) =>
                                setWsRows((prev) =>
                                  prev.map((r) =>
                                    r.assetId === row.assetId
                                      ? { ...r, toLocationId: e.target.value, toSectionId: '' }
                                      : r,
                                  ),
                                )
                              }
                              className="h-8 w-56 max-w-[240px] rounded-md border border-line bg-surface-2 px-2 text-[11.5px]"
                            >
                              {locations.map((l) => (
                                <option key={l.id} value={l.id}>
                                  {l.locationCode} · {l.name}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {isDispose ? (
                            <span className="text-[11.5px] text-muted">
                              {currentSection?.name ?? 'No section'}
                            </span>
                          ) : (
                            <select
                              value={row.toSectionId}
                              onChange={(e) =>
                                setWsRows((prev) =>
                                  prev.map((r) =>
                                    r.assetId === row.assetId
                                      ? { ...r, toSectionId: e.target.value }
                                      : r,
                                  ),
                                )
                              }
                              disabled={sectionOptions.length === 0}
                              title={
                                sectionOptions.find((s) => s.id === row.toSectionId)?.name ??
                                (sectionOptions.length
                                  ? 'Select an active section under this location'
                                  : 'No active sections under this location')
                              }
                              className="h-8 w-44 rounded-md border border-line bg-surface-2 px-2 text-[11.5px] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <option value="">
                                {sectionOptions.length ? 'Select section…' : 'No active sections'}
                              </option>
                              {sectionOptions.map((section) => (
                                <option key={section.id} value={section.id}>
                                  {section.name} ({section.level})
                                </option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <select
                            value={row.resultingStatus}
                            onChange={(e) =>
                              setWsRows((prev) =>
                                prev.map((r) =>
                                  r.assetId === row.assetId
                                    ? { ...r, resultingStatus: e.target.value }
                                    : r,
                                ),
                              )
                            }
                            title="Asset status applied when the operation is approved"
                            className="h-8 w-32 rounded-md border border-line bg-surface-2 px-2 text-[11.5px]"
                          >
                            {assetStatuses
                              .filter((s) => s.active || s.name === row.resultingStatus)
                              .map((s) => (
                                <option key={s.id} value={s.name}>
                                  {s.name}
                                </option>
                              ))}
                          </select>
                        </td>
                        <td className="px-3 py-2 text-muted">{row.possession}</td>
                        <td className="px-3 py-2">
                          <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                            {row.status}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <input
                            value={row.notes}
                            onChange={(e) =>
                              setWsRows((prev) =>
                                prev.map((r) =>
                                  r.assetId === row.assetId ? { ...r, notes: e.target.value } : r,
                                ),
                              )
                            }
                            placeholder="Notes…"
                            className="h-8 w-36 rounded-md border border-line bg-surface-2 px-2 text-[11.5px]"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setWsRows((prev) => prev.filter((r) => r.assetId !== row.assetId))
                            }
                            className="grid size-7 place-items-center rounded-md text-red-600 hover:bg-red-500/10"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={handleCloseWorkspace}
              className="h-9 rounded-[10px] border border-line px-4 text-[12.5px] font-semibold text-muted"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleSaveDraft}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-brand/40 px-4 text-[12.5px] font-semibold text-brand hover:bg-brand/10"
            >
              <Save className="size-3.5" />
              Save Draft
            </button>
            <button
              type="button"
              onClick={handleSubmitWorkspace}
              className="h-9 rounded-[10px] bg-brand px-4 text-[12.5px] font-semibold text-white"
            >
              Submit Operation
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-line bg-surface p-3">
        <div className="flex flex-wrap gap-3 text-[12px]">
          <span className="rounded-lg bg-slate-500/15 px-2.5 py-1 font-semibold text-slate-600 dark:text-slate-300">
            {draftCount} Draft
          </span>
          <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 font-semibold text-amber-700 dark:text-amber-300">
            {pendingCount} Pending Approval
          </span>
          <span className="rounded-lg bg-surface-2 px-2.5 py-1 font-semibold text-muted">
            {operations.length} Total Operations
          </span>
        </div>

        {editable ? (
          <button
            type="button"
            onClick={handleOpenNewOperation}
            className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-brand px-3 text-[12px] font-semibold text-white shadow-sm hover:opacity-95"
          >
            <Plus className="size-3.5" />
            New Asset Operation
          </button>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-[14px] border border-line bg-surface">
        <table className="w-full border-collapse text-left text-[12px]">
          <thead>
            <tr className="border-b border-line bg-surface-2 text-[11px] font-semibold text-muted">
              <th className="px-3 py-2.5">Operation No.</th>
              <th className="px-3 py-2.5">Type</th>
              <th className="px-3 py-2.5">Asset</th>
              <th className="px-3 py-2.5">From → To</th>
              <th className="px-3 py-2.5">Requested By</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {operations.map((op) => (
              <tr key={op.id} className="hover:bg-surface-2/60">
                <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11.5px] font-semibold text-brand">
                  {op.operationNo}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-ink">{op.type}</td>
                <td className="px-3 py-2.5 font-semibold text-ink">{op.assetName}</td>
                <td className="max-w-[240px] truncate px-3 py-2.5 text-[11px] text-muted">
                  {op.fromLocationPath ?? '—'} → {op.toLocationPath ?? op.disposalMethod ?? '—'}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-muted">{op.requestedByName}</td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <span className={operationStatusClass(op.status)}>{op.status}</span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right">
                  {op.status === 'Draft' && editable ? (
                    <button
                      type="button"
                      onClick={() => handleResumeDraft(op)}
                      className="inline-flex items-center gap-1 rounded-md bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand hover:bg-brand/20"
                    >
                      <Pencil className="size-3" />
                      Continue
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setReviewOp(op)}
                      className="rounded-md bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-brand hover:bg-brand/10"
                    >
                      {op.status === 'Pending Approval' ? 'Review' : 'Details'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Image 2: Centered Assets Operation Step 1 Modal */}
      {newOpen
        ? createPortal(
            <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto p-4">
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setNewOpen(false)}
                className="fixed inset-0 bg-[#020617]/60 backdrop-blur-sm"
              />
              <form
                onSubmit={handleSaveStep1}
                className="animate-pop relative my-auto max-h-[85vh] w-full max-w-[640px] overflow-y-auto rounded-[16px] border border-line bg-surface p-6 shadow-[var(--shadow-lg)]"
              >
                <div className="flex items-center justify-between border-b border-line pb-3">
                  <h2 className="text-[16px] font-bold text-ink">Assets Operation</h2>
                  <button
                    type="button"
                    onClick={() => setNewOpen(false)}
                    className="grid size-7 place-items-center rounded-lg text-faint hover:bg-surface-3"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                <div className="mt-4 space-y-3 text-[12.5px]">
                  <div className="grid grid-cols-[120px_16px_1fr] items-center">
                    <label className="font-semibold text-ink">
                      Type<span className="text-red-600">*</span>
                    </label>
                    <span>:</span>
                    <select
                      value={opType}
                      onChange={(e) => setOpType(e.target.value as OperationType)}
                      className="h-9 rounded-[9px] border border-line bg-surface-2 px-3 text-ink outline-none"
                    >
                      <option value="">--</option>
                      <option value="Transfer">Transfer</option>
                      <option value="Swap">Swap</option>
                      <option value="Dispose">Dispose</option>
                      <option value="Buy-off">Buy-off</option>
                    </select>
                  </div>

                  {/* Searchable Location */}
                  <div className="relative grid grid-cols-[120px_16px_1fr] items-center">
                    <label className="font-semibold text-ink">Location</label>
                    <span>:</span>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setLocDropdownOpen((o) => !o)
                          setSecDropdownOpen(false)
                        }}
                        className="flex h-9 w-full items-center justify-between rounded-[9px] border border-line bg-surface-2 px-3 text-left text-ink outline-none"
                      >
                        <span className="truncate">
                          {opLocationId
                            ? (() => {
                                const l = locations.find((x) => x.id === opLocationId)
                                return l ? `[${l.level}] ${l.locationCode} · ${l.name}` : '--'
                              })()
                            : '--'}
                        </span>
                        <ChevronDown className="size-3.5 shrink-0 text-muted" />
                      </button>
                      {locDropdownOpen ? (
                        <div className="absolute left-0 right-0 top-10 z-30 rounded-[10px] border border-line bg-surface p-2 shadow-[var(--shadow-lg)]">
                          <input
                            value={locSearch}
                            onChange={(e) => setLocSearch(e.target.value)}
                            placeholder="Search location…"
                            className="mb-1.5 h-8 w-full rounded-md border border-line bg-surface-2 px-2.5 text-[12px] text-ink outline-none"
                            autoFocus
                          />
                          <div className="max-h-40 space-y-0.5 overflow-y-auto">
                            {locations
                              .filter(
                                (l) =>
                                  !locSearch.trim() ||
                                  l.name.toLowerCase().includes(locSearch.toLowerCase()) ||
                                  l.locationCode.toLowerCase().includes(locSearch.toLowerCase()),
                              )
                              .map((l) => (
                                <button
                                  key={l.id}
                                  type="button"
                                  onClick={() => {
                                    setOpLocationId(l.id)
                                    setLocDropdownOpen(false)
                                    setLocSearch('')
                                  }}
                                  className="block w-full truncate rounded-md px-2.5 py-1.5 text-left text-[12px] text-ink hover:bg-surface-3"
                                >
                                  [{l.level}] {l.locationCode} · {l.name}
                                </button>
                              ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* Searchable Section */}
                  <div className="relative grid grid-cols-[120px_16px_1fr] items-center">
                    <label className="font-semibold text-ink">Section</label>
                    <span>:</span>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setSecDropdownOpen((o) => !o)
                          setLocDropdownOpen(false)
                        }}
                        className="flex h-9 w-full items-center justify-between rounded-[9px] border border-line bg-surface-2 px-3 text-left text-ink outline-none"
                      >
                        <span className="truncate">{opSection || '--'}</span>
                        <ChevronDown className="size-3.5 shrink-0 text-muted" />
                      </button>
                      {secDropdownOpen ? (
                        <div className="absolute left-0 right-0 top-10 z-30 rounded-[10px] border border-line bg-surface p-2 shadow-[var(--shadow-lg)]">
                          <input
                            value={secSearch}
                            onChange={(e) => setSecSearch(e.target.value)}
                            placeholder="Search section…"
                            className="mb-1.5 h-8 w-full rounded-md border border-line bg-surface-2 px-2.5 text-[12px] text-ink outline-none"
                            autoFocus
                          />
                          <div className="max-h-36 space-y-0.5 overflow-y-auto">
                            {['Production', 'Utilities', 'Facilities', 'Warehouse', 'Maintenance']
                              .filter(
                                (s) =>
                                  !secSearch.trim() ||
                                  s.toLowerCase().includes(secSearch.toLowerCase()),
                              )
                              .map((s) => (
                                <button
                                  key={s}
                                  type="button"
                                  onClick={() => {
                                    setOpSection(s)
                                    setSecDropdownOpen(false)
                                    setSecSearch('')
                                  }}
                                  className="block w-full rounded-md px-2.5 py-1.5 text-left text-[12px] text-ink hover:bg-surface-3"
                                >
                                  {s}
                                </button>
                              ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="grid grid-cols-[120px_16px_1fr] items-center">
                    <label className="font-semibold text-ink">
                      Title<span className="text-red-600">*</span>
                    </label>
                    <span>:</span>
                    <input
                      value={opTitle}
                      onChange={(e) => setOpTitle(e.target.value)}
                      placeholder={opType ? `Enter ${opType} title…` : 'Choose a Type first'}
                      disabled={!opType}
                      className="h-9 rounded-[9px] border border-line bg-surface-2 px-3 text-ink outline-none disabled:opacity-60"
                    />
                  </div>

                  <div className="grid grid-cols-[120px_16px_1fr] items-start">
                    <label className="pt-2 font-semibold text-ink">Remarks</label>
                    <span className="pt-2">:</span>
                    <textarea
                      rows={3}
                      value={opRemarks}
                      onChange={(e) => setOpRemarks(e.target.value)}
                      className="rounded-[9px] border border-line bg-surface-2 px-3 py-2 text-ink outline-none"
                    />
                  </div>
                </div>

                <div className="mt-5 flex justify-center">
                  <button
                    type="submit"
                    className="h-9 rounded-full bg-brand px-8 text-[12.5px] font-semibold text-white shadow-sm hover:opacity-95"
                  >
                    Save
                  </button>
                </div>
              </form>
            </div>,
            document.body,
          )
        : null}

      {/* Review Modal */}
      {reviewOp
        ? createPortal(
            <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto p-4">
              <button
                type="button"
                aria-label="Close review"
                onClick={() => setReviewOp(null)}
                className="fixed inset-0 bg-[#020617]/60 backdrop-blur-sm"
              />
          <div className="animate-pop relative my-auto max-h-[88vh] w-full max-w-[720px] overflow-y-auto rounded-[16px] border border-line bg-surface p-5 shadow-[var(--shadow-lg)]">
            <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-semibold text-brand">{reviewOp.operationNo}</p>
                <h3 className="text-[15px] font-bold text-ink">
                  {reviewOp.type} · {reviewOp.assetName}
                </h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] text-faint">
                  <span className={operationStatusClass(reviewOp.status)}>{reviewOp.status}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3" />
                    Created {formatStamp(reviewOp.createdAt)}
                  </span>
                  {reviewCompletedAt ? (
                    <span>· Completed {formatStamp(reviewCompletedAt)}</span>
                  ) : null}
                  {reviewDuration ? (
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      · {reviewDuration} from creation to completion
                    </span>
                  ) : null}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReviewOp(null)}
                className="grid size-7 shrink-0 place-items-center rounded-lg text-faint hover:bg-surface-3"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <section className="rounded-[10px] border border-line bg-surface-2 p-3">
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-faint">
                  Asset &amp; Request
                </p>
                <dl>
                  <DetailRow label="Asset">
                    {reviewAsset ? `${reviewAsset.assetId} · ${reviewAsset.name}` : reviewOp.assetName}
                  </DetailRow>
                  <DetailRow label="Operation">
                    {reviewOp.type}
                    {reviewOp.title ? ` — ${reviewOp.title}` : ''}
                  </DetailRow>
                  <DetailRow label="Requested by">{reviewOp.requestedByName}</DetailRow>
                  <DetailRow label="Requested">{formatDay(reviewOp.requestedDate)}</DetailRow>
                  <DetailRow label="Effective">{formatDay(reviewOp.effectiveDate)}</DetailRow>
                  <DetailRow label="Final status">{reviewFinalStatus}</DetailRow>
                  {reviewAsset && reviewOp.status === 'Completed' ? (
                    <DetailRow label="Status now">{reviewAsset.status}</DetailRow>
                  ) : null}
                </dl>
              </section>

              <section className="rounded-[10px] border border-line bg-surface-2 p-3">
                <p className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.08em] text-faint">
                  <MapPin className="size-3" /> Locations
                </p>
                <dl>
                  <DetailRow label="From">{reviewOp.fromLocationPath ?? '—'}</DetailRow>
                  <DetailRow label={reviewOp.type === 'Dispose' ? 'Disposal at' : 'To'}>
                    {reviewOp.toLocationPath ?? reviewOp.disposalMethod ?? '—'}
                  </DetailRow>
                  <DetailRow label="To section">{reviewOp.toSectionName || '—'}</DetailRow>
                  {reviewOp.swapReplacementAssetName ? (
                    <DetailRow label="Replacement">{reviewOp.swapReplacementAssetName}</DetailRow>
                  ) : null}
                  {reviewAsset && reviewOp.status === 'Completed' ? (
                    <DetailRow label="Location now">{reviewAsset.locationPath}</DetailRow>
                  ) : null}
                </dl>
              </section>
            </div>

            <div className="mt-3 rounded-[10px] border border-line bg-surface-2 p-3 text-[11.5px]">
              <p className="text-muted">
                <b className="text-ink">Reason:</b> {reviewOp.reason}
              </p>
              {reviewOp.remarks && reviewOp.remarks !== reviewOp.reason ? (
                <p className="mt-1 text-muted">
                  <b className="text-ink">Remarks:</b> {reviewOp.remarks}
                </p>
              ) : null}
              {reviewOp.notes ? (
                <p className="mt-1 text-muted">
                  <b className="text-ink">Notes:</b> {reviewOp.notes}
                </p>
              ) : null}
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[10.5px] text-muted">
                <span>
                  <b className="text-ink">Approval mode:</b> {reviewOp.approvalMode}
                </span>
                {reviewOp.disposalMethod ? (
                  <span>
                    <b className="text-ink">Disposal method:</b> {reviewOp.disposalMethod}
                  </span>
                ) : null}
              </div>
            </div>

            {reviewOp.buyoffChecklist?.length ? (
              <div className="mt-3 rounded-[10px] border border-line bg-surface-2 p-3">
                <p className="mb-1.5 text-[11.5px] font-semibold text-ink">Buy-off Checklist</p>
                <ul className="space-y-1">
                  {reviewOp.buyoffChecklist.map((check) => (
                    <li key={check.item} className="flex items-start gap-1.5 text-[11.5px]">
                      {check.passed ? (
                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                      ) : (
                        <XCircle className="mt-0.5 size-3.5 shrink-0 text-red-500" />
                      )}
                      <span className="text-ink">{check.item}</span>
                      {!check.passed && check.remark ? (
                        <span className="text-muted">— {check.remark}</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="mt-3 rounded-[10px] border border-line bg-surface-2 p-3">
              <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold text-ink">
                <Clock className="size-3.5 text-brand" /> Operation Timeline
              </p>
              <ol className="ml-1 space-y-3 border-l border-line pl-4">
                <li className="relative">
                  <span className="absolute -left-[21px] top-1 size-2.5 rounded-full border-2 border-surface bg-brand" />
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <p className="text-[11.5px] font-semibold text-ink">Operation created</p>
                    <p className="font-mono text-[10px] text-faint">{formatStamp(reviewOp.createdAt)}</p>
                  </div>
                  <p className="text-[10.5px] text-muted">
                    Requested by {reviewOp.requestedByName} · {reviewOp.type} request raised
                  </p>
                </li>

                {[...reviewOp.approvers]
                  .sort((a, b) => a.stepOrder - b.stepOrder)
                  .map((ap) => (
                    <li key={ap.stepOrder} className="relative">
                      <span
                        className={cn(
                          'absolute -left-[21px] top-1 size-2.5 rounded-full border-2 border-surface',
                          ap.status === 'Approved'
                            ? 'bg-emerald-500'
                            : ap.status === 'Rejected'
                              ? 'bg-red-500'
                              : 'bg-amber-500',
                        )}
                      />
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                        <p className="text-[11.5px] font-semibold text-ink">
                          Approval step {ap.stepOrder} · {ap.staffName}
                        </p>
                        <p className="font-mono text-[10px] text-faint">
                          {ap.decidedAt ? formatStamp(ap.decidedAt) : 'Awaiting decision'}
                        </p>
                      </div>
                      <p className="text-[10.5px] text-muted">
                        {ap.role} ·{' '}
                        <span
                          className={cn(
                            'font-semibold',
                            ap.status === 'Approved'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : ap.status === 'Rejected'
                                ? 'text-red-600'
                                : 'text-amber-600 dark:text-amber-400',
                          )}
                        >
                          {ap.status}
                        </span>
                      </p>
                      {ap.comment ? (
                        <p className="mt-1 rounded-md bg-surface px-2 py-1 text-[10.5px] text-muted">
                          “{ap.comment}”
                        </p>
                      ) : null}
                    </li>
                  ))}

                {reviewOp.status === 'Completed' ? (
                  <li className="relative">
                    <span className="absolute -left-[21px] top-1 size-2.5 rounded-full border-2 border-surface bg-emerald-600" />
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                      <p className="text-[11.5px] font-semibold text-ink">
                        Operation completed · Location Registry synced
                      </p>
                      <p className="font-mono text-[10px] text-faint">
                        {formatStamp(reviewCompletedAt)}
                      </p>
                    </div>
                    <p className="text-[10.5px] text-muted">
                      Applied by {reviewExecutedBy} · asset status set to {reviewFinalStatus}
                    </p>
                  </li>
                ) : null}
              </ol>
            </div>

            <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-line pt-3">
              {approvable && reviewOp.status === 'Pending Approval' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setReauthAction({ op: reviewOp, kind: 'reject' })}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-red-500/30 px-3.5 text-[12.5px] font-semibold text-red-600"
                  >
                    <XCircle className="size-3.5" />
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => setReauthAction({ op: reviewOp, kind: 'approve' })}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-emerald-600 px-4 text-[12.5px] font-semibold text-white"
                  >
                    <CheckCircle2 className="size-3.5" />
                    Approve
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setReviewOp(null)}
                  className="h-9 rounded-[10px] border border-line px-4 text-[12.5px] font-semibold text-muted hover:bg-surface-2"
                >
                  Close
                </button>
              )}
            </div>
          </div>
        </div>,
        document.body,
      )
      : null}

      <ReauthModal
        open={Boolean(reauthAction)}
        title={`Confirm ${reauthAction?.kind ?? ''} Operation`}
        description={`Re-authenticate to ${reauthAction?.kind ?? ''} ${reauthAction?.op.operationNo ?? ''}.`}
        onCancel={() => setReauthAction(null)}
        onConfirm={handleConfirmedReauth}
      />
    </div>
  )
}
