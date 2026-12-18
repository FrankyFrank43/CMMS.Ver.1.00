import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Download,
  FileCheck2,
  FolderTree,
  History,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  Wrench,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/auth-context'
import { getRoleDisplayLabel, isSuperuserRole, normalizeRoleKey } from '@/lib/roles'
import { cn } from '@/lib/utils'
import { Pill, type PillTone } from '@/components/ui'
import { Drawer, Modal } from '@/modules/shared/kit'
import { useWorkspace } from '@/modules/shared/workspace-context'
import { useLocationStore } from '@/store/locationStore'
import { useAssetStore } from '@/store/assetStore'
import { HierarchyPickerModal } from '@/modules/work-request/HierarchyPickerModal'
import { SearchableSelect, type SelectOption } from '@/modules/work-request/SearchableSelect'
import type { WorkOrder, WoOriginType, WoStatus } from './types'
import {
  calculateSlaDueAt,
  createWorkOrderInSupabase,
  fetchWorkOrdersFromSupabase,
  generateWoNumber,
  loadWorkOrdersLocal,
  makeWoAuditEntry,
  saveWorkOrdersLocal,
  updateWorkOrderInSupabase,
} from './workOrderStore'

function Button({
  variant = 'secondary',
  size = 'sm',
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary'
  size?: 'sm' | 'md'
}) {
  return (
    <button
      type={props.type ?? 'button'}
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-[9px] font-semibold transition-colors disabled:opacity-50',
        size === 'sm' ? 'px-3 py-1.5 text-[12px]' : 'px-4 py-2 text-[13px]',
        variant === 'primary'
          ? 'bg-brand text-white hover:bg-brand/90'
          : 'border border-line bg-surface text-ink hover:bg-surface-2',
        className,
      )}
    >
      {children}
    </button>
  )
}

const STATUS_TONE: Record<WoStatus, PillTone> = {
  Open: 'info',
  Assigned: 'brand',
  'In Progress': 'warning',
  'In-Progress': 'warning',
  'Pending Verify': 'warning',
  Completed: 'brand',
  'Completed / Pending Verification': 'warning',
  'Rework Required': 'danger',
  Closed: 'success',
  Cancelled: 'neutral',
}

