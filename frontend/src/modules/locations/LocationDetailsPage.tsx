import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Box,
  Edit3,
  Plus,
  Power,
  Printer,
  QrCode,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/auth-context'
import { useWorkspace } from '@/modules/shared/workspace-context'
import {
  getLocationPath,
  getLocationPathString,
  isMissingExpectedAsset,
  useLocationStore,
} from '@/store/locationStore'
import { cn } from '@/lib/utils'
import { canEditLocations } from './LocationsLayout'
import { LocationFormModal } from './LocationFormModal'
import { ReauthModal } from './ReauthModal'

type DetailTab = 'overview' | 'children' | 'assets' | 'work' | 'audit'

export function LocationDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { locations, deactivateLocation, reactivateLocation } = useLocationStore()
  const { state: workspace, update: updateWorkspace } = useWorkspace()
  const { profile } = useAuth()
  const editable = canEditLocations(profile?.role)

  const [tab, setTab] = useState<DetailTab>('overview')
  const [editOpen, setEditOpen] = useState(false)
  const [addChildOpen, setAddChildOpen] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)
  const [reauthToggleOpen, setReauthToggleOpen] = useState(false)

  const node = locations.find((l) => l.id === id)

  const path = useMemo(() => (node ? getLocationPath(node.id, locations) : []), [node, locations])
  const children = useMemo(
    () => (node ? locations.filter((l) => l.parentId === node.id) : []),
    [node, locations],
  )
  const owner = useMemo(
    () => (node ? workspace.staff.find((s) => s.id === node.ownerId) : undefined),
    [node, workspace.staff],
  )
  const problemTemplate = useMemo(
    () =>
      node?.problemDescriptionTemplateId
        ? workspace.problemTemplates.find((t) => t.id === node.problemDescriptionTemplateId)
        : undefined,
    [node, workspace.problemTemplates],
  )
  const auditEntries = useMemo(
    () =>
      node
        ? workspace.auditLog.filter(
            (entry) =>
              entry.detail.includes(node.locationCode) || entry.detail.includes(node.name),
          )
        : [],
    [node, workspace.auditLog],
  )

  if (!node) {
    return (
      <div className="rounded-[14px] border border-line bg-surface p-8 text-center">
        <p className="text-[14px] font-bold text-ink">Location not found</p>
        <button
          type="button"
          onClick={() => navigate('/locations/list')}
          className="mt-3 rounded-[9px] bg-brand px-3.5 py-1.5 text-[12px] font-semibold text-white"
        >
          Back to Location List
        </button>
      </div>
    )
  }

  const missingAsset = isMissingExpectedAsset(node)

  function handleConfirmToggle(reason: string) {
    if (!node) return
    const actorName = profile?.full_name ?? 'System User'
    const isDeactivating = node.status === 'Active'
    if (isDeactivating) deactivateLocation(node.id, actorName)
    else reactivateLocation(node.id, actorName)

    updateWorkspace(
      () => {},
      {
        module: 'Locations',
        entity: `${node.locationCode} · ${node.name}`,
        action: isDeactivating ? 'Deactivated' : 'Reactivated',
        detail: reason,
      },
      {
        module: 'Locations',
        event: 'status',
        reference: node.locationCode,
        detail: `${node.locationCode} · ${node.name} ${isDeactivating ? 'deactivated' : 'reactivated'}: ${reason}`,
        reason,
      },
    )
    toast.success(`${node.locationCode} ${isDeactivating ? 'deactivated' : 'reactivated'}`)
    setReauthToggleOpen(false)
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="rounded-[14px] border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
          <button
            type="button"
            onClick={() => navigate('/locations/list')}
            className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
          >
            <ArrowLeft className="size-3.5" />
            Locations
          </button>
          {path.map((p) => (
            <span key={p.id} className="inline-flex items-center gap-1.5">
              <span>/</span>
              <button
                type="button"
                onClick={() => navigate(`/locations/${p.id}`)}
                className="hover:text-ink"
              >
                {p.name}
              </button>
            </span>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[20px] font-bold text-ink">
                {node.locationCode} · {node.name}
              </h1>
              <span className="rounded-md bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand">
                {node.level}
              </span>
              <span className="rounded-md bg-surface-3 px-2 py-0.5 text-[11px] font-semibold text-ink">
                {node.operationalStatus}
              </span>
              <span className="rounded-md border border-line px-2 py-0.5 text-[11px] font-semibold text-muted">
                {node.criticality} Criticality
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-line bg-surface-2 px-3 text-[12px] font-semibold text-ink hover:bg-surface-3"
            >
              <QrCode className="size-3.5" />
              QR Label
            </button>
            {editable ? (
              <>
                {node.level !== 'Functional Location' ? (
                  <button
                    type="button"
                    onClick={() => setAddChildOpen(true)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-line bg-surface-2 px-3 text-[12px] font-semibold text-ink hover:bg-surface-3"
                  >
                    <Plus className="size-3.5" />
                    Add Child
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-brand px-3 text-[12px] font-semibold text-white hover:opacity-95"
                >
                  <Edit3 className="size-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setReauthToggleOpen(true)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-red-500/30 px-3 text-[12px] font-semibold text-red-600 hover:bg-red-500/10"
                >
                  <Power className="size-3.5" />
                  {node.status === 'Active' ? 'Deactivate' : 'Reactivate'}
                </button>
              </>
            ) : null}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-line pb-2">
        {(
          [
            ['overview', 'Overview & Config'],
            ['children', `Child Locations (${children.length})`],
            ['assets', 'Assigned Assets'],
            ['work', 'Related Work & PTW'],
            ['audit', `Audit Trail (${auditEntries.length})`],
          ] as [DetailTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              'rounded-[9px] px-3 py-1.5 text-[12px] font-semibold',
              tab === key ? 'bg-brand text-white' : 'text-muted hover:bg-surface-3 hover:text-ink',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'overview' ? (
        <div className="grid gap-4 rounded-[14px] border border-line bg-surface p-4 sm:grid-cols-2">
          <div>
            <p className="text-[11px] text-muted">Department</p>
            <p className="text-[13px] font-semibold text-ink">{node.department}</p>
          </div>
          <div>
            <p className="text-[11px] text-muted">Location Owner</p>
            <p className="text-[13px] font-semibold text-ink">{owner?.name ?? node.ownerId}</p>
          </div>
          <div>
            <p className="text-[11px] text-muted">WR Selectable Area</p>
            <p className="text-[13px] font-semibold text-ink">
              {node.isWrSelectableArea ? 'Yes — Visible in Work Request intake' : 'No'}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted">Linked Problem Description Template</p>
            <p className="text-[13px] font-semibold text-ink">
              {problemTemplate ? problemTemplate.name : 'None linked'}
            </p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-[11px] text-muted">Notes</p>
            <p className="text-[13px] text-ink">{node.notes || '—'}</p>
          </div>
        </div>
      ) : null}

      {tab === 'children' ? (
        <div className="rounded-[14px] border border-line bg-surface p-4">
          {children.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-muted">No child locations under this node.</p>
          ) : (
            <div className="space-y-2">
              {children.map((child) => (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => navigate(`/locations/${child.id}`)}
                  className="flex w-full items-center justify-between rounded-[10px] border border-line bg-surface-2 px-3 py-2.5 text-left hover:border-brand/40"
                >
                  <div>
                    <p className="text-[12.5px] font-semibold text-ink">
                      {child.locationCode} · {child.name}
                    </p>
                    <p className="text-[11px] text-muted">{child.level}</p>
                  </div>
                  <span className="text-[11.5px] font-semibold text-brand">Open →</span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {tab === 'assets' ? (
        <div className="rounded-[14px] border border-line bg-surface p-4">
          {missingAsset ? (
            <div className="flex items-start gap-3 rounded-[12px] border border-red-500/40 bg-red-500/10 p-4">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-600" />
              <div>
                <p className="text-[13.5px] font-bold text-red-700 dark:text-red-400">
                  Missing Expected Asset
                </p>
                <p className="mt-0.5 text-[12px] text-muted">
                  This active Functional Location expects an installed asset, but no asset is currently assigned.
                </p>
              </div>
            </div>
          ) : node.installedAssetId ? (
            <div className="flex items-center gap-3 rounded-[12px] border border-line bg-surface-2 p-4">
              <Box className="size-5 text-brand" />
              <div>
                <p className="text-[13px] font-bold text-ink">
                  {node.installedAssetId} · {node.installedAssetName}
                </p>
                <p className="text-[11.5px] text-muted">Installed in {node.locationCode}</p>
              </div>
            </div>
          ) : (
            <p className="py-6 text-center text-[12px] text-muted">
              No asset slot configured for this {node.level}.
            </p>
          )}
        </div>
      ) : null}

      {tab === 'work' ? (
        <div className="grid gap-3 rounded-[14px] border border-line bg-surface p-4 sm:grid-cols-4">
          <div className="rounded-[10px] border border-line bg-surface-2 p-3">
            <p className="text-[11px] text-muted">Open Work Requests</p>
            <p className="mt-1 text-[18px] font-bold text-ink">{node.openWrCount}</p>
          </div>
          <div className="rounded-[10px] border border-line bg-surface-2 p-3">
            <p className="text-[11px] text-muted">Open Work Orders</p>
            <p className="mt-1 text-[18px] font-bold text-ink">{node.openWoCount}</p>
          </div>
          <div className="rounded-[10px] border border-line bg-surface-2 p-3">
            <p className="text-[11px] text-muted">Overdue PMs</p>
            <p className="mt-1 text-[18px] font-bold text-ink">{node.overduePmCount}</p>
          </div>
          <div className="rounded-[10px] border border-line bg-surface-2 p-3">
            <p className="text-[11px] text-muted">Active PTWs</p>
            <p className="mt-1 text-[18px] font-bold text-ink">{node.activePtwCount}</p>
          </div>
        </div>
      ) : null}

      {tab === 'audit' ? (
        <div className="rounded-[14px] border border-line bg-surface p-4">
          {auditEntries.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-muted">No audit entries recorded for this location yet.</p>
          ) : (
            <div className="space-y-2">
              {auditEntries.map((entry) => (
                <div key={entry.id} className="rounded-[10px] border border-line bg-surface-2 px-3 py-2">
                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <span className="font-semibold text-ink">{entry.actor}</span>
                    <span>{new Date(entry.at).toLocaleString()}</span>
                  </div>
                  <p className="mt-0.5 text-[12px] text-ink">{entry.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* QR Code Label Modal */}
      {qrOpen ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close QR modal"
            onClick={() => setQrOpen(false)}
            className="absolute inset-0 bg-[#020617]/60 backdrop-blur-sm"
          />
          <div className="animate-pop relative w-full max-w-[380px] rounded-[16px] border border-line bg-surface p-5 text-center shadow-[var(--shadow-lg)]">
            <button
              type="button"
              onClick={() => setQrOpen(false)}
              className="absolute right-3 top-3 grid size-7 place-items-center rounded-lg text-faint hover:bg-surface-3 hover:text-ink"
            >
              <X className="size-4" />
            </button>
            <div className="mx-auto grid size-36 place-items-center rounded-[12px] border-2 border-dashed border-line bg-white p-3 text-slate-900">
              <QrCode className="size-24" />
            </div>
            <p className="mt-3 font-mono text-[14px] font-bold text-ink">{node.locationCode}</p>
            <p className="text-[13px] font-semibold text-ink">{node.name}</p>
            <p className="mt-1 text-[11px] text-muted">{getLocationPathString(node.id, locations)}</p>
            <button
              type="button"
              onClick={() => window.print()}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-brand px-4 text-[12.5px] font-semibold text-white"
            >
              <Printer className="size-3.5" />
              Print Label
            </button>
          </div>
        </div>
      ) : null}

      {editOpen ? (
        <LocationFormModal
          open={editOpen}
          editingNode={node}
          defaultParentId={node.parentId}
          onClose={() => setEditOpen(false)}
        />
      ) : null}

      {addChildOpen ? (
        <LocationFormModal
          open={addChildOpen}
          defaultParentId={node.id}
          onClose={() => setAddChildOpen(false)}
        />
      ) : null}

      <ReauthModal
        open={reauthToggleOpen}
        title={node.status === 'Active' ? 'Deactivate Location' : 'Reactivate Location'}
        description={`Confirm status change for ${node.locationCode}.`}
        onCancel={() => setReauthToggleOpen(false)}
        onConfirm={handleConfirmToggle}
      />
    </div>
  )
}
