import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw, Save, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/auth-context'
import { useWorkspace } from '@/modules/shared/workspace-context'
import { ReauthModal } from '@/modules/locations/ReauthModal'
import {
  useAssetStore,
  type AssetClassification,
  type AssetCriticality,
} from '@/store/assetStore'
import { getLocationPathString, useLocationStore } from '@/store/locationStore'
import { useNotifications } from '@/store/notificationStore'

export function AddAssetPage() {
  const { assets, addAsset } = useAssetStore()
  const { locations } = useLocationStore()
  const { state: workspace, update: updateWorkspace } = useWorkspace()
  const { profile } = useAuth()
  const { pushNotification } = useNotifications()
  const navigate = useNavigate()

  const categories = useMemo(
    () => workspace.core.filter((c) => c.type === 'category' && c.status === 'active'),
    [workspace.core],
  )
  const staffList = workspace.staff.filter((s) => s.status === 'active')
  const faultTemplates = workspace.faultTemplates

  const [assetId, setAssetId] = useState('')
  const [sapCode, setSapCode] = useState('')
  const [name, setName] = useState('')
  const [classification, setClassification] = useState<AssetClassification>('Serialized Asset')
  const [category, setCategory] = useState(categories[0]?.name ?? 'Mechanical')
  const [brand, setBrand] = useState('')
  const [model, setModel] = useState('')
  const [manufacturer, setManufacturer] = useState('')
  const [serialNumber, setSerialNumber] = useState('')
  const [mechanicalSpecs, setMechanicalSpecs] = useState('')
  const [electricalSpecs, setElectricalSpecs] = useState('')
  const [sapGroup, setSapGroup] = useState('')
  const [assetType, setAssetType] = useState('Rotating Equipment')
  const [acquiredDate, setAcquiredDate] = useState('')
  const [warrantyDurationMonths, setWarrantyDurationMonths] = useState<number>(12)
  const [warrantyExpiry, setWarrantyExpiry] = useState('')
  const [supplierName, setSupplierName] = useState('Siemens Malaysia Sdn Bhd')
  const [originCountry, setOriginCountry] = useState('Germany')
  const [uploadedImages, setUploadedImages] = useState<string[]>([])
  const [uploadedDocs, setUploadedDocs] = useState<string[]>([])
  const [locationId, setLocationId] = useState(locations[0]?.id ?? '')
  const [parentAssetId, setParentAssetId] = useState('')
  const [criticality, setCriticality] = useState<AssetCriticality>('Medium')
  const [affectsProduction, setAffectsProduction] = useState(true)
  const [affectsQuality, setAffectsQuality] = useState(false)
  const [affectsSafety, setAffectsSafety] = useState(false)
  const [ownerId, setOwnerId] = useState(staffList[0]?.id ?? '')
  const [error, setError] = useState('')
  const [reauthOpen, setReauthOpen] = useState(false)

  const autoFaultTemplate = useMemo(
    () =>
      faultTemplates.find((ft) => ft.name.toLowerCase().includes(category.toLowerCase())) ??
      faultTemplates[0],
    [faultTemplates, category],
  )
  const [faultCodeTemplateId, setFaultCodeTemplateId] = useState(autoFaultTemplate?.id ?? '')

  const duplicateId = useMemo(
    () =>
      Boolean(assetId.trim()) &&
      assets.some(
        (a) =>
          a.status !== 'Disposed' &&
          a.assetId.toUpperCase() === assetId.trim().toUpperCase(),
      ),
    [assets, assetId],
  )

  function handleSimulateSap() {
    setSapCode(sapCode.trim() || 'SAP-104882')
    setBrand('Siemens')
    setModel('1LE1001-1DB23')
    setManufacturer('Siemens AG')
    setSerialNumber('SIE-2026-9041')
    setSapGroup('GRP-MTR-01')
    setMechanicalSpecs('Frame 160M, B3 Foot Mounted, IP55')
    setElectricalSpecs('15 kW, 415V, 50Hz, IE3, 27.5A')
    toast.success('SAP / WMS technical data synced')
  }

  function handleSaveDraft() {
    if (!assetId.trim() || !name.trim()) {
      setError('Asset ID and Asset Name are required even for a Draft.')
      return
    }
    if (duplicateId) {
      setError(`Asset ID "${assetId.trim().toUpperCase()}" already exists.`)
      return
    }
    const created = addAsset({
      assetId: assetId.trim().toUpperCase(),
      sapCode: sapCode.trim() || 'PENDING-SAP',
      name: name.trim(),
      category,
      brand,
      model,
      manufacturer,
      serialNumber,
      technicalSpecs: `${mechanicalSpecs} | ${electricalSpecs}`.trim(),
      mechanicalSpecs,
      electricalSpecs,
      sapGroup,
      assetType,
      acquiredDate: acquiredDate || undefined,
      warrantyDurationMonths,
      supplierName,
      originCountry,
      images: uploadedImages,
      locationId,
      locationPath: getLocationPathString(locationId, locations),
      parentAssetId: parentAssetId || undefined,
      classification,
      criticality,
      affectsProduction,
      affectsQuality,
      affectsSafety,
      status: 'Draft',
      operationalStatus: 'Offline',
      faultCodeTemplateId: faultCodeTemplateId || autoFaultTemplate?.id,
      ownerId,
      warrantyExpiry: warrantyExpiry || undefined,
      pmOverdue: false,
      openWoCount: 0,
      breakdownCount30d: 0,
      downtimeHours30d: 0,
      bomParts: [],
      documents: [],
      lifecycleHistory: [],
      lastUpdatedBy: profile?.full_name ?? 'System User',
    })
    toast.success(`Saved Draft ${created.assetId}`)
    navigate(`/assets/${created.id}`)
  }

  function handleActivateSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!assetId.trim() || !name.trim() || !sapCode.trim() || !locationId) {
      setError('Asset ID, SAP Code, Asset Name, and Location are required for activation.')
      return
    }
    if (duplicateId) {
      setError(`Asset ID "${assetId.trim().toUpperCase()}" already exists.`)
      return
    }
    setError('')
    setReauthOpen(true)
  }

  function handleConfirmedActivate(reason: string) {
    const actorName = profile?.full_name ?? 'System User'
    const created = addAsset({
      assetId: assetId.trim().toUpperCase(),
      sapCode: sapCode.trim().toUpperCase(),
      name: name.trim(),
      category,
      brand,
      model,
      manufacturer,
      serialNumber,
      technicalSpecs: `${mechanicalSpecs} | ${electricalSpecs}`.trim(),
      mechanicalSpecs,
      electricalSpecs,
      sapGroup,
      assetType,
      acquiredDate: acquiredDate || undefined,
      warrantyDurationMonths,
      supplierName,
      originCountry,
      images: uploadedImages,
      locationId,
      locationPath: getLocationPathString(locationId, locations),
      parentAssetId: parentAssetId || undefined,
      classification,
      criticality,
      affectsProduction,
      affectsQuality,
      affectsSafety,
      status: 'Active',
      operationalStatus: 'Available',
      faultCodeTemplateId: faultCodeTemplateId || autoFaultTemplate?.id,
      ownerId,
      warrantyExpiry: warrantyExpiry || undefined,
      pmOverdue: false,
      openWoCount: 0,
      breakdownCount30d: 0,
      downtimeHours30d: 0,
      bomParts: [],
      documents: [],
      lifecycleHistory: [
        {
          id: `lh-${Date.now()}`,
          date: new Date().toISOString(),
          type: 'Installation',
          toLocation: getLocationPathString(locationId, locations),
          reason,
          performedBy: actorName,
        },
      ],
      lastUpdatedBy: actorName,
    })

    updateWorkspace(
      () => {},
      {
        module: 'Assets',
        entity: `${created.assetId} · ${created.name}`,
        action: 'Activated',
        detail: reason,
      },
      {
        module: 'Master Data',
        event: 'create',
        reference: created.assetId,
        detail: `Asset ${created.assetId} activated at ${created.locationPath}: ${reason}`,
        reason,
      },
    )

    pushNotification({
      title: 'New Asset Activated',
      message: `${created.assetId} (${created.name}) installed at ${created.locationPath}.`,
      tone: 'success',
      link: `/assets/${created.id}`,
    })

    toast.success(`Asset ${created.assetId} activated & synced to Location`)
    setReauthOpen(false)
    navigate(`/assets/${created.id}`)
  }

  return (
    <form onSubmit={handleActivateSubmit} className="space-y-4">
      <div className="grid gap-4 rounded-[14px] border border-line bg-surface p-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <h2 className="text-[14px] font-bold text-ink">1. Identification &amp; SAP Sync</h2>
        </div>

        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Asset ID</label>
          <input
            value={assetId}
            onChange={(e) => setAssetId(e.target.value)}
            placeholder="e.g. AST-OVN-004"
            className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-3 text-[12.5px] text-ink outline-none focus:border-brand"
          />
          {duplicateId ? (
            <p className="mt-1 text-[11px] font-semibold text-red-600">
              Duplicate active Asset ID!
            </p>
          ) : null}
        </div>

        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">SAP Code</label>
          <div className="flex gap-2">
            <input
              value={sapCode}
              onChange={(e) => setSapCode(e.target.value)}
              placeholder="e.g. SAP-100452"
              className="h-9 flex-1 rounded-[10px] border border-line bg-surface-2 px-3 text-[12.5px] text-ink outline-none focus:border-brand"
            />
            <button
              type="button"
              onClick={handleSimulateSap}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-line bg-surface-2 px-3 text-[11.5px] font-semibold text-ink hover:bg-surface-3"
            >
              <RefreshCw className="size-3.5" />
              Simulate SAP Sync
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Asset Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Main Exhaust Blower"
            className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-3 text-[12.5px] text-ink outline-none focus:border-brand"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Classification</label>
          <select
            value={classification}
            onChange={(e) => setClassification(e.target.value as AssetClassification)}
            className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-2.5 text-[12.5px] text-ink outline-none"
          >
            <option value="Serialized Asset">Serialized Asset</option>
            <option value="Warehouse Spare Unit">Warehouse Spare Unit</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-2.5 text-[12.5px] text-ink outline-none"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">
            Auto-Assigned Fault Code Template
          </label>
          <select
            value={faultCodeTemplateId || autoFaultTemplate?.id || ''}
            onChange={(e) => setFaultCodeTemplateId(e.target.value)}
            className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-2.5 text-[12.5px] text-ink outline-none"
          >
            {faultTemplates.map((ft) => (
              <option key={ft.id} value={ft.id}>
                {ft.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2 mt-2 border-t border-line pt-3">
          <h2 className="text-[14px] font-bold text-ink">2. Technical Details</h2>
        </div>

        <input
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          placeholder="Brand"
          className="h-9 rounded-[10px] border border-line bg-surface-2 px-3 text-[12.5px] text-ink outline-none"
        />
        <input
          value={model}
          onChange={(e) => setModel(e.target.value)}
          placeholder="Model"
          className="h-9 rounded-[10px] border border-line bg-surface-2 px-3 text-[12.5px] text-ink outline-none"
        />
        <input
          value={manufacturer}
          onChange={(e) => setManufacturer(e.target.value)}
          placeholder="Manufacturer"
          className="h-9 rounded-[10px] border border-line bg-surface-2 px-3 text-[12.5px] text-ink outline-none"
        />
        <input
          value={serialNumber}
          onChange={(e) => setSerialNumber(e.target.value)}
          placeholder="Serial Number"
          className="h-9 rounded-[10px] border border-line bg-surface-2 px-3 text-[12.5px] text-ink outline-none"
        />
        <input
          value={sapGroup}
          onChange={(e) => setSapGroup(e.target.value)}
          placeholder="Asset SAP Group (e.g. GRP-MTR-01)"
          className="h-9 rounded-[10px] border border-line bg-surface-2 px-3 text-[12.5px] text-ink outline-none"
        />
        <select
          value={assetType}
          onChange={(e) => setAssetType(e.target.value)}
          className="h-9 rounded-[10px] border border-line bg-surface-2 px-2.5 text-[12.5px] text-ink outline-none"
        >
          <option value="Rotating Equipment">Asset Type: Rotating Equipment</option>
          <option value="Thermal / Combustion">Asset Type: Thermal / Combustion</option>
          <option value="Utility / HVAC">Asset Type: Utility / HVAC</option>
          <option value="Instrumentation & PLC">Asset Type: Instrumentation & PLC</option>
        </select>
        <select
          value={supplierName}
          onChange={(e) => setSupplierName(e.target.value)}
          className="h-9 rounded-[10px] border border-line bg-surface-2 px-2.5 text-[12.5px] text-ink outline-none"
        >
          <option value="Siemens Malaysia Sdn Bhd">Supplier: Siemens Malaysia Sdn Bhd</option>
          <option value="Grundfos Pumps Sdn Bhd">Supplier: Grundfos Pumps Sdn Bhd</option>
          <option value="Atlas Copco (M) Sdn Bhd">Supplier: Atlas Copco (M) Sdn Bhd</option>
          <option value="Carrier Malaysia Sdn Bhd">Supplier: Carrier Malaysia Sdn Bhd</option>
        </select>
        <select
          value={originCountry}
          onChange={(e) => setOriginCountry(e.target.value)}
          className="h-9 rounded-[10px] border border-line bg-surface-2 px-2.5 text-[12.5px] text-ink outline-none"
        >
          <option value="Germany">Origin Country: Germany</option>
          <option value="Japan">Origin Country: Japan</option>
          <option value="Malaysia">Origin Country: Malaysia</option>
          <option value="USA">Origin Country: USA</option>
          <option value="China">Origin Country: China</option>
        </select>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-muted">Acquired Date</label>
          <input
            type="date"
            value={acquiredDate}
            onChange={(e) => setAcquiredDate(e.target.value)}
            className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-3 text-[12.5px] text-ink outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-muted">
            Warranty Duration (Months)
          </label>
          <input
            type="number"
            min={0}
            value={warrantyDurationMonths}
            onChange={(e) => setWarrantyDurationMonths(Number(e.target.value))}
            className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-3 text-[12.5px] text-ink outline-none"
          />
        </div>
        <textarea
          rows={2}
          value={mechanicalSpecs}
          onChange={(e) => setMechanicalSpecs(e.target.value)}
          placeholder="Mechanical Specification (dimensions, RPM, flowrate, pressure…)"
          className="rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-[12.5px] text-ink outline-none"
        />
        <textarea
          rows={2}
          value={electricalSpecs}
          onChange={(e) => setElectricalSpecs(e.target.value)}
          placeholder="Electrical Specification (kW, Voltage, Phase, Frequency, IP Rating…)"
          className="rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-[12.5px] text-ink outline-none"
        />
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-muted">
            Asset Images (Upload Image)
          </label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) =>
              setUploadedImages(Array.from(e.target.files ?? []).map((f) => f.name))
            }
            className="w-full rounded-[10px] border border-line bg-surface-2 p-2 text-[12px] text-ink"
          />
          {uploadedImages.length > 0 ? (
            <p className="mt-1 text-[11px] text-muted">{uploadedImages.join(', ')}</p>
          ) : null}
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-muted">
            Documents &amp; Attachments (PDF, Word, Excel only)
          </label>
          <input
            type="file"
            accept=".pdf,.doc,.docx,.xls,.xlsx"
            multiple
            onChange={(e) =>
              setUploadedDocs(Array.from(e.target.files ?? []).map((f) => f.name))
            }
            className="w-full rounded-[10px] border border-line bg-surface-2 p-2 text-[12px] text-ink"
          />
          {uploadedDocs.length > 0 ? (
            <p className="mt-1 text-[11px] text-muted">{uploadedDocs.join(', ')}</p>
          ) : null}
        </div>

        <div className="sm:col-span-2 mt-2 border-t border-line pt-3">
          <h2 className="text-[14px] font-bold text-ink">3. Location, Hierarchy &amp; Criticality</h2>
        </div>

        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Install Location</label>
          <select
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
            className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-2.5 text-[12.5px] text-ink outline-none"
          >
            {locations
              .filter((l) => l.status === 'Active')
              .map((l) => (
                <option key={l.id} value={l.id}>
                  [{l.level}] {l.locationCode} · {l.name}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Parent Asset (Optional)</label>
          <select
            value={parentAssetId}
            onChange={(e) => setParentAssetId(e.target.value)}
            className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-2.5 text-[12.5px] text-ink outline-none"
          >
            <option value="">None (Top-level Asset)</option>
            {assets
              .filter((a) => a.status === 'Active')
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.assetId} · {a.name}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Criticality</label>
          <select
            value={criticality}
            onChange={(e) => setCriticality(e.target.value as AssetCriticality)}
            className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-2.5 text-[12.5px] text-ink outline-none"
          >
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11.5px] font-semibold text-ink">Asset Owner</label>
          <select
            value={ownerId}
            onChange={(e) => setOwnerId(e.target.value)}
            className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-2.5 text-[12.5px] text-ink outline-none"
          >
            {staffList.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.department})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-4 sm:col-span-2">
          <label className="inline-flex items-center gap-2 text-[12px] font-medium text-ink">
            <input
              type="checkbox"
              checked={affectsProduction}
              onChange={(e) => setAffectsProduction(e.target.checked)}
              className="accent-brand"
            />
            Affects Production (P)
          </label>
          <label className="inline-flex items-center gap-2 text-[12px] font-medium text-ink">
            <input
              type="checkbox"
              checked={affectsQuality}
              onChange={(e) => setAffectsQuality(e.target.checked)}
              className="accent-brand"
            />
            Affects Quality (Q)
          </label>
          <label className="inline-flex items-center gap-2 text-[12px] font-medium text-ink">
            <input
              type="checkbox"
              checked={affectsSafety}
              onChange={(e) => setAffectsSafety(e.target.checked)}
              className="accent-brand"
            />
            Affects Safety (S)
          </label>
        </div>

        <input
          type="date"
          value={warrantyExpiry}
          onChange={(e) => setWarrantyExpiry(e.target.value)}
          className="h-9 rounded-[10px] border border-line bg-surface-2 px-3 text-[12.5px] text-ink outline-none"
        />
      </div>

      {error ? <p className="text-[12px] font-semibold text-red-600">{error}</p> : null}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={handleSaveDraft}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-line bg-surface px-4 text-[12.5px] font-semibold text-ink hover:bg-surface-3"
        >
          <Save className="size-3.5" />
          Save Draft
        </button>
        <button
          type="submit"
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-brand px-4 text-[12.5px] font-semibold text-white shadow-sm hover:opacity-95"
        >
          <ShieldCheck className="size-3.5" />
          Activate &amp; Install
        </button>
      </div>

      <ReauthModal
        open={reauthOpen}
        title="Confirm Asset Activation"
        description={`Re-authenticate to activate ${assetId.toUpperCase()} and install into the selected location.`}
        onCancel={() => setReauthOpen(false)}
        onConfirm={handleConfirmedActivate}
      />
    </form>
  )
}