const ORIGIN_TYPES: WoOriginType[] = [
  'Corrective',
  'Breakdown / Emergency',
  'Self-Finding',
  'Inspection',
  'Service & Repair',
  'Workshop Service',
]

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('en-MY', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function WorkOrderPage() {
  const { profile, demo } = useAuth()
  const { state: workspace } = useWorkspace()
  const { locations } = useLocationStore()
  const { assets } = useAssetStore()

  const roleKey = normalizeRoleKey(profile?.role)
  const isQaReadOnly = roleKey === 'viewer'
  const canCreateWo =
    !isQaReadOnly &&
    (isSuperuserRole(profile?.role) ||
      ['manager', 'pem_manager', 'engineering_manager', 'engineer', 'pem_engineer', 'maintenance_engineer', 'supervisor', 'planner', 'technician'].includes(roleKey))
  const canVerifyAndClose =
    !isQaReadOnly &&
    (isSuperuserRole(profile?.role) ||
      ['manager', 'pem_manager', 'engineering_manager', 'engineer', 'pem_engineer', 'maintenance_engineer', 'supervisor', 'planner'].includes(roleKey))

  const actorName = profile?.full_name || 'Current User'

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(() => loadWorkOrdersLocal())
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [originFilter, setOriginFilter] = useState('ALL')
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const [createOpen, setCreateOpen] = useState(false)
  const [selectedWoId, setSelectedWoId] = useState<string | null>(null)
  const [detailTab, setDetailTab] = useState<'execution' | 'audit'>('execution')

  // Create form state
  const [originType, setOriginType] = useState<WoOriginType>('Corrective')
  const [siteCode, setSiteCode] = useState('SITE1')
  const [locationId, setLocationId] = useState('')
  const [locationPath, setLocationPath] = useState('')
  const [assetId, setAssetId] = useState('')
  const [assetLabel, setAssetLabel] = useState('')
  const [priority, setPriority] = useState('P3 — Normal')
  const [assignedTo, setAssignedTo] = useState('')
  const [findings, setFindings] = useState('')
  const [hierarchyMode, setHierarchyMode] = useState<'location' | 'asset' | null>(null)

  // Execution state
  const [execFindings, setExecFindings] = useState('')
  const [execCorrective, setExecCorrective] = useState('')
  const [execFaultCode, setExecFaultCode] = useState('')
  const [execCauseCode, setExecCauseCode] = useState('')
  const [execActionCode, setExecActionCode] = useState('')
  const [execLaborHours, setExecLaborHours] = useState(0)
  const [execDowntimeHours, setExecDowntimeHours] = useState(0)
  const [signMeaning] = useState('Work completed per SOP')
  const [moreDetailsOpen, setMoreDetailsOpen] = useState(false)
  const [timerRunning, setTimerRunning] = useState(false)
  const [timerStart, setTimerStart] = useState<string | null>(null)
  const [selectedWorkers, setSelectedWorkers] = useState<string[]>([])
  const [workingTimes, setWorkingTimes] = useState<{ id: string; worker: string; start: string; end: string }[]>([])
  const [selectedPart, setSelectedPart] = useState('')
  const [sparePartsList, setSparePartsList] = useState<{ id: string; code: string; name: string; onHand: number; qty: number }[]>([])
  const [woConsumable, setWoConsumable] = useState('')
  const [woRemarks, setWoRemarks] = useState('')
  const [updateNote, setUpdateNote] = useState('')
  const [updatesList, setUpdatesList] = useState<{ id: string; at: string; by: string; note: string }[]>([])
  const [pictures, setPictures] = useState<{ reported?: string; before?: string; after?: string }>({})

  // Reason modals
  const [reworkTarget, setReworkTarget] = useState<WorkOrder | null>(null)
  const [reworkReason, setReworkReason] = useState('')
  const [cancelTarget, setCancelTarget] = useState<WorkOrder | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [reopenTarget, setReopenTarget] = useState<WorkOrder | null>(null)
  const [reopenReason, setReopenReason] = useState('')
  const [attendTarget, setAttendTarget] = useState<WorkOrder | null>(null)
  const [attendWorker, setAttendWorker] = useState('')
  const [attendStart, setAttendStart] = useState('')
  const [attendEnd, setAttendEnd] = useState('')
  const [execEstimateHours, setExecEstimateHours] = useState(0)

  useEffect(() => {
    if (demo) return
    let active = true
    void fetchWorkOrdersFromSupabase().then(({ data, error }) => {
      if (!active) return
      if (error) {
        toast.error(`Failed to load Work Orders: ${error}`)
        return
      }
      if (data) {
        setWorkOrders((prev) => {
          const remoteNums = new Set(data.map((w) => w.woNumber))
          const localOnly = prev.filter((w) => !remoteNums.has(w.woNumber))
          return [...localOnly, ...data]
        })
      }
    })
    return () => {
      active = false
    }
  }, [demo])

  function updateOrders(updater: (prev: WorkOrder[]) => WorkOrder[]) {
    setWorkOrders((prev) => {
      const next = updater(prev)
      saveWorkOrdersLocal(next)
      return next
    })
  }

  const locationMap = useMemo(() => new Map(locations.map((l) => [l.id, l])), [locations])
  const locationOptions: SelectOption[] = useMemo(
    () =>
      locations.map((l) => ({
        value: l.id,
        label: `${l.locationCode} · ${l.name}`,
        hint: l.level,
      })),
    [locations],
  )
  const assetOptions: SelectOption[] = useMemo(
    () =>
      assets.map((a) => ({
        value: a.id,
        label: `${a.id} · ${a.name}`,
        hint: a.locationId ? locationMap.get(a.locationId)?.name ?? '' : '',
      })),
    [assets, locationMap],
  )
  const staffOptions: SelectOption[] = useMemo(() => {
    const teams = Array.from(new Set(workspace.staff.map((s) => s.team).filter(Boolean))).map((team) => ({
      value: `Team: ${team}`,
      label: `Team: ${team}`,
      hint: 'Functional Team / Group',
    }))
    const people = workspace.staff
      .filter((s) => s.status === 'active')
      .map((s) => ({ value: s.name, label: s.name, hint: `${s.department} · ${s.team}` }))
    return [...teams, ...people]
  }, [workspace.staff])

  function handleCreateWo(e: React.FormEvent) {
    e.preventDefault()
    if (!locationId || !priority) {
      toast.error('Location and Priority are mandatory.')
      return
    }
    const nowIso = new Date().toISOString()
    const woNumber = generateWoNumber(workOrders, siteCode)
    const newWo: WorkOrder = {
      id: `wo-${Date.now()}`,
      woNumber,
      workRequestId: null,
      originType,
      siteCode,
      locationId,
      locationPath: locationPath || locationId,
      assetId: assetId || null,
      assetLabel: assetLabel || null,
      priority,
      dueAt: calculateSlaDueAt(priority, nowIso),
      assignedTo: assignedTo || null,
      assignedTeam: null,
      status: assignedTo ? 'Assigned' : 'Open',
      findings: findings.trim(),
      correctiveAction: '',
      faultCode: '',
      causeCode: '',
      actionCode: '',
      delayCode: '',
      eventStartAt: null,
      eventEndAt: null,
      laborHours: 0,
      downtimeHours: 0,
      partsConsumed: [],
      attachments: [],
      completedBy: null,
      completedSignature: null,
      verifiedBy: null,
      closedSignature: null,
      closedAt: null,
      reopenReason: null,
      cancellationReason: null,
      acknowledgedBy: null,
      acknowledgedAt: null,
      createdAt: nowIso,
      auditTrail: [
        makeWoAuditEntry(actorName, 'WO Created', '—', `${originType} (${woNumber})`),
      ],
    }

    updateOrders((prev) => [newWo, ...prev])
    if (!demo) {
      void createWorkOrderInSupabase(newWo, profile?.id ?? null).then(({ data, error }) => {
        if (error) toast.error(`Supabase save failed: ${error}`)
        else if (data && data.id !== newWo.id) {
          setWorkOrders((prev) => prev.map((w) => (w.id === newWo.id ? data : w)))
        }
      })
    }
    setCreateOpen(false)
    toast.success(`Work Order ${woNumber} created.`)
  }

  function openDetail(wo: WorkOrder) {
    setSelectedWoId(wo.id)
    setDetailTab('execution')
    setExecFindings(wo.findings)
    setExecCorrective(wo.correctiveAction)
    setExecFaultCode(wo.faultCode)
    setExecCauseCode(wo.causeCode)
    setExecActionCode(wo.actionCode)
    setExecLaborHours(wo.laborHours)
    setExecDowntimeHours(wo.downtimeHours)
  }

  function handleCompleteWo(wo: WorkOrder) {
    if (!execCorrective.trim() || !execCauseCode.trim() || !execActionCode.trim()) {
      toast.error('Corrective Action, Cause Code, and Action Code are mandatory before completion.')
      return
    }
    const sig = { printedName: actorName, signedAt: new Date().toISOString(), meaning: signMeaning }
    const audit = makeWoAuditEntry(
      actorName,
      'WO Completed (Signed)',
      wo.status,
      'Completed',
    )
    updateOrders((prev) =>
      prev.map((item) =>
        item.id === wo.id
          ? {
              ...item,
              status: 'Completed',
              findings: execFindings,
              correctiveAction: execCorrective,
              faultCode: execFaultCode,
              causeCode: execCauseCode,
              actionCode: execActionCode,
              laborHours: execLaborHours,
              downtimeHours: execDowntimeHours,
              completedBy: actorName,
              completedSignature: sig,
              auditTrail: [...item.auditTrail, audit],
            }
          : item,
      ),
    )
    if (!demo) {
      void updateWorkOrderInSupabase(
        wo.id,
        {
          status: 'Completed',
          findings: execFindings,
          corrective_action: execCorrective,
          fault_code: execFaultCode,
          cause_code: execCauseCode,
          action_code: execActionCode,
          labor_hours: execLaborHours,
          downtime_hours: execDowntimeHours,
          completed_by: actorName,
          completed_signature: sig,
        },
        audit,
        profile?.id ?? null,
      )
    }
    toast.success(`${wo.woNumber} marked Completed.`)
  }

  function handleVerifyAndClose(wo: WorkOrder) {
    if (!canVerifyAndClose) return
    if (wo.completedBy && wo.completedBy.toLowerCase() === actorName.toLowerCase()) {
      toast.error('Segregation of Duties: You cannot verify and close a Work Order you completed yourself.')
      return
    }
    const nowIso = new Date().toISOString()
    const sig = { printedName: actorName, signedAt: nowIso, meaning: 'Verified & Closed' }
    const audit = makeWoAuditEntry(actorName, 'WO Verified & Closed', wo.status, 'Closed')
    updateOrders((prev) =>
      prev.map((item) =>
        item.id === wo.id
          ? {
              ...item,
              status: 'Closed',
              verifiedBy: actorName,
              closedSignature: sig,
              closedAt: nowIso,
              auditTrail: [...item.auditTrail, audit],
            }
          : item,
      ),
    )
    if (!demo) {
      void updateWorkOrderInSupabase(
        wo.id,
        { status: 'Closed', verified_by: actorName, closed_signature: sig, closed_at: nowIso },
        audit,
        profile?.id ?? null,
      )
    }
    toast.success(`${wo.woNumber} verified and closed.`)
  }

  function handleReworkConfirm() {
    if (!reworkTarget || !reworkReason.trim()) {
      toast.error('Mandatory rework reason is required.')
      return
    }
    const reason = reworkReason.trim()
    const audit = makeWoAuditEntry(actorName, 'Returned for Rework', reworkTarget.status, 'Rework Required', reason)
    updateOrders((prev) =>
      prev.map((item) =>
        item.id === reworkTarget.id
          ? { ...item, status: 'Rework Required', auditTrail: [...item.auditTrail, audit] }
          : item,
      ),
    )
    if (!demo) {
      void updateWorkOrderInSupabase(reworkTarget.id, { status: 'Rework Required' }, audit, profile?.id ?? null)
    }
    toast.success(`${reworkTarget.woNumber} returned for rework.`)
    setReworkTarget(null)
    setReworkReason('')
  }

  function handleCancelConfirm() {
    if (!cancelTarget || !cancelReason.trim()) {
      toast.error('Mandatory cancellation reason is required.')
      return
    }
    const reason = cancelReason.trim()
    const audit = makeWoAuditEntry(actorName, 'WO Cancelled', cancelTarget.status, 'Cancelled', reason)
    updateOrders((prev) =>
      prev.map((item) =>
        item.id === cancelTarget.id
          ? { ...item, status: 'Cancelled', cancellationReason: reason, auditTrail: [...item.auditTrail, audit] }
          : item,
      ),
    )
    if (!demo) {
      void updateWorkOrderInSupabase(
        cancelTarget.id,
        { status: 'Cancelled', cancellation_reason: reason },
        audit,
        profile?.id ?? null,
      )
    }
    toast.success(`${cancelTarget.woNumber} cancelled.`)
    setCancelTarget(null)
    setCancelReason('')
  }

  function handleReopenConfirm() {
    if (!reopenTarget || !reopenReason.trim()) {
      toast.error('Mandatory reopen reason is required.')
      return
    }
    const reason = reopenReason.trim()
    const audit = makeWoAuditEntry(actorName, 'Closed WO Reopened', reopenTarget.status, 'In Progress', reason)
    updateOrders((prev) =>
      prev.map((item) =>
        item.id === reopenTarget.id
          ? { ...item, status: 'In Progress', reopenReason: reason, auditTrail: [...item.auditTrail, audit] }
          : item,
      ),
    )
    if (!demo) {
      void updateWorkOrderInSupabase(
        reopenTarget.id,
        { status: 'In Progress', reopen_reason: reason },
        audit,
        profile?.id ?? null,
      )
    }
    toast.success(`${reopenTarget.woNumber} reopened.`)
    setReopenTarget(null)
    setReopenReason('')
  }

  function handleExportAuditCsv() {
    const rows = [['WO Number', 'Timestamp', 'Actor', 'Action', 'Previous', 'New', 'Reason']]
    for (const wo of visibleOrders) {
      for (const aud of wo.auditTrail) {
        rows.push([wo.woNumber, aud.at, aud.by, aud.action, aud.previousValue, aud.newValue, aud.reason ?? ''])
      }
    }
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `work-order-audit-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const visibleOrders = useMemo(() => {
    const q = search.trim().toLowerCase()
    return workOrders.filter((w) => {
      if (statusFilter !== 'ALL' && w.status !== statusFilter) return false
      if (originFilter !== 'ALL' && w.originType !== originFilter) return false
      if (!q) return true
      return (
        w.woNumber.toLowerCase().includes(q) ||
        (w.workRequestId ?? '').toLowerCase().includes(q) ||
        w.locationPath.toLowerCase().includes(q) ||
        (w.assetLabel ?? '').toLowerCase().includes(q) ||
        (w.assignedTo ?? '').toLowerCase().includes(q)
      )
    })
  }, [workOrders, search, statusFilter, originFilter])

  const selectedWo = useMemo(
    () => workOrders.find((w) => w.id === selectedWoId) ?? null,
    [workOrders, selectedWoId],
  )

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="brand-gradient grid size-9 shrink-0 place-items-center rounded-[10px] text-white shadow-sm">
            <Wrench className="size-4" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-[17px] font-bold tracking-[-0.02em] text-ink">Work Orders</h1>
            <p className="truncate text-[12px] text-muted">
              {getRoleDisplayLabel(profile?.role)} · {isQaReadOnly ? 'Read-Only & Audit Export' : 'Execution, Verification & SoD Closure'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportAuditCsv} className="h-9">
            <Download className="size-3.5" />
            Export Audit Trail
          </Button>
          {canCreateWo ? (
            <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)} className="h-9">
              <Plus className="size-3.5" />
              Create Work Order
            </Button>
          ) : null}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-[12px] border border-line bg-surface p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search WO#, WR#, location, asset, or assignee…"
            className="h-9 w-full rounded-[9px] border border-line bg-surface-2 pl-9 pr-3 text-[12.5px] text-ink placeholder:text-faint focus:border-brand focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-[9px] border border-line bg-surface px-3 text-[12.5px] text-ink"
        >
          <option value="ALL">All Statuses</option>
          <option value="Open">Open</option>
          <option value="Assigned">Assigned</option>
          <option value="In-Progress">In-Progress</option>
          <option value="Pending Verify">Pending Verify</option>
          <option value="Rework Required">Rework Required</option>
          <option value="Closed">Closed</option>
          <option value="Cancelled">Cancelled</option>
        </select>

        <select
          value={originFilter}
          onChange={(e) => setOriginFilter(e.target.value)}
          className="h-9 rounded-[9px] border border-line bg-surface px-3 text-[12.5px] text-ink"
        >
          <option value="ALL">All Origins</option>
          <option value="WR Conversion">WR Conversion</option>
          <option value="Preventive Maintenance">Preventive Maintenance</option>
          {ORIGIN_TYPES.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-[12px] border border-line bg-surface">
        <table className="w-full min-w-[960px] border-collapse text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-line bg-surface-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <th className="w-8 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={selectedIds.length > 0 && selectedIds.length === visibleOrders.length}
                  onChange={(e) => setSelectedIds(e.target.checked ? visibleOrders.map((w) => w.id) : [])}
                />
              </th>
              <th className="px-3 py-2.5">WO Number</th>
              <th className="px-3 py-2.5">Actions</th>
              <th className="px-3 py-2.5">Origin</th>
              <th className="px-3 py-2.5">Location / Asset</th>
              <th className="px-3 py-2.5">Priority &amp; SLA Due</th>
              <th className="px-3 py-2.5">Assigned To</th>
              <th className="px-3 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {visibleOrders.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-muted">
                  No Work Orders found. Create a Work Order or convert an approved Work Request.
                </td>
              </tr>
            ) : (
              visibleOrders.map((wo) => (
                <tr key={wo.id} onClick={() => openDetail(wo)} className="cursor-pointer hover:bg-surface-2/70">
                  <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(wo.id)}
                      onChange={(e) =>
                        setSelectedIds((prev) =>
                          e.target.checked ? [...prev, wo.id] : prev.filter((id) => id !== wo.id),
                        )
                      }
                    />
                  </td>
                  <td className="px-3 py-3 font-mono text-[12px] font-semibold text-ink whitespace-nowrap">
                    {wo.woNumber}
                    {wo.workRequestId ? (
                      <div className="text-[10.5px] font-normal text-brand">WR: {wo.workRequestId}</div>
                    ) : null}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <div className="inline-flex items-center gap-1.5">
                      {wo.status === 'Open' ? (
                        <Button
                          size="sm"
                          variant="primary"
                          className="h-7 px-2.5 text-[11px]"
                          onClick={() => {
                            setAttendTarget(wo)
                            setAttendWorker(wo.assignedTo ?? actorName)
                            setAttendStart('')
                            setAttendEnd('')
                          }}
                        >
                          Attend
                        </Button>
                      ) : wo.status === 'Pending Verify' ? (
                        <Button size="sm" variant="primary" className="h-7 px-2.5 text-[11px]" onClick={() => openDetail(wo)}>
                          Complete
                        </Button>
                      ) : wo.status === 'Completed' || wo.status === 'Completed / Pending Verification' ? (
                        <Button size="sm" variant="primary" className="h-7 px-2.5 text-[11px]" onClick={() => openDetail(wo)}>
                          Close
                        </Button>
                      ) : wo.status === 'Closed' || wo.status === 'Cancelled' ? (
                        <Button size="sm" variant="secondary" className="h-7 px-2.5 text-[11px]" onClick={() => openDetail(wo)}>
                          View Work Order
                        </Button>
                      ) : (
                        <Button size="sm" variant="secondary" className="h-7 px-2.5 text-[11px]" onClick={() => openDetail(wo)}>
                          Open Work Order
                        </Button>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <Pill tone="neutral">{wo.originType}</Pill>
                  </td>
                  <td className="max-w-[240px] px-3 py-3">
                    <div className="truncate font-medium text-ink" title={wo.locationPath}>
                      {wo.locationPath}
                    </div>
                    {wo.assetLabel ? (
                      <div className="truncate text-[11px] text-muted" title={wo.assetLabel}>
                        {wo.assetLabel}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <div className="font-medium text-ink">{wo.priority}</div>
                    <div className="text-[11px] text-muted">Due: {formatDateTime(wo.dueAt)}</div>
                  </td>
                  <td className="px-3 py-3">{wo.assignedTo ?? <span className="text-faint">Unassigned</span>}</td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <Pill tone={STATUS_TONE[wo.status]}>{wo.status}</Pill>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create WO Right-Side Drawer */}
      {createOpen ? (
        <Drawer
          side="right"
          title="Create Work Order"
          sub={`Auto-generated WO#: ${generateWoNumber(workOrders, siteCode)}`}
          onClose={() => setCreateOpen(false)}
          footer={
            <>
              <Button variant="secondary" size="sm" className="h-9" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" className="h-9" onClick={handleCreateWo}>
                Create Work Order
              </Button>
            </>
          }
        >
          <form onSubmit={handleCreateWo} className="space-y-3">
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Origin Type *</label>
                <select
                  value={originType}
                  onChange={(e) => setOriginType(e.target.value as WoOriginType)}
                  className="h-9 w-full rounded-[9px] border border-line bg-surface px-3 text-[12.5px] text-ink"
                >
                  {ORIGIN_TYPES.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Priority (Sets SLA) *</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="h-9 w-full rounded-[9px] border border-line bg-surface px-3 text-[12.5px] text-ink"
                >
                  <option value="P1 — Emergency">P1 — Emergency (2h SLA)</option>
                  <option value="P2 — Urgent">P2 — Urgent (24h SLA)</option>
                  <option value="P3 — Normal">P3 — Normal (72h SLA)</option>
                  <option value="P4 — Planned">P4 — Planned (168h SLA)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Assign To</label>
                <SearchableSelect
                  value={assignedTo}
                  onChange={setAssignedTo}
                  options={staffOptions}
                  placeholder="Optional assignee…"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Location *</label>
              <div className="flex items-center gap-2">
                <SearchableSelect
                  value={locationId}
                  onChange={(val) => {
                    setLocationId(val)
                    const loc = locationMap.get(val)
                    setLocationPath(loc ? `${loc.locationCode} · ${loc.name}` : val)
                  }}
                  options={locationOptions}
                  placeholder="Select location…"
                  className="flex-1"
                />
                <Button type="button" variant="secondary" size="sm" className="h-9" onClick={() => setHierarchyMode('location')}>
                  <FolderTree className="size-4 text-brand" /> Tree
                </Button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Asset (Optional)</label>
              <div className="flex items-center gap-2">
                <SearchableSelect
                  value={assetId}
                  onChange={(val) => {
                    setAssetId(val)
                    const ast = assets.find((a) => a.id === val)
                    setAssetLabel(ast ? `${ast.id} · ${ast.name}` : '')
                  }}
                  options={assetOptions}
                  placeholder="Select asset…"
                  className="flex-1"
                />
                <Button type="button" variant="secondary" size="sm" className="h-9" onClick={() => setHierarchyMode('asset')}>
                  <FolderTree className="size-4 text-emerald-600" /> Tree
                </Button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Initial Findings / Scope</label>
              <textarea
                rows={3}
                value={findings}
                onChange={(e) => setFindings(e.target.value)}
                placeholder="Describe scope of work…"
                className="w-full rounded-[9px] border border-line bg-surface p-3 text-[12.5px] text-ink"
              />
            </div>
          </form>
        </Drawer>
      ) : null}

      {hierarchyMode ? (
        <HierarchyPickerModal
          mode={hierarchyMode}
          onSelect={(sel) => {
            setSiteCode(sel.siteCode)
            setLocationId(sel.locationId)
            setLocationPath(sel.locationPath)
            setAssetId(sel.assetId ?? '')
            setAssetLabel(sel.assetLabel ?? '')
          }}
          onClose={() => setHierarchyMode(null)}
        />
      ) : null}

      {/* Detail & Execution Right-Side Drawer */}
      {selectedWo ? (
        <Drawer
          side="right"
          title={selectedWo.woNumber}
          sub={`${selectedWo.originType} · ${selectedWo.priority} · SLA Due: ${formatDateTime(selectedWo.dueAt)}`}
          onClose={() => setSelectedWoId(null)}
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-line pb-2">
              <button
                type="button"
                onClick={() => setDetailTab('execution')}
                className={cn(
                  'rounded-[8px] px-3 py-1.5 text-[12px] font-semibold',
                  detailTab === 'execution' ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink',
                )}
              >
                Execution &amp; Closure
              </button>
              <button
                type="button"
                onClick={() => setDetailTab('audit')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[12px] font-semibold',
                  detailTab === 'audit' ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink',
                )}
              >
                <History className="size-3.5" />
                Immutable Audit Trail ({selectedWo.auditTrail.length})
              </button>
            </div>

            {detailTab === 'execution' ? (
              <div className="space-y-3 text-[12.5px]">
                {selectedWo.status === 'Closed' ? (
                  <div className="flex items-center gap-2 rounded-[9px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-900">
                    <Lock className="size-4" />
                    <span>
                      Closed &amp; locked by <b>{selectedWo.verifiedBy}</b> on {formatDateTime(selectedWo.closedAt)}.
                    </span>
                  </div>
                ) : null}

                {/* Summary Header & Asset Context */}
                <div className="rounded-[10px] border border-line bg-surface-2 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Pill tone={STATUS_TONE[selectedWo.status]}>{selectedWo.status}</Pill>
                      <Pill tone="neutral">{selectedWo.originType}</Pill>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMoreDetailsOpen((v) => !v)}
                      className="text-[11.5px] font-semibold text-brand hover:underline"
                    >
                      {moreDetailsOpen ? 'Hide More Details' : 'More Details'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11.5px]">
                    <div><span className="text-muted">Event Date:</span> <b className="text-ink">{formatDateTime(selectedWo.createdAt)}</b></div>
                    <div><span className="text-muted">Assigned To:</span> <b className="text-ink">{selectedWo.assignedTo ?? 'Unassigned'}</b></div>
                    <div className="col-span-2 truncate" title={selectedWo.locationPath}><span className="text-muted">Location:</span> <b className="text-ink">{selectedWo.locationPath}</b></div>
                    {selectedWo.assetLabel ? <div className="col-span-2 truncate" title={selectedWo.assetLabel}><span className="text-muted">Asset:</span> <b className="text-ink">{selectedWo.assetLabel}</b></div> : null}
                  </div>
                  {moreDetailsOpen ? (
                    <div className="grid grid-cols-2 gap-2 border-t border-line pt-2 text-[11.5px]">
                      <div><span className="text-muted">Section:</span> <b className="text-ink">Production / Dipping</b></div>
                      <div><span className="text-muted">Category:</span> <b className="text-ink">{selectedWo.originType}</b></div>
                      <div><span className="text-muted">Group:</span> <b className="text-ink">Mechanical</b></div>
                      <div><span className="text-muted">Breakdown Mode:</span> <b className="text-ink">{selectedWo.priority.startsWith('P1') ? 'Critical Stop' : 'Standard'}</b></div>
                      <div><span className="text-muted">Reported By:</span> <b className="text-ink">{actorName}</b></div>
                      <div><span className="text-muted">Attended By:</span> <b className="text-ink">{selectedWo.assignedTo ?? actorName}</b></div>
                    </div>
                  ) : null}
                </div>

                {/* Working Time Card */}
                <div className="rounded-[10px] border border-line bg-surface p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-bold text-ink">Working Time</span>
                    <button
                      type="button"
                      onClick={() => toast.info('New working time entry ready.')}
                      className="text-[11.5px] font-semibold text-brand hover:underline"
                    >
                      + Add Working Time
                    </button>
                  </div>
                  <div className="rounded-[8px] border border-line bg-surface-2 p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] text-muted">Click here once you start working</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (!timerRunning) {
                            const startIso = new Date().toISOString()
                            setTimerRunning(true)
                            setTimerStart(startIso)
                            const audit = makeWoAuditEntry(actorName, 'Timer Started', selectedWo.status, 'In Progress')
                            updateOrders((prev) =>
                              prev.map((item) =>
                                item.id === selectedWo.id
                                  ? { ...item, status: 'In Progress', auditTrail: [...item.auditTrail, audit] }
                                  : item,
                              ),
                            )
                            if (!demo) {
                              void updateWorkOrderInSupabase(
                                selectedWo.id,
                                { status: 'In Progress' },
                                audit,
                                profile?.id ?? null,
                              )
                            }
                            toast.success(`${selectedWo.woNumber} is now In Progress.`)
                          } else {
                            const endIso = new Date().toISOString()
                            const startMs = timerStart ? new Date(timerStart).getTime() : Date.now()
                            const elapsedHrs = Math.max(0.1, Number(((Date.now() - startMs) / 3600000).toFixed(2)))
                            const workersLabel = selectedWorkers.length > 0 ? selectedWorkers.join(', ') : actorName
                            setWorkingTimes((prev) => [
                              ...prev,
                              { id: `wt-${Date.now()}`, worker: workersLabel, start: timerStart ?? endIso, end: endIso },
                            ])
                            setExecLaborHours((prev) => Number((prev + elapsedHrs).toFixed(2)))
                            setTimerRunning(false)
                            setTimerStart(null)
                            const audit = makeWoAuditEntry(actorName, 'Timer Stopped', selectedWo.status, 'Pending Verify')
                            updateOrders((prev) =>
                              prev.map((item) =>
                                item.id === selectedWo.id
                                  ? { ...item, status: 'Pending Verify', auditTrail: [...item.auditTrail, audit] }
                                  : item,
                              ),
                            )
                            if (!demo) {
                              void updateWorkOrderInSupabase(
                                selectedWo.id,
                                { status: 'Pending Verify' },
                                audit,
                                profile?.id ?? null,
                              )
                            }
                            toast.success('Working time logged. Status: Pending Verify.')
                          }
                        }}
                        className={cn(
                          'rounded-md px-3 py-1 text-[11.5px] font-semibold text-white',
                          timerRunning ? 'bg-red-600' : 'bg-brand',
                        )}
                      >
                        {timerRunning ? 'Stop Timer' : 'Start Timer'}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-muted">
                      <div>Start: <b className="text-ink">{timerStart ? formatDateTime(timerStart) : '—'}</b></div>
                      <div>End: <b className="text-ink">{timerRunning ? 'Running…' : '—'}</b></div>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">Worker List:</label>
                      <SearchableSelect
                        value=""
                        onChange={(val) => {
                          if (val && !selectedWorkers.includes(val)) {
                            setSelectedWorkers((prev) => [...prev, val])
                          }
                        }}
                        options={workspace.staff
                          .filter((s) => {
                            if (s.status !== 'active') return false
                            const code = (selectedWo.siteCode || '').toUpperCase()
                            if (code === 'SITE1') return s.sites.some((st) => st.toLowerCase().includes('site 1') || st.toLowerCase().includes('klang'))
                            if (code === 'SITE2') return s.sites.some((st) => st.toLowerCase().includes('site 2') || st.toLowerCase().includes('ipoh'))
                            return true
                          })
                          .map((s) => ({ value: s.name, label: s.name, hint: `${s.department} · ${s.sites.join(', ')}` }))}
                        placeholder="Add worker from assigned site…"
                        searchPlaceholder="Search staff…"
                      />
                      {selectedWorkers.length > 0 ? (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {selectedWorkers.map((w) => (
                            <span
                              key={w}
                              className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-ink"
                            >
                              {w}
                              <button
                                type="button"
                                onClick={() => setSelectedWorkers((prev) => prev.filter((item) => item !== w))}
                                className="text-red-600 hover:text-red-700"
                                aria-label={`Remove ${w}`}
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  {workingTimes.length > 0 ? (
                    <div className="space-y-1 text-[11px] text-muted">
                      {workingTimes.map((wt) => (
                        <div key={wt.id} className="flex justify-between">
                          <span>{wt.worker}</span>
                          <span>{formatDateTime(wt.start)} → {formatDateTime(wt.end)}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* Assigned To + Estimate Work Duration + Actual Work Duration (1 Row = 1 Field) */}
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-ink">Assigned To</label>
                    <SearchableSelect
                      value=""
                      disabled={selectedWo.status === 'Closed' || isQaReadOnly}
                      onChange={(newAssignee) => {
                        if (!newAssignee) return
                        const current = (selectedWo.assignedTo ?? '')
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean)
                        if (current.includes(newAssignee)) return
                        const updated = [...current, newAssignee].join(', ')
                        const audit = makeWoAuditEntry(
                          actorName,
                          'WO Reassigned',
                          selectedWo.assignedTo ?? 'Unassigned',
                          updated,
                        )
                        updateOrders((prev) =>
                          prev.map((item) =>
                            item.id === selectedWo.id
                              ? { ...item, assignedTo: updated, auditTrail: [...item.auditTrail, audit] }
                              : item,
                          ),
                        )
                        if (!demo) {
                          void updateWorkOrderInSupabase(
                            selectedWo.id,
                            { assigned_to: updated },
                            audit,
                            profile?.id ?? null,
                          )
                        }
                        toast.success(`Assigned ${newAssignee}.`)
                      }}
                      options={staffOptions}
                      placeholder="Add team or individual…"
                      searchPlaceholder="Search team or staff…"
                    />
                    {selectedWo.assignedTo ? (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {selectedWo.assignedTo
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .map((assignee) => (
                            <span
                              key={assignee}
                              className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-ink"
                            >
                              {assignee}
                              {selectedWo.status !== 'Closed' && !isQaReadOnly ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const remaining = (selectedWo.assignedTo ?? '')
                                      .split(',')
                                      .map((s) => s.trim())
                                      .filter((s) => s && s !== assignee)
                                      .join(', ')
                                    const audit = makeWoAuditEntry(
                                      actorName,
                                      'WO Assignee Removed',
                                      selectedWo.assignedTo ?? 'Unassigned',
                                      remaining || 'Unassigned',
                                    )
                                    updateOrders((prev) =>
                                      prev.map((item) =>
                                        item.id === selectedWo.id
                                          ? { ...item, assignedTo: remaining || null, auditTrail: [...item.auditTrail, audit] }
                                          : item,
                                      ),
                                    )
                                    if (!demo) {
                                      void updateWorkOrderInSupabase(
                                        selectedWo.id,
                                        { assigned_to: remaining || null },
                                        audit,
                                        profile?.id ?? null,
                                      )
                                    }
                                  }}
                                  className="text-red-600 hover:text-red-700"
                                  aria-label={`Remove ${assignee}`}
                                >
                                  ×
                                </button>
                              ) : null}
                            </span>
                          ))}
                      </div>
                    ) : null}
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-ink">Estimate Work Duration (hrs)</label>
                    <input
                      type="number"
                      min={0}
                      step={0.25}
                      value={execEstimateHours}
                      disabled={selectedWo.status === 'Closed' || isQaReadOnly}
                      onChange={(e) => setExecEstimateHours(Number(e.target.value) || 0)}
                      className="input h-9"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-ink">Actual Work Duration (hrs)</label>
                    <input
                      type="number"
                      value={execLaborHours}
                      disabled
                      className="input h-9 bg-surface-2 text-muted"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-ink">Cause Code *</label>
                    <input
                      value={execCauseCode}
                      disabled={selectedWo.status === 'Closed' || isQaReadOnly}
                      onChange={(e) => setExecCauseCode(e.target.value)}
                      placeholder="e.g. Wear & Tear"
                      className="input h-9"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-ink">Action Code *</label>
                    <input
                      value={execActionCode}
                      disabled={selectedWo.status === 'Closed' || isQaReadOnly}
                      onChange={(e) => setExecActionCode(e.target.value)}
                      placeholder="e.g. Replaced Seal"
                      className="input h-9"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-ink">Fault Code</label>
                    <input
                      value={execFaultCode}
                      disabled={selectedWo.status === 'Closed' || isQaReadOnly}
                      onChange={(e) => setExecFaultCode(e.target.value)}
                      className="input h-9"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-ink">Asset Downtime (hrs)</label>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={execDowntimeHours}
                      disabled={selectedWo.status === 'Closed' || isQaReadOnly}
                      onChange={(e) => setExecDowntimeHours(Number(e.target.value) || 0)}
                      className="input h-9"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-ink">Corrective Action *</label>
                  <textarea
                    rows={3}
                    value={execCorrective}
                    disabled={selectedWo.status === 'Closed' || isQaReadOnly}
                    onChange={(e) => setExecCorrective(e.target.value)}
                    placeholder="Document corrective action performed…"
                    className="w-full rounded-[9px] border border-line bg-surface p-3 text-[12.5px] text-ink"
                  />
                </div>

                {/* Spare Part (Multi-Item) — below Corrective Action, above Consumable */}
                <div className="rounded-[10px] border border-line bg-surface p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-bold text-ink">Spare Part</span>
                    <button
                      type="button"
                      onClick={() => toast.info('Barcode / QR scanner ready.')}
                      className="text-[11px] font-semibold text-brand hover:underline"
                    >
                      Scan Parts
                    </button>
                  </div>
                  <select
                    value={selectedPart}
                    onChange={(e) => {
                      const val = e.target.value
                      setSelectedPart('')
                      if (!val) return
                      const [code, name, onHandStr] = val.split('|')
                      setSparePartsList((prev) => [
                        ...prev,
                        { id: `sp-${Date.now()}`, code, name, onHand: Number(onHandStr) || 10, qty: 1 },
                      ])
                    }}
                    className="input h-9 text-[12px]"
                  >
                    <option value="">Select to add spare Part</option>
                    <option value="SP-BRG-6205|SKF Deep Groove Bearing 6205|18">SP-BRG-6205 · SKF Deep Groove Bearing 6205</option>
                    <option value="SP-SEAL-40|Mechanical Seal 40mm|6">SP-SEAL-40 · Mechanical Seal 40mm</option>
                    <option value="SP-BELT-B42|V-Belt B42|12">SP-BELT-B42 · V-Belt B42</option>
                  </select>
                  {sparePartsList.length > 0 ? (
                    <div className="space-y-1.5">
                      {sparePartsList.map((sp) => (
                        <div key={sp.id} className="flex items-center justify-between gap-2 rounded-[8px] border border-line bg-surface-2 px-3 py-2 text-[12px]">
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-semibold text-ink">{sp.code} · {sp.name}</div>
                            <div className="text-[11px] text-muted">On Hand : {sp.onHand}</div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-muted">Qty:</span>
                            <input
                              type="number"
                              min={1}
                              value={sp.qty}
                              onChange={(e) =>
                                setSparePartsList((prev) =>
                                  prev.map((item) =>
                                    item.id === sp.id ? { ...item, qty: Math.max(1, Number(e.target.value) || 1) } : item,
                                  ),
                                )
                              }
                              className="input h-7 w-16 text-[12px]"
                            />
                            <button
                              type="button"
                              onClick={() => setSparePartsList((prev) => prev.filter((item) => item.id !== sp.id))}
                              className="grid size-6 shrink-0 place-items-center rounded-full bg-red-600 text-[11px] font-bold text-white hover:bg-red-700"
                              aria-label="Remove spare part"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* Consumable & Remarks */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-ink">Consumable</label>
                    <input value={woConsumable} onChange={(e) => setWoConsumable(e.target.value)} placeholder="e.g. Grease, Sealant" className="input h-9" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-ink">Remarks</label>
                    <input value={woRemarks} onChange={(e) => setWoRemarks(e.target.value)} placeholder="Additional notes…" className="input h-9" />
                  </div>
                </div>

                {/* Picture Reported / Before / After */}
                <div className="grid grid-cols-3 gap-2">
                  {(['reported', 'before', 'after'] as const).map((slot) => (
                    <label key={slot} className="flex cursor-pointer flex-col items-center justify-center rounded-[9px] border border-dashed border-line-strong bg-surface-2 p-2.5 text-center text-[11px] hover:border-brand">
                      <span className="font-semibold capitalize text-ink">Picture {slot}</span>
                      <span className="mt-0.5 truncate max-w-full text-muted">{pictures[slot] ?? 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) setPictures((prev) => ({ ...prev, [slot]: file.name }))
                        }}
                      />
                    </label>
                  ))}
                </div>

                {/* Updates & Attachments */}
                <div className="rounded-[10px] border border-line bg-surface-2 p-3 space-y-2">
                  <label className="block text-[11.5px] font-bold text-ink">Updates &amp; Attachments</label>
                  <div className="flex items-center gap-2">
                    <input
                      value={updateNote}
                      onChange={(e) => setUpdateNote(e.target.value)}
                      placeholder="Add update note or link…"
                      className="input h-8 flex-1 text-[12px]"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      className="h-8"
                      onClick={() => {
                        if (!updateNote.trim()) return
                        setUpdatesList((prev) => [
                          { id: `upd-${Date.now()}`, at: new Date().toISOString(), by: actorName, note: updateNote.trim() },
                          ...prev,
                        ])
                        setUpdateNote('')
                        toast.success('Update saved.')
                      }}
                    >
                      Save
                    </Button>
                  </div>
                  {updatesList.map((u) => (
                    <div key={u.id} className="text-[11px] text-muted">
                      <b className="text-ink">{u.by}</b> ({formatDateTime(u.at)}): {u.note}
                    </div>
                  ))}
                </div>

                {!isQaReadOnly &&
                selectedWo.status !== 'Closed' &&
                selectedWo.status !== 'Cancelled' ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="h-9 text-red-600"
                      onClick={() => {
                        setCancelTarget(selectedWo)
                        setCancelReason('')
                      }}
                    >
                      Cancel Work Order
                    </Button>
                    {selectedWo.status === 'Completed' || selectedWo.status === 'Completed / Pending Verification' ? (
                      canVerifyAndClose ? (
                        <Button variant="primary" size="sm" className="h-9" onClick={() => handleVerifyAndClose(selectedWo)}>
                          <CheckCircle2 className="size-3.5" /> Close Work Order
                        </Button>
                      ) : null
                    ) : (
                      <Button variant="primary" size="sm" className="h-9" onClick={() => handleCompleteWo(selectedWo)}>
                        <CheckCircle2 className="size-3.5" /> Complete Work Order
                      </Button>
                    )}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 rounded-[8px] border border-line bg-surface-2 px-3 py-2 text-[11.5px] text-muted">
                  <ShieldAlert className="size-3.5 text-brand" />
                  21 CFR Part 11 / ALCOA+ — Append-only audit trail. Entries cannot be modified or deleted.
                </div>
                <div className="divide-y divide-line rounded-[10px] border border-line">
                  {selectedWo.auditTrail.map((entry) => (
                    <div key={entry.id} className="flex flex-col gap-1 p-3 text-[12px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-ink">{entry.action}</span>
                        <span className="text-[11px] text-muted">{formatDateTime(entry.at)}</span>
                      </div>
                      <div className="text-muted">
                        By <b className="text-ink">{entry.by}</b> · {entry.previousValue} →{' '}
                        <span className="font-medium text-ink">{entry.newValue}</span>
                      </div>
                      {entry.reason ? <div className="text-[11.5px] text-ink">Reason: {entry.reason}</div> : null}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Drawer>
      ) : null}

      {/* Attend / Assign Modal (Stage 1 -> Stage 2) */}
      {attendTarget ? (
        <Modal
          title={`Attend ${attendTarget.woNumber}`}
          sub="Assign worker(s) and set estimated start/end date & time."
          icon={<Wrench className="size-4" />}
          onClose={() => setAttendTarget(null)}
          footer={
            <>
              <Button variant="secondary" size="sm" className="h-9" onClick={() => setAttendTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="h-9"
                onClick={() => {
                  if (!attendWorker.trim() || !attendStart || !attendEnd) {
                    toast.error('Worker, Estimated Start, and Estimated End are required.')
                    return
                  }
                  if (new Date(attendEnd).getTime() < new Date(attendStart).getTime()) {
                    toast.error('Estimated End must be on or after Estimated Start.')
                    return
                  }
                  const estHrs = Math.max(
                    0,
                    Number(((new Date(attendEnd).getTime() - new Date(attendStart).getTime()) / 3600000).toFixed(2)),
                  )
                  setExecEstimateHours(estHrs)
                  const audit = makeWoAuditEntry(
                    actorName,
                    'WO Attended & Assigned',
                    attendTarget.status,
                    `Assigned (${attendWorker.trim()})`,
                  )
                  updateOrders((prev) =>
                    prev.map((item) =>
                      item.id === attendTarget.id
                        ? {
                            ...item,
                            status: 'Assigned',
                            assignedTo: attendWorker.trim(),
                            auditTrail: [...item.auditTrail, audit],
                          }
                        : item,
                    ),
                  )
                  if (!demo) {
                    void updateWorkOrderInSupabase(
                      attendTarget.id,
                      {
                        status: 'Assigned',
                        assigned_to: attendWorker.trim(),
                        estimated_start_at: new Date(attendStart).toISOString(),
                        estimated_end_at: new Date(attendEnd).toISOString(),
                        estimated_duration_hours: estHrs,
                      },
                      audit,
                      profile?.id ?? null,
                    )
                  }
                  toast.success(`${attendTarget.woNumber} assigned to ${attendWorker.trim()}.`)
                  setAttendTarget(null)
                }}
              >
                Save
              </Button>
            </>
          }
        >
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Assign Worker(s) / Team(s) *</label>
              <SearchableSelect
                value=""
                onChange={(val) => {
                  if (!val) return
                  const current = attendWorker
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                  if (!current.includes(val)) {
                    setAttendWorker([...current, val].join(', '))
                  }
                }}
                options={staffOptions}
                placeholder="Add team or individual…"
                searchPlaceholder="Search team or staff…"
              />
              {attendWorker ? (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {attendWorker
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .map((w) => (
                      <span
                        key={w}
                        className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-ink"
                      >
                        {w}
                        <button
                          type="button"
                          onClick={() =>
                            setAttendWorker(
                              attendWorker
                                .split(',')
                                .map((s) => s.trim())
                                .filter((s) => s && s !== w)
                                .join(', '),
                            )
                          }
                          className="text-red-600 hover:text-red-700"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                </div>
              ) : null}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Estimated Start Date &amp; Time *</label>
                <input
                  type="datetime-local"
                  value={attendStart}
                  onChange={(e) => setAttendStart(e.target.value)}
                  className="input h-9"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Estimated End Date &amp; Time *</label>
                <input
                  type="datetime-local"
                  value={attendEnd}
                  onChange={(e) => setAttendEnd(e.target.value)}
                  className="input h-9"
                />
              </div>
            </div>
          </div>
        </Modal>
      ) : null}

      {/* Rework Modal */}
      {reworkTarget ? (
        <Modal
          title={`Return ${reworkTarget.woNumber} for Rework`}
          sub="A mandatory reason is required. Prior completion history is retained."
          icon={<XCircle className="size-4 text-red-600" />}
          onClose={() => setReworkTarget(null)}
          footer={
            <>
              <Button variant="secondary" size="sm" className="h-9" onClick={() => setReworkTarget(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" className="h-9 bg-red-600 hover:bg-red-700" onClick={handleReworkConfirm}>
                Confirm Rework
              </Button>
            </>
          }
        >
          <textarea
            rows={3}
            value={reworkReason}
            onChange={(e) => setReworkReason(e.target.value)}
            placeholder="Enter mandatory rework reason…"
            className="w-full rounded-[9px] border border-line bg-surface p-3 text-[12.5px] text-ink"
          />
        </Modal>
      ) : null}

      {/* Cancel Modal */}
      {cancelTarget ? (
        <Modal
          title={`Cancel ${cancelTarget.woNumber}`}
          sub="A mandatory cancellation reason is required."
          icon={<XCircle className="size-4" />}
          onClose={() => setCancelTarget(null)}
          footer={
            <>
              <Button variant="secondary" size="sm" className="h-9" onClick={() => setCancelTarget(null)}>
                Back
              </Button>
              <Button variant="primary" size="sm" className="h-9" onClick={handleCancelConfirm}>
                Confirm Cancellation
              </Button>
            </>
          }
        >
          <textarea
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Enter mandatory cancellation reason…"
            className="w-full rounded-[9px] border border-line bg-surface p-3 text-[12.5px] text-ink"
          />
        </Modal>
      ) : null}

      {/* Reopen Modal */}
      {reopenTarget ? (
        <Modal
          title={`Reopen Closed WO ${reopenTarget.woNumber}`}
          sub="Restricted to Manager / IT Admin. Original closure record is retained."
          icon={<FileCheck2 className="size-4" />}
          onClose={() => setReopenTarget(null)}
          footer={
            <>
              <Button variant="secondary" size="sm" className="h-9" onClick={() => setReopenTarget(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" className="h-9" onClick={handleReopenConfirm}>
                Confirm Reopen
              </Button>
            </>
          }
        >
          <textarea
            rows={3}
            value={reopenReason}
            onChange={(e) => setReopenReason(e.target.value)}
            placeholder="Enter mandatory reopen reason…"
            className="w-full rounded-[9px] border border-line bg-surface p-3 text-[12.5px] text-ink"
          />
        </Modal>
      ) : null}
    </div>
  )
}
