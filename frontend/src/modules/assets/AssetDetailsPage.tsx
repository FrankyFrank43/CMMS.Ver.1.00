import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Printer, QrCode, ShieldAlert, X } from 'lucide-react'
import { useWorkspace } from '@/modules/shared/workspace-context'
import { useAssetStore } from '@/store/assetStore'
import { cn } from '@/lib/utils'

type AssetTab = 'overview' | 'lifecycle' | 'maintenance' | 'bom' | 'docs' | 'audit'

export function AssetDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { assets, operations } = useAssetStore()
  const { state: workspace } = useWorkspace()

  const [tab, setTab] = useState<AssetTab>('overview')
  const [qrOpen, setQrOpen] = useState(false)

  const asset = assets.find((a) => a.id === id)

  const owner = useMemo(
    () => (asset ? workspace.staff.find((s) => s.id === asset.ownerId) : undefined),
    [asset, workspace.staff],
  )
  const faultTemplate = useMemo(
    () =>
      asset?.faultCodeTemplateId
        ? workspace.faultTemplates.find((f) => f.id === asset.faultCodeTemplateId)
        : undefined,
    [asset, workspace.faultTemplates],
  )
  const assetOps = useMemo(
    () => (asset ? operations.filter((o) => o.assetId === asset.id) : []),
    [asset, operations],
  )
  const auditEntries = useMemo(
    () =>
      asset
        ? workspace.auditLog.filter(
            (e) => e.detail.includes(asset.assetId) || e.detail.includes(asset.name),
          )
        : [],
    [asset, workspace.auditLog],
  )

  if (!asset) {
    return (
      <div className="rounded-[14px] border border-line bg-surface p-8 text-center">
        <p className="text-[14px] font-bold text-ink">Asset not found</p>
        <button
          type="button"
          onClick={() => navigate('/assets/list')}
          className="mt-3 rounded-[9px] bg-brand px-3.5 py-1.5 text-[12px] font-semibold text-white"
        >
          Back to Asset List
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {asset.status === 'Disposed' ? (
        <div className="flex items-center gap-2.5 rounded-[12px] border border-red-500/40 bg-red-500/10 px-4 py-3 text-[12.5px] font-semibold text-red-700 dark:text-red-400">
          <ShieldAlert className="size-4 shrink-0" />
          Disposed Asset — Historical records preserved; new work creation is blocked.
        </div>
      ) : null}

      {/* Header */}
      <div className="rounded-[14px] border border-line bg-surface p-4">
        <button
          type="button"
          onClick={() => navigate('/assets/list')}
          className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand hover:underline"
        >
          <ArrowLeft className="size-3.5" />
          Back to Asset List
        </button>

        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[20px] font-bold text-ink">
                {asset.assetId} · {asset.name}
              </h1>
              <span className="rounded-md bg-brand/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-brand">
                {asset.sapCode}
              </span>
              <span className="rounded-md bg-surface-3 px-2 py-0.5 text-[11px] font-semibold text-ink">
                {asset.status}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/locations/${asset.locationId}`)}
              className="mt-1 text-[12px] text-muted hover:text-brand"
            >
              {asset.locationPath}
            </button>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-line bg-surface-2 px-3 text-[12px] font-semibold text-ink hover:bg-surface-3"
            >
              <QrCode className="size-3.5" />
              QR Label
            </button>
            <button
              type="button"
              onClick={() => navigate('/assets/operations')}
              className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-brand px-3 text-[12px] font-semibold text-white"
            >
              New Operation
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-line pb-2">
        {(
          [
            ['overview', 'Overview & Specs'],
            ['lifecycle', `Operations & Life Cycle (${asset.lifecycleHistory.length})`],
            ['maintenance', 'Maintenance & PM'],
            ['bom', `Spare Parts / BOM (${asset.bomParts.length})`],
            ['docs', `Documents (${asset.documents.length})`],
            ['audit', `Audit Trail (${auditEntries.length})`],
          ] as [AssetTab, string][]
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

      {tab === 'overview' ? (
        <div className="grid gap-4 rounded-[14px] border border-line bg-surface p-4 sm:grid-cols-2">
          <div>
            <p className="text-[11px] text-muted">Category &amp; Classification</p>
            <p className="text-[13px] font-semibold text-ink">
              {asset.category} · {asset.classification}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted">Brand / Model / Serial</p>
            <p className="text-[13px] font-semibold text-ink">
              {asset.brand} {asset.model} ({asset.serialNumber || '—'})
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted">Owner</p>
            <p className="text-[13px] font-semibold text-ink">{owner?.name ?? asset.ownerId}</p>
          </div>
          <div>
            <p className="text-[11px] text-muted">Fault Code Template</p>
            <p className="text-[13px] font-semibold text-ink">
              {faultTemplate ? faultTemplate.name : 'None'}
            </p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-[11px] text-muted">Technical Specifications</p>
            <p className="text-[13px] text-ink">{asset.technicalSpecs || '—'}</p>
          </div>
        </div>
      ) : null}

      {tab === 'lifecycle' ? (
        <div className="space-y-3 rounded-[14px] border border-line bg-surface p-4">
          {assetOps.length > 0 ? (
            <div>
              <p className="mb-2 text-[12px] font-bold text-ink">Asset Operations</p>
              {assetOps.map((op) => (
                <div key={op.id} className="mb-1.5 rounded-lg border border-line bg-surface-2 px-3 py-2 text-[12px]">
                  <b>{op.operationNo}</b> · {op.type} ({op.status}) — {op.reason}
                </div>
              ))}
            </div>
          ) : null}
          <div>
            <p className="mb-2 text-[12px] font-bold text-ink">Life Cycle Timeline</p>
            {asset.lifecycleHistory.length === 0 ? (
              <p className="text-[12px] text-muted">No lifecycle events yet.</p>
            ) : (
              asset.lifecycleHistory.map((h) => (
                <div key={h.id} className="mb-2 rounded-lg border border-line bg-surface-2 px-3 py-2 text-[12px]">
                  <span className="font-semibold text-brand">{h.type}</span> ·{' '}
                  {new Date(h.date).toLocaleDateString()} — {h.reason}
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}

      {tab === 'maintenance' ? (
        <div className="grid gap-3 rounded-[14px] border border-line bg-surface p-4 sm:grid-cols-3">
          <div className="rounded-[10px] border border-line bg-surface-2 p-3">
            <p className="text-[11px] text-muted">Open Work Orders</p>
            <p className="mt-1 text-[18px] font-bold text-ink">{asset.openWoCount}</p>
          </div>
          <div className="rounded-[10px] border border-line bg-surface-2 p-3">
            <p className="text-[11px] text-muted">Breakdowns (30d)</p>
            <p className="mt-1 text-[18px] font-bold text-ink">{asset.breakdownCount30d}</p>
          </div>
          <div className="rounded-[10px] border border-line bg-surface-2 p-3">
            <p className="text-[11px] text-muted">Downtime (30d)</p>
            <p className="mt-1 text-[18px] font-bold text-ink">{asset.downtimeHours30d}h</p>
          </div>
        </div>
      ) : null}

      {tab === 'bom' ? (
        <div className="rounded-[14px] border border-line bg-surface p-4">
          {asset.bomParts.length === 0 ? (
            <p className="text-[12px] text-muted">No spare parts linked to this asset.</p>
          ) : (
            <div className="space-y-2">
              {asset.bomParts.map((p) => (
                <div key={p.partNo} className="flex justify-between rounded-lg border border-line bg-surface-2 px-3 py-2 text-[12px]">
                  <span>
                    <b className="font-mono">{p.partNo}</b> · {p.description}
                  </span>
                  <span className="font-semibold">
                    {p.qty} {p.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {tab === 'docs' ? (
        <div className="rounded-[14px] border border-line bg-surface p-4">
          {asset.documents.length === 0 ? (
            <p className="text-[12px] text-muted">No documents uploaded.</p>
          ) : (
            <div className="space-y-2">
              {asset.documents.map((d) => (
                <div key={d.id} className="flex items-center justify-between rounded-lg border border-line bg-surface-2 px-3 py-2 text-[12px]">
                  <span>
                    <b>{d.name}</b> ({d.type})
                  </span>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10.5px] font-semibold',
                      d.status === 'Valid'
                        ? 'bg-emerald-500/15 text-emerald-700'
                        : 'bg-red-500/15 text-red-600',
                    )}
                  >
                    {d.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {tab === 'audit' ? (
        <div className="rounded-[14px] border border-line bg-surface p-4">
          {auditEntries.length === 0 ? (
            <p className="text-[12px] text-muted">No audit entries recorded for this asset yet.</p>
          ) : (
            <div className="space-y-2">
              {auditEntries.map((entry) => (
                <div key={entry.id} className="rounded-lg border border-line bg-surface-2 px-3 py-2 text-[12px]">
                  <p className="font-semibold text-ink">{entry.actor}</p>
                  <p className="text-muted">{entry.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {qrOpen ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close QR"
            onClick={() => setQrOpen(false)}
            className="absolute inset-0 bg-[#020617]/60 backdrop-blur-sm"
          />
          <div className="animate-pop relative w-full max-w-[380px] rounded-[16px] border border-line bg-surface p-5 text-center shadow-[var(--shadow-lg)]">
            <button
              type="button"
              onClick={() => setQrOpen(false)}
              className="absolute right-3 top-3 grid size-7 place-items-center rounded-lg text-faint hover:bg-surface-3"
            >
              <X className="size-4" />
            </button>
            <div className="mx-auto grid size-36 place-items-center rounded-[12px] border-2 border-dashed border-line bg-white p-3 text-slate-900">
              <QrCode className="size-24" />
            </div>
            <p className="mt-3 font-mono text-[14px] font-bold text-ink">{asset.assetId}</p>
            <p className="text-[13px] font-semibold text-ink">{asset.name}</p>
            <p className="text-[11px] text-muted">{asset.sapCode}</p>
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
    </div>
  )
}
