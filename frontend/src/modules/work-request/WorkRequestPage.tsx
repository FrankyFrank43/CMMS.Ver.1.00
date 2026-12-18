import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Download,
  FileCheck2,
  FolderTree,
  History,
  Link2,
  Paperclip,
  Plus,
  Search,
  ShieldAlert,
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
import { HierarchyPickerModal } from './HierarchyPickerModal'
import { SearchableSelect, type SelectOption } from './SearchableSelect'
import type { WorkRequest, WrAttachment, WrStatus } from './types'
import {
  createWorkRequestInSupabase,
  fetchWorkRequestsFromSupabase,
  generateWoNumber,
  generateWrNumber,
  loadWorkRequests,
  makeAuditEntry,
  saveWorkRequests,
  updateWorkRequestInSupabase,
} from './workRequestStore'
import {
  calculateSlaDueAt,
  createWorkOrderInSupabase,
  loadWorkOrdersLocal,
  makeWoAuditEntry,
  saveWorkOrdersLocal,
} from '@/modules/work-order/workOrderStore'
import type { WorkOrder } from '@/modules/work-order/types'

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

const WR_DRAFT_KEY = 'cmms-work-request-draft-v1'

const STATUS_TONE: Record<WrStatus, PillTone> = {
  Submitted: 'info',
  'Approved / Converted to WO': 'brand',
  Rejected: 'danger',
  'Completed / Pending Acknowledgement': 'warning',
  'Acknowledged / Closed': 'success',
  Cancelled: 'neutral',
}

function toLocalInputValue(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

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

export function WorkRequestPage() {
  const { profile, demo } = useAuth()
  const { state: workspace } = useWorkspace()
  const { locations } = useLocationStore()
  const { assets } = useAssetStore()

  const locationMap = useMemo(
    () => new Map(locations.map((l) => [l.id, l])),
    [locations],
  )

  function getBreadcrumb(locId: string) {
    const trail: typeof locations = []
    let cur = locationMap.get(locId)
    while (cur) {
      trail.unshift(cur)
      cur = cur.parentId ? locationMap.get(cur.parentId) : undefined
    }
    return trail
  }

  const roleKey = normalizeRoleKey(profile?.role)
  const isQaReadOnly = roleKey === 'viewer'
  const isRequestorOnly = roleKey === 'requester' || roleKey === 'production'
  const canReview =
    isSuperuserRole(profile?.role) ||
    ['manager', 'pem_manager', 'engineering_manager', 'engineer', 'pem_engineer', 'maintenance_engineer', 'supervisor', 'planner', 'champion', 'site_champion'].includes(roleKey)

  const actorName = profile?.full_name || 'Current User'
  const actorId = profile?.id || '00000000-0000-4000-8000-000000000001'
  const actorDepartment =
    workspace.staff.find((s) => s.email.toLowerCase() === (profile?.email ?? '').toLowerCase())?.department ||
    'Production'

  const [workRequests, setWorkRequests] = useState<WorkRequest[]>(() => loadWorkRequests())

  useEffect(() => {
    if (demo) return
    let active = true
    void fetchWorkRequestsFromSupabase().then(({ data: rows, error }) => {
      if (!active) return
      if (error) {
        toast.error(`Failed to load Work Requests from Supabase: ${error}`)
        return
      }
      if (rows) {
        setWorkRequests(rows)
      }
    })
    return () => {
      active = false
    }
  }, [demo])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL')
  const [siteFilter, setSiteFilter] = useState<string>('ALL')

  const [createOpen, setCreateOpen] = useState(false)
  const [selectedWrId, setSelectedWrId] = useState<string | null>(null)
  const [detailTab, setDetailTab] = useState<'details' | 'audit'>('details')

  // Action modals
  const [rejectTarget, setRejectTarget] = useState<WorkRequest | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [cancelTarget, setCancelTarget] = useState<WorkRequest | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [ackTarget, setAckTarget] = useState<WorkRequest | null>(null)
  const [ackRemark, setAckRemark] = useState('')

  // Raise WR form state
  const [eventDate, setEventDate] = useState(() => toLocalInputValue())
  const [siteCode, setSiteCode] = useState('SITE1')
  const [locationId, setLocationId] = useState('')
  const [locationPath, setLocationPath] = useState('')
  const [assetId, setAssetId] = useState('')
  const [assetLabel, setAssetLabel] = useState('')
  const [workType, setWorkType] = useState('')
  const [workGroup, setWorkGroup] = useState('')
  const [priority, setPriority] = useState('')
  const [problemDescription, setProblemDescription] = useState('')
  const [attachments, setAttachments] = useState<WrAttachment[]>([])
  const [formError, setFormError] = useState<string | null>(null)
  const [hierarchyMode, setHierarchyMode] = useState<'location' | 'asset' | null>(null)

  function updateRequests(updater: (prev: WorkRequest[]) => WorkRequest[]) {
    setWorkRequests((prev) => {
      const next = updater(prev)
      saveWorkRequests(next)
      return next
    })
  }

  // Master Data Library options
  const workTypeOptions: SelectOption[] = useMemo(() => {
    const woTypes = (workspace as unknown as { woTypes?: { code: string; name: string; active: boolean }[] }).woTypes ?? []
    const active = woTypes.filter((t) => t.active)
    if (active.length > 0) {
      return active.map((t) => ({ value: t.name, label: t.name, hint: t.code }))
    }
    return [
      { value: 'Corrective', label: 'Corrective', hint: 'CM' },
      { value: 'Preventive', label: 'Preventive', hint: 'PM' },
      { value: 'Safety', label: 'Safety', hint: 'SAF' },
      { value: 'Inspection', label: 'Inspection', hint: 'INS' },
    ]
  }, [workspace])

  const workGroupOptions: SelectOption[] = useMemo(() => {
    const cats = workspace.core.filter((c) => c.type === 'category' && c.status === 'active')
    return cats.map((c) => ({ value: c.name, label: c.name, hint: c.description }))
  }, [workspace.core])

  const priorityOptions: SelectOption[] = useMemo(() => {
    const prios = workspace.core.filter((c) => c.type === 'priority' && c.status === 'active')
    return prios.map((p) => ({
      value: `${p.code} — ${p.name}`,
      label: `${p.code} — ${p.name}`,
      hint: p.description,
    }))
  }, [workspace.core])

  const locationOptions: SelectOption[] = useMemo(() => {
    return locations.map((loc) => {
      const trail = getBreadcrumb(loc.id)
      const path = trail.length > 0 ? trail.map((n) => n.name).join(' > ') : loc.name
      return { value: loc.id, label: `${loc.locationCode} · ${loc.name}`, hint: path }
    })
  }, [locations])

  const assetOptions: SelectOption[] = useMemo(() => {
    return assets.map((ast) => ({
      value: ast.id,
      label: `${ast.id} · ${ast.name}`,
      hint: ast.locationId ? locationMap.get(ast.locationId)?.name ?? '' : '',
    }))
  }, [assets, locationMap])

  function handleLocationChange(locId: string) {
    setLocationId(locId)
    const trail = getBreadcrumb(locId)
    const path = trail.length > 0 ? trail.map((n) => n.name).join(' > ') : locId
    setLocationPath(path)
    setSiteCode(trail[0]?.locationCode ?? 'SITE1')
    // Clear asset if it does not belong to this location
    if (assetId) {
      const ast = assets.find((a) => a.id === assetId)
      if (ast && ast.locationId !== locId) {
        setAssetId('')
        setAssetLabel('')
      }
    }
  }

  function handleAssetChange(astId: string) {
    setAssetId(astId)
    const ast = assets.find((a) => a.id === astId)
    if (!ast) {
      setAssetLabel('')
      return
    }
    setAssetLabel(`${ast.id} · ${ast.name}`)
    if (ast.locationId) {
      const trail = getBreadcrumb(ast.locationId)
      const path = trail.length > 0 ? trail.map((n) => n.name).join(' > ') : ast.locationId
      setLocationId(ast.locationId)
      setLocationPath(path)
      setSiteCode(trail[0]?.locationCode ?? 'SITE1')
    }
  }

  function openCreateModal() {
    try {
      const raw = localStorage.getItem(WR_DRAFT_KEY)
      if (raw) {
        const draft = JSON.parse(raw) as Partial<{
          eventDate: string
          siteCode: string
          locationId: string
          locationPath: string
          assetId: string
          assetLabel: string
          workType: string
          workGroup: string
          priority: string
          problemDescription: string
          attachments: WrAttachment[]
        }>
        setEventDate(draft.eventDate || toLocalInputValue())
        setSiteCode(draft.siteCode || 'SITE1')
        setLocationId(draft.locationId || '')
        setLocationPath(draft.locationPath || '')
        setAssetId(draft.assetId || '')
        setAssetLabel(draft.assetLabel || '')
        setWorkType(draft.workType || '')
        setWorkGroup(draft.workGroup || '')
        setPriority(draft.priority || '')
        setProblemDescription(draft.problemDescription || '')
        setAttachments(Array.isArray(draft.attachments) ? draft.attachments : [])
        setFormError(null)
        setCreateOpen(true)
        return
      }
    } catch {
      // ignore invalid draft
    }
    setEventDate(toLocalInputValue())
    setSiteCode('SITE1')
    setLocationId('')
    setLocationPath('')
    setAssetId('')
    setAssetLabel('')
    setWorkType('')
    setWorkGroup('')
    setPriority('')
    setProblemDescription('')
    setAttachments([])
    setFormError(null)
    setCreateOpen(true)
  }

  function handleSaveDraft() {
    try {
      localStorage.setItem(
        WR_DRAFT_KEY,
        JSON.stringify({
          eventDate,
          siteCode,
          locationId,
          locationPath,
          assetId,
          assetLabel,
          workType,
          workGroup,
          priority,
          problemDescription,
          attachments,
        }),
      )
      toast.success('Work Request draft saved.')
      setCreateOpen(false)
    } catch {
      toast.error('Failed to save draft.')
    }
  }

  function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!locationId || !workType || !workGroup || !priority || !problemDescription.trim() || !eventDate) {
      setFormError('Please complete all mandatory fields (Event Date, Location, Work Type, Work Group, Priority, and Problem Description).')
      return
    }

    const nowIso = new Date().toISOString()
    const eventIso = new Date(eventDate).toISOString()
    const wrNumber = generateWrNumber(workRequests, siteCode, eventIso)

    const newWr: WorkRequest = {
      id: `wr-${Date.now()}`,
      wrNumber,
      siteCode,
      locationId,
      locationPath: locationPath || locationId,
      assetId: assetId || null,
      assetLabel: assetLabel || null,
      requesterId: actorId,
      requesterName: actorName,
      requesterDepartment: actorDepartment,
      eventDate: eventIso,
      submittedAt: nowIso,
      workType,
      workGroup,
      priority,
      problemDescription: problemDescription.trim(),
      attachments,
      status: 'Submitted',
      workOrderId: null,
      rejectionReason: null,
      cancellationReason: null,
      acknowledgedBy: null,
      acknowledgedAt: null,
      acknowledgementRemark: null,
      auditTrail: [
        makeAuditEntry(actorName, 'WR Created', '—', `Submitted (${wrNumber})`),
      ],
    }

    updateRequests((prev) => [newWr, ...prev])
    if (!demo) {
      void createWorkRequestInSupabase(newWr, profile?.id ?? null).then(({ data: saved, error }) => {
        if (error) {
          toast.error(`Supabase save failed: ${error}`)
          return
        }
        if (saved && saved.id !== newWr.id) {
          setWorkRequests((prev) => prev.map((w) => (w.id === newWr.id ? saved : w)))
        }
      })
    }
    try {
      localStorage.removeItem(WR_DRAFT_KEY)
    } catch {
      // ignore
    }
    setCreateOpen(false)
    toast.success(`Work Request ${wrNumber} submitted.`)
  }

  function handleApproveAndConvert(wr: WorkRequest) {
    if (!canReview || isQaReadOnly) return
    const woNumber = generateWoNumber(workRequests, wr.siteCode)
    const audit = makeAuditEntry(
      actorName,
      'Approved & Converted to WO',
      wr.status,
      `Approved / Converted to WO (${woNumber})`,
    )
    updateRequests((prev) =>
      prev.map((item) =>
        item.id === wr.id
          ? {
              ...item,
              status: 'Approved / Converted to WO',
              workOrderId: woNumber,
              auditTrail: [...item.auditTrail, audit],
            }
          : item,
      ),
    )
    if (!demo) {
      void updateWorkRequestInSupabase(
        wr.id,
        { status: 'Approved / Converted to WO', work_order_id: woNumber },
        audit,
        profile?.id ?? null,
      ).then(({ error }) => {
        if (error) toast.error(`Supabase WR update failed: ${error}`)
      })
    }

    const nowIso = new Date().toISOString()
    const newWo: WorkOrder = {
      id: `wo-${Date.now()}`,
      woNumber,
      workRequestId: wr.wrNumber,
      originType: 'WR Conversion',
      siteCode: wr.siteCode,
      locationId: wr.locationId,
      locationPath: wr.locationPath,
      assetId: wr.assetId,
      assetLabel: wr.assetLabel,
      priority: wr.priority,
      dueAt: calculateSlaDueAt(wr.priority, nowIso),
      assignedTo: null,
      assignedTeam: null,
      status: 'Open',
      findings: wr.problemDescription,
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
      attachments: wr.attachments,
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
        makeWoAuditEntry(actorName, 'WO Created from WR', '—', `WR Conversion (${wr.wrNumber})`),
      ],
    }
    saveWorkOrdersLocal([newWo, ...loadWorkOrdersLocal()])
    if (!demo) {
      void createWorkOrderInSupabase(newWo, profile?.id ?? null).then(({ error }) => {
        if (error) toast.error(`Supabase WO insert failed: ${error}`)
      })
    }
    toast.success(`${wr.wrNumber} approved and converted to ${woNumber}.`)
  }

  function handleRejectConfirm() {
    if (!rejectTarget) return
    if (!rejectReason.trim()) {
      toast.error('Rejection reason is mandatory.')
      return
    }
    const reason = rejectReason.trim()
    const audit = makeAuditEntry(actorName, 'WR Rejected', rejectTarget.status, 'Rejected', reason)
    updateRequests((prev) =>
      prev.map((item) =>
        item.id === rejectTarget.id
          ? {
              ...item,
              status: 'Rejected',
              rejectionReason: reason,
              auditTrail: [...item.auditTrail, audit],
            }
          : item,
      ),
    )
    if (!demo) {
      void updateWorkRequestInSupabase(
        rejectTarget.id,
        { status: 'Rejected', rejection_reason: reason },
        audit,
        profile?.id ?? null,
      ).then(({ error }) => {
        if (error) toast.error(`Supabase update failed: ${error}`)
      })
    }
    toast.success(`${rejectTarget.wrNumber} rejected.`)
    setRejectTarget(null)
    setRejectReason('')
  }

  function handleCancelConfirm() {
    if (!cancelTarget) return
    if (!cancelReason.trim()) {
      toast.error('Cancellation reason is mandatory.')
      return
    }
    const reason = cancelReason.trim()
    const audit = makeAuditEntry(actorName, 'WR / Linked WO Cancelled', cancelTarget.status, 'Cancelled', reason)
    updateRequests((prev) =>
      prev.map((item) =>
        item.id === cancelTarget.id
          ? {
              ...item,
              status: 'Cancelled',
              cancellationReason: reason,
              auditTrail: [...item.auditTrail, audit],
            }
          : item,
      ),
    )
    if (!demo) {
      void updateWorkRequestInSupabase(
        cancelTarget.id,
        { status: 'Cancelled', cancellation_reason: reason },
        audit,
        profile?.id ?? null,
      ).then(({ error }) => {
        if (error) toast.error(`Supabase update failed: ${error}`)
      })
    }
    toast.success(`${cancelTarget.wrNumber} cancelled.`)
    setCancelTarget(null)
    setCancelReason('')
  }

  function handleMarkWoClosed(wr: WorkRequest) {
    if (!canReview || isQaReadOnly) return
    if (wr.woPerformedBy && wr.woPerformedBy.toLowerCase() === actorName.toLowerCase()) {
      toast.error('Segregation of Duties: You cannot verify and close work you performed yourself.')
      return
    }
    const audit = makeAuditEntry(
      actorName,
      'WO Verified & Closed',
      wr.status,
      'Completed / Pending Acknowledgement',
    )
    updateRequests((prev) =>
      prev.map((item) =>
        item.id === wr.id
          ? {
              ...item,
              status: 'Completed / Pending Acknowledgement',
              auditTrail: [...item.auditTrail, audit],
            }
          : item,
      ),
    )
    if (!demo) {
      void updateWorkRequestInSupabase(
        wr.id,
        { status: 'Completed / Pending Acknowledgement' },
        audit,
        profile?.id ?? null,
      ).then(({ error }) => {
        if (error) toast.error(`Supabase update failed: ${error}`)
      })
    }
    toast.success(`Linked WO ${wr.workOrderId} verified & closed. Pending Requestor acknowledgement.`)
  }

  function handleAcknowledgeConfirm() {
    if (!ackTarget) return
    const nowIso = new Date().toISOString()
    const remark = ackRemark.trim() || null
    const audit = makeAuditEntry(
      actorName,
      'Requester Completion Acknowledged',
      ackTarget.status,
      'Acknowledged / Closed',
      remark ?? undefined,
    )
    updateRequests((prev) =>
      prev.map((item) =>
        item.id === ackTarget.id
          ? {
              ...item,
              status: 'Acknowledged / Closed',
              acknowledgedBy: actorName,
              acknowledgedAt: nowIso,
              acknowledgementRemark: remark,
              auditTrail: [...item.auditTrail, audit],
            }
          : item,
      ),
    )
    if (!demo) {
      void updateWorkRequestInSupabase(
        ackTarget.id,
        {
          status: 'Acknowledged / Closed',
          acknowledged_by: actorName,
          acknowledged_at: nowIso,
          acknowledgement_remark: remark,
        },
        audit,
        profile?.id ?? null,
      ).then(({ error }) => {
        if (error) toast.error(`Supabase update failed: ${error}`)
      })
    }
    toast.success(`${ackTarget.wrNumber} formally acknowledged and closed.`)
    setAckTarget(null)
    setAckRemark('')
  }

  function handleExportAuditCsv() {
    const rows = [['WR Number', 'Timestamp', 'Actor', 'Action', 'Previous Value', 'New Value', 'Reason']]
    for (const wr of visibleRequests) {
      for (const aud of wr.auditTrail) {
        rows.push([
          wr.wrNumber,
          aud.at,
          aud.by,
          aud.action,
          aud.previousValue,
          aud.newValue,
          aud.reason ?? '',
        ])
      }
    }
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `work-request-audit-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const visibleRequests = useMemo(() => {
    const base = isRequestorOnly
      ? workRequests.filter((w) => w.requesterId === actorId || w.requesterName === actorName)
      : workRequests

    const q = search.trim().toLowerCase()
    return base.filter((w) => {
      if (statusFilter !== 'ALL' && w.status !== statusFilter) return false
      if (priorityFilter !== 'ALL' && w.priority !== priorityFilter) return false
      if (siteFilter !== 'ALL' && w.siteCode !== siteFilter) return false
      if (!q) return true
      return (
        w.wrNumber.toLowerCase().includes(q) ||
        w.problemDescription.toLowerCase().includes(q) ||
        w.locationPath.toLowerCase().includes(q) ||
        (w.assetLabel ?? '').toLowerCase().includes(q) ||
        (w.workOrderId ?? '').toLowerCase().includes(q) ||
        w.requesterName.toLowerCase().includes(q)
      )
    })
  }, [workRequests, isRequestorOnly, actorId, actorName, search, statusFilter, priorityFilter, siteFilter])

  const selectedWr = useMemo(
    () => workRequests.find((w) => w.id === selectedWrId) ?? null,
    [workRequests, selectedWrId],
  )

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="brand-gradient grid size-9 shrink-0 place-items-center rounded-[10px] text-white shadow-sm">
            <ClipboardList className="size-4" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-[17px] font-bold tracking-[-0.02em] text-ink">
              Work Requests
            </h1>
            <p className="truncate text-[12px] text-muted" title={getRoleDisplayLabel(profile?.role)}>
              {getRoleDisplayLabel(profile?.role)} · {isQaReadOnly ? 'Read-Only & Audit Export' : isRequestorOnly ? 'My Submitted Requests' : 'Full Review & Conversion'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportAuditCsv} className="h-9">
            <Download className="size-3.5" />
            Export Audit Trail
          </Button>
          {!isQaReadOnly ? (
            <Button variant="primary" size="sm" onClick={openCreateModal} className="h-9">
              <Plus className="size-3.5" />
              Raise Work Request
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
            placeholder="Search WR#, WO#, asset, location, or description…"
            className="h-9 w-full rounded-[9px] border border-line bg-surface-2 pl-9 pr-3 text-[12.5px] text-ink placeholder:text-faint focus:border-brand focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-[9px] border border-line bg-surface px-3 text-[12.5px] text-ink focus:border-brand focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="Submitted">Submitted</option>
          <option value="Approved / Converted to WO">Approved / Converted to WO</option>
          <option value="Completed / Pending Acknowledgement">Completed / Pending Acknowledgement</option>
          <option value="Acknowledged / Closed">Acknowledged / Closed</option>
          <option value="Rejected">Rejected</option>
          <option value="Cancelled">Cancelled</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="h-9 rounded-[9px] border border-line bg-surface px-3 text-[12.5px] text-ink focus:border-brand focus:outline-none"
        >
          <option value="ALL">All Priorities</option>
          {priorityOptions.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>

        <select
          value={siteFilter}
          onChange={(e) => setSiteFilter(e.target.value)}
          className="h-9 rounded-[9px] border border-line bg-surface px-3 text-[12.5px] text-ink focus:border-brand focus:outline-none"
        >
          <option value="ALL">All Sites</option>
          <option value="SITE1">SITE1</option>
          <option value="SITE2">SITE2</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-[12px] border border-line bg-surface">
        <table className="w-full min-w-[920px] border-collapse text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-line bg-surface-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <th className="px-3.5 py-2.5">WR Number</th>
              <th className="px-3.5 py-2.5">Target Location / Asset</th>
              <th className="px-3.5 py-2.5">Type &amp; Group</th>
              <th className="px-3.5 py-2.5">Priority</th>
              <th className="px-3.5 py-2.5">Requester</th>
              <th className="px-3.5 py-2.5">Status</th>
              <th className="px-3.5 py-2.5">Linked WO</th>
              <th className="px-3.5 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {visibleRequests.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-muted">
                  No Work Requests match the current filters.
                </td>
              </tr>
            ) : (
              visibleRequests.map((wr) => {
                const isOriginalRequester = wr.requesterId === actorId || wr.requesterName === actorName
                return (
                  <tr
                    key={wr.id}
                    onClick={() => {
                      setSelectedWrId(wr.id)
                      setDetailTab('details')
                    }}
                    className="cursor-pointer transition-colors hover:bg-surface-2/70"
                  >
                    <td className="px-3.5 py-3 font-mono text-[12px] font-semibold text-ink whitespace-nowrap">
                      {wr.wrNumber}
                    </td>
                    <td className="max-w-[260px] px-3.5 py-3">
                      <div className="truncate font-medium text-ink" title={wr.locationPath}>
                        {wr.locationPath}
                      </div>
                      {wr.assetLabel ? (
                        <div className="truncate text-[11px] text-muted" title={wr.assetLabel}>
                          {wr.assetLabel}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="truncate font-medium text-ink">{wr.workType}</div>
                      <div className="truncate text-[11px] text-muted">{wr.workGroup}</div>
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap">
                      <Pill tone={wr.priority.startsWith('P1') ? 'danger' : wr.priority.startsWith('P2') ? 'warning' : 'neutral'}>
                        {wr.priority}
                      </Pill>
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="truncate font-medium text-ink">{wr.requesterName}</div>
                      <div className="truncate text-[11px] text-muted">{wr.requesterDepartment}</div>
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap">
                      <Pill tone={STATUS_TONE[wr.status]}>{wr.status}</Pill>
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap font-mono text-[11.5px] text-brand">
                      {wr.workOrderId ? (
                        <span className="inline-flex items-center gap-1">
                          <Link2 className="size-3" />
                          {wr.workOrderId}
                        </span>
                      ) : (
                        <span className="text-faint">—</span>
                      )}
                    </td>
                    <td className="px-3.5 py-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5">
                        {canReview && !isQaReadOnly && wr.status === 'Submitted' ? (
                          <>
                            <Button size="sm" variant="primary" className="h-7 px-2 text-[11px]" onClick={() => handleApproveAndConvert(wr)}>
                              Approve &amp; WO
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              className="h-7 px-2 text-[11px] text-red-600"
                              onClick={() => {
                                setRejectTarget(wr)
                                setRejectReason('')
                              }}
                            >
                              Reject
                            </Button>
                          </>
                        ) : null}

                        {canReview && !isQaReadOnly && wr.status === 'Approved / Converted to WO' ? (
                          <Button size="sm" variant="secondary" className="h-7 px-2 text-[11px]" onClick={() => handleMarkWoClosed(wr)}>
                            Verify &amp; Close WO
                          </Button>
                        ) : null}

                        {!isQaReadOnly &&
                        isOriginalRequester &&
                        wr.status === 'Completed / Pending Acknowledgement' ? (
                          <Button
                            size="sm"
                            variant="primary"
                            className="h-7 px-2 text-[11px]"
                            onClick={() => {
                              setAckTarget(wr)
                              setAckRemark('')
                            }}
                          >
                            Acknowledge
                          </Button>
                        ) : null}

                        {canReview &&
                        !isQaReadOnly &&
                        (wr.status === 'Submitted' || wr.status === 'Approved / Converted to WO') ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="h-7 px-2 text-[11px]"
                            onClick={() => {
                              setCancelTarget(wr)
                              setCancelReason('')
                            }}
                          >
                            Cancel
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Raise Work Request Right-Side Drawer */}
      {createOpen ? (
        <Drawer
          side="right"
          title="Raise Work Request"
          sub={`Auto-generated WR#: ${generateWrNumber(workRequests, siteCode, eventDate || new Date().toISOString())}`}
          onClose={() => setCreateOpen(false)}
          footer={
            <>
              <Button variant="secondary" size="sm" className="h-9" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button variant="secondary" size="sm" className="h-9" onClick={handleSaveDraft}>
                Save
              </Button>
              <Button variant="primary" size="sm" className="h-9" onClick={handleCreateSubmit}>
                Submit Work Request
              </Button>
            </>
          }
        >
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            {formError ? (
              <div className="flex items-start gap-2 rounded-[9px] border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{formError}</span>
              </div>
            ) : null}

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Requester</label>
                <input
                  type="text"
                  value={actorName}
                  disabled
                  className="h-9 w-full rounded-[9px] border border-line bg-surface-2 px-3 text-[12.5px] text-muted"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Department</label>
                <input
                  type="text"
                  value={actorDepartment}
                  disabled
                  className="h-9 w-full rounded-[9px] border border-line bg-surface-2 px-3 text-[12.5px] text-muted"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">
                  Event Date &amp; Time <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="h-9 w-full rounded-[9px] border border-line bg-surface px-3 text-[12.5px] text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            {/* Location (Mandatory) + Hierarchy Tree Button */}
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">
                Location <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-2">
                <SearchableSelect
                  value={locationId}
                  onChange={handleLocationChange}
                  options={locationOptions}
                  placeholder="Search & select location…"
                  searchPlaceholder="Search location by code or name…"
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setHierarchyMode('location')}
                  title="Pick Location from Hierarchy Tree"
                  className="h-9 shrink-0 px-3"
                >
                  <FolderTree className="size-4 text-brand" />
                  Tree
                </Button>
              </div>
              {locationPath ? (
                <p className="mt-1 truncate text-[11px] text-muted" title={locationPath}>
                  Hierarchy: {locationPath}
                </p>
              ) : null}
            </div>

            {/* Asset (Optional) + Hierarchy Tree Button */}
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">
                Asset <span className="text-[11px] font-normal text-muted">(Optional — auto-populates parent location)</span>
              </label>
              <div className="flex items-center gap-2">
                <SearchableSelect
                  value={assetId}
                  onChange={handleAssetChange}
                  options={assetOptions}
                  placeholder="Search & select asset (optional)…"
                  searchPlaceholder="Search asset by code or name…"
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setHierarchyMode('asset')}
                  title="Pick Asset from Hierarchy Tree"
                  className="h-9 shrink-0 px-3"
                >
                  <FolderTree className="size-4 text-emerald-600" />
                  Tree
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">
                  Work Type <span className="text-red-500">*</span>
                </label>
                <SearchableSelect
                  value={workType}
                  onChange={setWorkType}
                  options={workTypeOptions}
                  placeholder="Select work type…"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">
                  Work Group <span className="text-red-500">*</span>
                </label>
                <SearchableSelect
                  value={workGroup}
                  onChange={setWorkGroup}
                  options={workGroupOptions}
                  placeholder="Select work group…"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">
                  Priority <span className="text-red-500">*</span>
                </label>
                <SearchableSelect
                  value={priority}
                  onChange={setPriority}
                  options={priorityOptions}
                  placeholder="Select priority…"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">
                Problem Description <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                value={problemDescription}
                onChange={(e) => setProblemDescription(e.target.value)}
                placeholder="Describe the issue, symptoms, and any immediate safety/production impact…"
                className="w-full rounded-[9px] border border-line bg-surface p-3 text-[12.5px] text-ink placeholder:text-faint focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">
                Attachments <span className="text-[11px] font-normal text-muted">(Optional)</span>
              </label>
              <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[9px] border border-dashed border-line-strong bg-surface-2 px-3 text-[12px] text-ink hover:border-brand">
                <Paperclip className="size-3.5 text-muted" />
                <span>Add file(s)</span>
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? [])
                    if (files.length === 0) return
                    setAttachments((prev) => [
                      ...prev,
                      ...files.map((f) => ({
                        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                        name: f.name,
                        sizeLabel: `${Math.max(1, Math.round(f.size / 1024))} KB`,
                      })),
                    ])
                  }}
                />
              </label>
              {attachments.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {attachments.map((att) => (
                    <span
                      key={att.id}
                      className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface-2 px-2 py-1 text-[11px] text-ink"
                    >
                      {att.name} ({att.sizeLabel})
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </form>
        </Drawer>
      ) : null}

      {/* Hierarchy Picker Modal */}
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

      {/* WR Detail & Audit Trail Right-Side Drawer */}
      {selectedWr ? (
        <Drawer
          side="right"
          title={selectedWr.wrNumber}
          sub={`${selectedWr.workType} · ${selectedWr.workGroup} · ${selectedWr.priority}`}
          onClose={() => setSelectedWrId(null)}
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-line pb-2">
              <button
                type="button"
                onClick={() => setDetailTab('details')}
                className={cn(
                  'rounded-[8px] px-3 py-1.5 text-[12px] font-semibold transition-colors',
                  detailTab === 'details' ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink',
                )}
              >
                Request Details
              </button>
              <button
                type="button"
                onClick={() => setDetailTab('audit')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[12px] font-semibold transition-colors',
                  detailTab === 'audit' ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink',
                )}
              >
                <History className="size-3.5" />
                Immutable Audit Trail ({selectedWr.auditTrail.length})
              </button>
            </div>

            {detailTab === 'details' ? (
              <div className="space-y-3 text-[12.5px]">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone={STATUS_TONE[selectedWr.status]}>{selectedWr.status}</Pill>
                  {selectedWr.workOrderId ? (
                    <Pill tone="brand">Linked WO: {selectedWr.workOrderId}</Pill>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-[10px] border border-line bg-surface-2 p-3 sm:grid-cols-2">
                  <div>
                    <div className="text-[11px] text-muted">Requester &amp; Department</div>
                    <div className="font-semibold text-ink">
                      {selectedWr.requesterName} ({selectedWr.requesterDepartment})
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-muted">Event Date / Submitted At</div>
                    <div className="font-semibold text-ink">
                      {formatDateTime(selectedWr.eventDate)} / {formatDateTime(selectedWr.submittedAt)}
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <div className="text-[11px] text-muted">Location Hierarchy</div>
                    <div className="font-semibold text-ink">{selectedWr.locationPath}</div>
                  </div>
                  {selectedWr.assetLabel ? (
                    <div className="sm:col-span-2">
                      <div className="text-[11px] text-muted">Target Asset</div>
                      <div className="font-semibold text-ink">{selectedWr.assetLabel}</div>
                    </div>
                  ) : null}
                </div>

                <div>
                  <div className="mb-1 text-[11px] font-semibold uppercase text-muted">Problem Description</div>
                  <p className="rounded-[10px] border border-line bg-surface p-3 text-ink">
                    {selectedWr.problemDescription}
                  </p>
                </div>

                {selectedWr.rejectionReason ? (
                  <div className="rounded-[10px] border border-red-200 bg-red-50 p-3 text-red-800">
                    <div className="text-[11px] font-semibold uppercase">Rejection Reason</div>
                    <div>{selectedWr.rejectionReason}</div>
                  </div>
                ) : null}

                {selectedWr.cancellationReason ? (
                  <div className="rounded-[10px] border border-line bg-surface-2 p-3 text-ink">
                    <div className="text-[11px] font-semibold uppercase text-muted">Cancellation Reason</div>
                    <div>{selectedWr.cancellationReason}</div>
                  </div>
                ) : null}

                {selectedWr.acknowledgedAt ? (
                  <div className="rounded-[10px] border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase">
                      <CheckCircle2 className="size-3.5" />
                      Completion Acknowledged
                    </div>
                    <div className="mt-1">
                      By <b>{selectedWr.acknowledgedBy}</b> on {formatDateTime(selectedWr.acknowledgedAt)}
                      {selectedWr.acknowledgementRemark ? ` — "${selectedWr.acknowledgementRemark}"` : ''}
                    </div>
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
                  {selectedWr.auditTrail.map((entry) => (
                    <div key={entry.id} className="flex flex-col gap-1 p-3 text-[12px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-ink">{entry.action}</span>
                        <span className="text-[11px] text-muted">{formatDateTime(entry.at)}</span>
                      </div>
                      <div className="text-muted">
                        By <b className="text-ink">{entry.by}</b> · {entry.previousValue} →{' '}
                        <span className="font-medium text-ink">{entry.newValue}</span>
                      </div>
                      {entry.reason ? (
                        <div className="text-[11.5px] text-ink">Reason: {entry.reason}</div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Drawer>
      ) : null}

      {/* Reject Modal */}
      {rejectTarget ? (
        <Modal
          title={`Reject ${rejectTarget.wrNumber}`}
          sub="A mandatory rejection reason is required and recorded in the audit trail."
          icon={<XCircle className="size-4 text-red-600" />}
          onClose={() => setRejectTarget(null)}
          footer={
            <>
              <Button variant="secondary" size="sm" className="h-9" onClick={() => setRejectTarget(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" className="h-9 bg-red-600 hover:bg-red-700" onClick={handleRejectConfirm}>
                Confirm Rejection
              </Button>
            </>
          }
        >
          <textarea
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Enter mandatory rejection reason…"
            className="w-full rounded-[9px] border border-line bg-surface p-3 text-[12.5px] text-ink focus:border-brand focus:outline-none"
          />
        </Modal>
      ) : null}

      {/* Cancel Modal */}
      {cancelTarget ? (
        <Modal
          title={`Cancel ${cancelTarget.wrNumber}`}
          sub="Record and history are preserved. A mandatory cancellation reason is required."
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
            className="w-full rounded-[9px] border border-line bg-surface p-3 text-[12.5px] text-ink focus:border-brand focus:outline-none"
          />
        </Modal>
      ) : null}

      {/* Requestor Acknowledgement Modal */}
      {ackTarget ? (
        <Modal
          title={`Acknowledge Completion — ${ackTarget.wrNumber}`}
          sub={`Linked Work Order: ${ackTarget.workOrderId ?? '—'}`}
          icon={<FileCheck2 className="size-4 text-emerald-600" />}
          onClose={() => setAckTarget(null)}
          footer={
            <>
              <Button variant="secondary" size="sm" className="h-9" onClick={() => setAckTarget(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" className="h-9" onClick={handleAcknowledgeConfirm}>
                Confirm Acknowledgement
              </Button>
            </>
          }
        >
          <div className="space-y-3">
            <p className="text-[12.5px] text-muted">
              By acknowledging, you confirm that the completed work has been inspected and accepted.
            </p>
            <textarea
              rows={3}
              value={ackRemark}
              onChange={(e) => setAckRemark(e.target.value)}
              placeholder="Optional acknowledgement remark…"
              className="w-full rounded-[9px] border border-line bg-surface p-3 text-[12.5px] text-ink focus:border-brand focus:outline-none"
            />
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
