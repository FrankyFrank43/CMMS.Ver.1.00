import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useLocationStore } from './locationStore'

export type AssetClassification = 'Serialized Asset' | 'Warehouse Spare Unit'
export type AssetCriticality = 'High' | 'Medium' | 'Low'
export type AssetStatus = string
export interface AssetStatusOption {
  id: string
  name: string
  active: boolean
}

export const DEFAULT_ASSET_STATUSES: AssetStatusOption[] = [
  { id: 'astatus-active', name: 'Active', active: true },
  { id: 'astatus-in-active', name: 'In-active', active: true },
  { id: 'astatus-in-workshop', name: 'In-workshop', active: true },
  { id: 'astatus-new-unit', name: 'New Unit', active: true },
  { id: 'astatus-dispose', name: 'Dispose', active: true },
  { id: 'astatus-draft', name: 'Draft', active: true },
  { id: 'astatus-pending-buyoff', name: 'Pending Buy-off', active: true },
  { id: 'astatus-under-maintenance', name: 'Under Maintenance', active: true },
]

export const LEGACY_ASSET_STATUS_MAP: Record<string, string> = {
  Inactive: 'In-active',
  Disposed: 'Dispose',
}

export type AssetOperationalStatus = 'Available' | 'Under Maintenance' | 'Breakdown' | 'Offline'

export interface BomPart {
  partNo: string
  description: string
  qty: number
  unit: string
}

export interface AssetDocument {
  id: string
  name: string
  type: 'Manual' | 'Drawing' | 'Warranty' | 'Statutory Certificate'
  expiryDate?: string
  status: 'Valid' | 'Expiring Soon' | 'Expired'
}

export interface AssetLifecycleEntry {
  id: string
  date: string
  type: 'Installation' | 'Buy-off' | 'Transfer' | 'Swap' | 'Status Change' | 'Disposal'
  fromLocation?: string
  toLocation?: string
  reason: string
  performedBy: string
  approvedBy?: string
}

export interface Asset {
  id: string
  assetId: string
  sapCode: string
  name: string
  category: string
  brand: string
  model: string
  manufacturer: string
  serialNumber: string
  technicalSpecs: string
  mechanicalSpecs?: string
  electricalSpecs?: string
  sapGroup?: string
  assetType?: string
  acquiredDate?: string
  warrantyDurationMonths?: number
  supplierName?: string
  originCountry?: string
  images?: string[]
  locationId: string
  locationPath: string
  parentAssetId?: string
  classification: AssetClassification
  criticality: AssetCriticality
  affectsProduction: boolean
  affectsQuality: boolean
  affectsSafety: boolean
  status: AssetStatus
  operationalStatus: AssetOperationalStatus
  faultCodeTemplateId?: string
  ownerId: string
  warrantyExpiry?: string
  nextPmDate?: string
  pmOverdue: boolean
  openWoCount: number
  breakdownCount30d: number
  downtimeHours30d: number
  bomParts: BomPart[]
  documents: AssetDocument[]
  lifecycleHistory: AssetLifecycleEntry[]
  lastUpdatedAt: string
  lastUpdatedBy: string
}

export type OperationType = 'Transfer' | 'Swap' | 'Dispose' | 'Buy-off'
export type ApprovalMode = 'Auto (Staff Hierarchy)' | 'Manual'
export type OperationStatus = 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected' | 'Completed'

export interface OperationApprover {
  stepOrder: number
  staffId: string
  staffName: string
  role: string
  status: 'Pending' | 'Approved' | 'Rejected'
  decidedAt?: string
  comment?: string
}

export interface BuyoffChecklistItem {
  item: string
  passed: boolean
  remark?: string
}

export interface AssetOperation {
  id: string
  operationNo: string
  type: OperationType
  title?: string
  remarks?: string
  notes?: string
  assetId: string
  assetName: string
  swapReplacementAssetId?: string
  swapReplacementAssetName?: string
  fromLocationId?: string
  fromLocationPath?: string
  toLocationId?: string
  toLocationPath?: string
  toSectionId?: string
  toSectionName?: string
  resultingAssetStatus?: AssetStatus
  requestedDate: string
  effectiveDate: string
  reason: string
  disposalMethod?: 'Scrap' | 'Return to Vendor' | 'Write-off'
  buyoffChecklist?: BuyoffChecklistItem[]
  requestedById: string
  requestedByName: string
  approvalMode: ApprovalMode
  approvers: OperationApprover[]
  status: OperationStatus
  createdAt: string
  /** Set when the final approval automatically executes the operation. */
  completedAt?: string
  executedByName?: string
}

const ASSETS_KEY = 'kossan_cmms_assets_v1'
const OPS_KEY = 'kossan_cmms_asset_ops_v1'
const ASSET_STATUSES_KEY = 'kossan_cmms_asset_statuses_v1'

function makeSeedAssets(): Asset[] {
  const now = '2026-12-10T06:00:00.000Z'
  return [
    {
      id: 'ast-ovn-001',
      assetId: 'AST-1042',
      sapCode: 'SAP-100452',
      name: 'Eclipse ThermJet Gas Burner #1',
      category: 'Mechanical',
      brand: 'Eclipse',
      model: 'TJ-0500',
      manufacturer: 'Honeywell Thermal',
      serialNumber: 'ECL-2024-8841',
      technicalSpecs: '500 kW, Natural Gas, 240V Control',
      locationId: 'loc-fl-ovn-01',
      locationPath: 'Site A → Plant 1 → Line 01 → Zone B → Oven Area → Main Gas Burner Slot',
      classification: 'Serialized Asset',
      criticality: 'High',
      affectsProduction: true,
      affectsQuality: true,
      affectsSafety: true,
      status: 'Active',
      operationalStatus: 'Available',
      faultCodeTemplateId: 'ft-1',
      ownerId: 'st-04',
      warrantyExpiry: '2027-06-30',
      nextPmDate: '2026-12-18',
      pmOverdue: false,
      openWoCount: 2,
      breakdownCount30d: 1,
      downtimeHours30d: 2.0,
      bomParts: [
        { partNo: 'PRT-IGN-01', description: 'Spark Igniter Electrode', qty: 2, unit: 'pcs' },
        { partNo: 'PRT-VLV-09', description: 'Gas Solenoid Valve 24V', qty: 1, unit: 'unit' },
      ],
      documents: [
        { id: 'doc-1', name: 'ThermJet TJ-0500 O&M Manual.pdf', type: 'Manual', status: 'Valid' },
        { id: 'doc-2', name: 'Gas Train P&ID Drawing.pdf', type: 'Drawing', status: 'Valid' },
      ],
      lifecycleHistory: [
        {
          id: 'lh-1',
          date: '2025-03-10T08:00:00.000Z',
          type: 'Installation',
          toLocation: 'FL-OVN-01 · Main Gas Burner Slot',
          reason: 'Initial Line 01 commissioning',
          performedBy: 'Faris Rahman',
          approvedBy: 'Muhd Zulfariz',
        },
      ],
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
    },
    {
      id: 'ast-utl-001',
      assetId: 'AST-2011',
      sapCode: 'SAP-200118',
      name: 'Carrier 30XA Screw Chiller #1',
      category: 'Utility',
      brand: 'Carrier',
      model: '30XA-452',
      manufacturer: 'Carrier Corp',
      serialNumber: 'CAR-2023-4410',
      technicalSpecs: '450 Ton, R134a, 415V 3-Phase',
      locationId: 'loc-fl-utl-01',
      locationPath: 'Site A → Plant 1 → Utility Area → Chiller #1 Slot',
      classification: 'Serialized Asset',
      criticality: 'High',
      affectsProduction: true,
      affectsQuality: true,
      affectsSafety: false,
      status: 'Active',
      operationalStatus: 'Available',
      faultCodeTemplateId: 'ft-2',
      ownerId: 'st-05',
      warrantyExpiry: '2026-12-31',
      nextPmDate: '2026-12-15',
      pmOverdue: false,
      openWoCount: 1,
      breakdownCount30d: 0,
      downtimeHours30d: 1.5,
      bomParts: [{ partNo: 'PRT-FLT-12', description: 'Oil Filter Cartridge', qty: 2, unit: 'pcs' }],
      documents: [{ id: 'doc-3', name: 'Carrier 30XA Service Manual.pdf', type: 'Manual', status: 'Valid' }],
      lifecycleHistory: [
        {
          id: 'lh-2',
          date: '2024-08-01T08:00:00.000Z',
          type: 'Installation',
          toLocation: 'FL-UTL-01 · Chiller #1 Slot',
          reason: 'Plant 1 chilled water expansion',
          performedBy: 'Faris Rahman',
        },
      ],
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
    },
    {
      id: 'ast-utl-002',
      assetId: 'AST-2018',
      sapCode: 'SAP-200290',
      name: 'Atlas Copco GA90+ Compressor',
      category: 'Utility',
      brand: 'Atlas Copco',
      model: 'GA90+ VSD',
      manufacturer: 'Atlas Copco',
      serialNumber: 'AC-2022-9912',
      technicalSpecs: '90 kW, 8.5 bar, 415V',
      locationId: 'loc-fl-utl-02',
      locationPath: 'Site A → Plant 1 → Utility Area → Main Air Compressor Slot',
      classification: 'Serialized Asset',
      criticality: 'High',
      affectsProduction: true,
      affectsQuality: false,
      affectsSafety: true,
      status: 'Under Maintenance',
      operationalStatus: 'Under Maintenance',
      faultCodeTemplateId: 'ft-2',
      ownerId: 'st-05',
      nextPmDate: '2026-12-01',
      pmOverdue: true,
      openWoCount: 4,
      breakdownCount30d: 2,
      downtimeHours30d: 7.5,
      bomParts: [
        { partNo: 'PRT-SEP-04', description: 'Air-Oil Separator Kit', qty: 1, unit: 'kit' },
      ],
      documents: [
        {
          id: 'doc-4',
          name: 'DOSH Air Receiver Statutory Cert.pdf',
          type: 'Statutory Certificate',
          expiryDate: '2026-12-24',
          status: 'Expiring Soon',
        },
      ],
      lifecycleHistory: [
        {
          id: 'lh-3',
          date: '2023-05-15T08:00:00.000Z',
          type: 'Installation',
          toLocation: 'FL-UTL-02 · Main Air Compressor Slot',
          reason: 'Core compressed air supply',
          performedBy: 'Faris Rahman',
        },
      ],
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
    },
    {
      id: 'ast-dip-001',
      assetId: 'AST-1105',
      sapCode: 'SAP-100891',
      name: 'Grundfos CRN 32-4 Pump',
      category: 'Mechanical',
      brand: 'Grundfos',
      model: 'CRN 32-4',
      manufacturer: 'Grundfos',
      serialNumber: 'GF-2024-3102',
      technicalSpecs: '7.5 kW, SS316, 32 m3/h',
      locationId: 'loc-fl-dip-01',
      locationPath: 'Site A → Plant 1 → Line 02 → Dipping Tank Area → Circulation Pump #1 Slot',
      classification: 'Serialized Asset',
      criticality: 'High',
      affectsProduction: true,
      affectsQuality: true,
      affectsSafety: false,
      status: 'Active',
      operationalStatus: 'Breakdown',
      faultCodeTemplateId: 'ft-1',
      ownerId: 'st-04',
      nextPmDate: '2026-12-05',
      pmOverdue: true,
      openWoCount: 3,
      breakdownCount30d: 3,
      downtimeHours30d: 18.0,
      bomParts: [{ partNo: 'PRT-SEAL-32', description: 'Mechanical Seal SiC/SiC', qty: 1, unit: 'kit' }],
      documents: [],
      lifecycleHistory: [],
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
    },
    // 2 Warehouse Spare Units
    {
      id: 'ast-whs-001',
      assetId: 'AST-WHS-001',
      sapCode: 'SAP-900101',
      name: 'WEG 15kW Induction Motor (Spare)',
      category: 'Electrical',
      brand: 'WEG',
      model: 'W22 IE3 15kW',
      manufacturer: 'WEG Electric',
      serialNumber: 'WEG-2026-1120',
      technicalSpecs: '15 kW, 1470 RPM, 415V, IP55',
      locationId: 'loc-area-whs',
      locationPath: 'Site A → Plant 1 → Finished Goods Warehouse',
      classification: 'Warehouse Spare Unit',
      criticality: 'Medium',
      affectsProduction: false,
      affectsQuality: false,
      affectsSafety: false,
      status: 'Active',
      operationalStatus: 'Available',
      faultCodeTemplateId: 'ft-1',
      ownerId: 'st-02',
      pmOverdue: false,
      openWoCount: 0,
      breakdownCount30d: 0,
      downtimeHours30d: 0,
      bomParts: [],
      documents: [],
      lifecycleHistory: [],
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
    },
    {
      id: 'ast-whs-002',
      assetId: 'AST-WHS-002',
      sapCode: 'SAP-900102',
      name: 'Grundfos CRN 32-4 Spare Pump',
      category: 'Mechanical',
      brand: 'Grundfos',
      model: 'CRN 32-4',
      manufacturer: 'Grundfos',
      serialNumber: 'GF-2026-7781',
      technicalSpecs: '7.5 kW, SS316, 32 m3/h',
      locationId: 'loc-area-whs',
      locationPath: 'Site A → Plant 1 → Finished Goods Warehouse',
      classification: 'Warehouse Spare Unit',
      criticality: 'Medium',
      affectsProduction: false,
      affectsQuality: false,
      affectsSafety: false,
      status: 'Active',
      operationalStatus: 'Available',
      faultCodeTemplateId: 'ft-1',
      ownerId: 'st-02',
      pmOverdue: false,
      openWoCount: 0,
      breakdownCount30d: 0,
      downtimeHours30d: 0,
      bomParts: [],
      documents: [],
      lifecycleHistory: [],
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
    },
    // 1 Pending Buy-off Asset
    {
      id: 'ast-ovn-003',
      assetId: 'AST-OVN-003',
      sapCode: 'SAP-100999',
      name: 'Sirocco Exhaust Fan Assembly',
      category: 'Mechanical',
      brand: 'Nicotra',
      model: 'ADH-450',
      manufacturer: 'Nicotra Gebhardt',
      serialNumber: 'NIC-2026-5501',
      technicalSpecs: '11 kW Belt-Driven Centrifugal Fan',
      locationId: 'loc-fl-ovn-02',
      locationPath: 'Site A → Plant 1 → Line 01 → Zone B → Oven Area → Exhaust Fan Slot',
      classification: 'Serialized Asset',
      criticality: 'High',
      affectsProduction: true,
      affectsQuality: false,
      affectsSafety: true,
      status: 'Pending Buy-off',
      operationalStatus: 'Offline',
      faultCodeTemplateId: 'ft-1',
      ownerId: 'st-04',
      pmOverdue: false,
      openWoCount: 0,
      breakdownCount30d: 0,
      downtimeHours30d: 0,
      bomParts: [],
      documents: [],
      lifecycleHistory: [],
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
    },
    // 1 Disposed Asset
    {
      id: 'ast-old-001',
      assetId: 'AST-OLD-001',
      sapCode: 'SAP-000412',
      name: 'Legacy Piston Compressor #0',
      category: 'Utility',
      brand: 'Ingersoll Rand',
      model: 'T30-2545',
      manufacturer: 'Ingersoll Rand',
      serialNumber: 'IR-2014-0092',
      technicalSpecs: '7.5 kW Reciprocating Compressor',
      locationId: 'loc-area-whs',
      locationPath: 'Site A → Plant 1 → Finished Goods Warehouse',
      classification: 'Serialized Asset',
      criticality: 'Low',
      affectsProduction: false,
      affectsQuality: false,
      affectsSafety: false,
      status: 'Dispose',
      operationalStatus: 'Offline',
      ownerId: 'st-05',
      pmOverdue: false,
      openWoCount: 0,
      breakdownCount30d: 0,
      downtimeHours30d: 0,
      bomParts: [],
      documents: [],
      lifecycleHistory: [
        {
          id: 'lh-old-1',
          date: '2026-11-20T10:00:00.000Z',
          type: 'Disposal',
          fromLocation: 'PLT-01-UTL · Utility Area',
          reason: 'Obsolete & uneconomical to repair',
          performedBy: 'Faris Rahman',
          approvedBy: 'Muhd Zulfariz',
        },
      ],
      lastUpdatedAt: '2026-11-20T10:00:00.000Z',
      lastUpdatedBy: 'Faris Rahman',
    },
  ]
}

function makeSeedOperations(): AssetOperation[] {
  return [
    {
      id: 'aop-1',
      operationNo: 'AOP-2026-0001',
      type: 'Transfer',
      assetId: 'ast-ovn-001',
      assetName: 'Eclipse ThermJet Gas Burner #1',
      fromLocationId: 'loc-fl-ovn-01',
      fromLocationPath: 'Site A → Plant 1 → Line 01 → Zone B → Oven Area → Main Gas Burner Slot',
      toLocationId: 'loc-area-whs',
      toLocationPath: 'Site A → Plant 1 → Finished Goods Warehouse',
      requestedDate: '2026-12-10',
      effectiveDate: '2026-12-12',
      reason: 'Scheduled burner calibration at central workshop',
      requestedById: 'st-04',
      requestedByName: 'Faris Rahman',
      approvalMode: 'Auto (Staff Hierarchy)',
      approvers: [
        {
          stepOrder: 1,
          staffId: 'st-01',
          staffName: 'Muhd Zulfariz',
          role: 'System IT Admin (Superuser)',
          status: 'Pending',
        },
      ],
      status: 'Pending Approval',
      createdAt: '2026-12-10T05:00:00.000Z',
    },
    {
      id: 'aop-2',
      operationNo: 'AOP-2026-0002',
      type: 'Buy-off',
      assetId: 'ast-ovn-003',
      assetName: 'Sirocco Exhaust Fan Assembly',
      toLocationId: 'loc-fl-ovn-02',
      toLocationPath: 'Site A → Plant 1 → Line 01 → Zone B → Oven Area → Exhaust Fan Slot',
      requestedDate: '2026-12-10',
      effectiveDate: '2026-12-11',
      reason: 'New exhaust fan commissioning buy-off',
      buyoffChecklist: [
        { item: 'Installation & alignment verified', passed: true },
        { item: 'Safety guarding & LOTO point OK', passed: true },
        { item: 'Manuals & drawings uploaded', passed: false, remark: 'Awaiting final P&ID' },
        { item: 'SAP Code matched', passed: true },
        { item: 'Operational test passed', passed: true },
      ],
      requestedById: 'st-04',
      requestedByName: 'Faris Rahman',
      approvalMode: 'Auto (Staff Hierarchy)',
      approvers: [
        {
          stepOrder: 1,
          staffId: 'st-01',
          staffName: 'Muhd Zulfariz',
          role: 'System IT Admin (Superuser)',
          status: 'Pending',
        },
      ],
      status: 'Pending Approval',
      createdAt: '2026-12-10T04:00:00.000Z',
    },
    {
      id: 'aop-3',
      operationNo: 'AOP-2026-0003',
      type: 'Swap',
      assetId: 'ast-dip-001',
      assetName: 'Grundfos CRN 32-4 Pump',
      swapReplacementAssetId: 'ast-whs-002',
      swapReplacementAssetName: 'Grundfos CRN 32-4 Spare Pump',
      fromLocationId: 'loc-fl-dip-01',
      fromLocationPath: 'Site A → Plant 1 → Line 02 → Dipping Tank Area → Circulation Pump #1 Slot',
      toLocationId: 'loc-fl-dip-01',
      toLocationPath: 'Site A → Plant 1 → Line 02 → Dipping Tank Area → Circulation Pump #1 Slot',
      requestedDate: '2026-12-08',
      effectiveDate: '2026-12-08',
      reason: 'Emergency pump swap due to mechanical seal failure',
      requestedById: 'st-04',
      requestedByName: 'Faris Rahman',
      approvalMode: 'Manual',
      approvers: [
        {
          stepOrder: 1,
          staffId: 'st-01',
          staffName: 'Muhd Zulfariz',
          role: 'System IT Admin (Superuser)',
          status: 'Approved',
          decidedAt: '2026-12-08T09:00:00.000Z',
        },
      ],
      status: 'Completed',
      createdAt: '2026-12-08T08:00:00.000Z',
      completedAt: '2026-12-08T09:05:00.000Z',
      executedByName: 'Muhd Zulfariz',
    },
  ]
}

function hydrateAssets(): Asset[] {
  try {
    const raw = localStorage.getItem(ASSETS_KEY)
    if (!raw) return makeSeedAssets()
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) return makeSeedAssets()
    return (parsed as Asset[]).map((asset) => ({
      ...asset,
      status: LEGACY_ASSET_STATUS_MAP[asset.status] ?? asset.status,
    }))
  } catch {
    return makeSeedAssets()
  }
}

function hydrateAssetStatuses(): AssetStatusOption[] {
  try {
    const raw = localStorage.getItem(ASSET_STATUSES_KEY)
    if (!raw) return DEFAULT_ASSET_STATUSES
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0
      ? (parsed as AssetStatusOption[])
      : DEFAULT_ASSET_STATUSES
  } catch {
    return DEFAULT_ASSET_STATUSES
  }
}

function hydrateOperations(): AssetOperation[] {
  try {
    const raw = localStorage.getItem(OPS_KEY)
    if (!raw) return makeSeedOperations()
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) return makeSeedOperations()
    return (parsed as AssetOperation[]).map((op) => {
      // Legacy "Approved" operations used to wait for a manual Execute step.
      // Execution is now automatic on final approval, so return them to the
      // approval queue instead of leaving them stranded.
      const legacyApproved = op.status === 'Approved'
      const lastApproved = [...op.approvers]
        .filter((ap) => ap.status === 'Approved' && ap.decidedAt)
        .sort((a, b) => new Date(a.decidedAt!).getTime() - new Date(b.decidedAt!).getTime())
        .at(-1)
      return {
        ...op,
        status: legacyApproved ? 'Pending Approval' : op.status,
        approvers: legacyApproved
          ? op.approvers.map((ap) =>
              ap.status === 'Approved'
                ? { ...ap, status: 'Pending' as const, decidedAt: undefined, comment: undefined }
                : ap,
            )
          : op.approvers,
        // Backfill completion audit fields for operations completed before they were captured.
        completedAt:
          op.completedAt ??
          (op.status === 'Completed' ? lastApproved?.decidedAt : undefined),
        executedByName:
          op.executedByName ??
          (op.status === 'Completed' ? lastApproved?.staffName : undefined),
        resultingAssetStatus: op.resultingAssetStatus
          ? (LEGACY_ASSET_STATUS_MAP[op.resultingAssetStatus] ?? op.resultingAssetStatus)
          : undefined,
      }
    })
  } catch {
    return makeSeedOperations()
  }
}

interface AssetContextValue {
  assets: Asset[]
  operations: AssetOperation[]
  assetStatuses: AssetStatusOption[]
  addAssetStatus: (name: string) => AssetStatusOption | null
  renameAssetStatus: (id: string, name: string) => void
  toggleAssetStatusActive: (id: string) => void
  addAsset: (asset: Omit<Asset, 'id' | 'lastUpdatedAt'>) => Asset
  updateAsset: (id: string, patch: Partial<Asset>) => void
  addOperation: (op: Omit<AssetOperation, 'id' | 'operationNo' | 'createdAt'>) => AssetOperation
  addOperations: (
    ops: Array<Omit<AssetOperation, 'id' | 'operationNo' | 'createdAt'>>,
  ) => AssetOperation[]
  updateOperation: (id: string, patch: Partial<AssetOperation>) => void
  decideOperationStep: (
    opId: string,
    stepOrder: number,
    decision: 'Approved' | 'Rejected',
    comment?: string,
    actorName?: string,
  ) => OperationStatus | undefined
  executeOperation: (opId: string, actorName: string) => void
}

const AssetContext = createContext<AssetContextValue | null>(null)

export function AssetProvider({ children }: { children: ReactNode }) {
  const [assets, setAssets] = useState<Asset[]>(hydrateAssets)
  const [operations, setOperations] = useState<AssetOperation[]>(hydrateOperations)
  const { updateLocation } = useLocationStore()

  useEffect(() => {
    try {
      localStorage.setItem(ASSETS_KEY, JSON.stringify(assets))
    } catch {
      // ignore
    }
  }, [assets])

  useEffect(() => {
    try {
      localStorage.setItem(OPS_KEY, JSON.stringify(operations))
    } catch {
      // ignore
    }
  }, [operations])

  const [assetStatuses, setAssetStatuses] = useState<AssetStatusOption[]>(hydrateAssetStatuses)

  useEffect(() => {
    try {
      localStorage.setItem(ASSET_STATUSES_KEY, JSON.stringify(assetStatuses))
    } catch {
      // ignore
    }
  }, [assetStatuses])

  const addAssetStatus = useCallback(
    (name: string): AssetStatusOption | null => {
      const trimmed = name.trim()
      if (!trimmed) return null
      if (assetStatuses.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) return null
      const created: AssetStatusOption = {
        id: `astatus-${Date.now()}`,
        name: trimmed,
        active: true,
      }
      setAssetStatuses((prev) => [...prev, created])
      return created
    },
    [assetStatuses],
  )

  const renameAssetStatus = useCallback(
    (id: string, name: string) => {
      const trimmed = name.trim()
      const target = assetStatuses.find((s) => s.id === id)
      if (!trimmed || !target || trimmed === target.name) return
      if (assetStatuses.some((s) => s.id !== id && s.name.toLowerCase() === trimmed.toLowerCase()))
        return
      setAssetStatuses((prev) => prev.map((s) => (s.id === id ? { ...s, name: trimmed } : s)))
      setAssets((prev) =>
        prev.map((a) => (a.status === target.name ? { ...a, status: trimmed } : a)),
      )
      setOperations((prev) =>
        prev.map((op) =>
          op.resultingAssetStatus === target.name
            ? { ...op, resultingAssetStatus: trimmed }
            : op,
        ),
      )
    },
    [assetStatuses],
  )

  const toggleAssetStatusActive = useCallback((id: string) => {
    setAssetStatuses((prev) =>
      prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s)),
    )
  }, [])

  const addAsset = useCallback(
    (input: Omit<Asset, 'id' | 'lastUpdatedAt'>): Asset => {
      const created: Asset = {
        ...input,
        id: `ast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        lastUpdatedAt: new Date().toISOString(),
      }
      setAssets((prev) => [created, ...prev])
      if (created.status === 'Active' && created.locationId) {
        updateLocation(created.locationId, {
          installedAssetId: created.assetId,
          installedAssetName: created.name,
        })
      }
      return created
    },
    [updateLocation],
  )

  const updateAsset = useCallback((id: string, patch: Partial<Asset>) => {
    setAssets((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, ...patch, lastUpdatedAt: new Date().toISOString() } : a,
      ),
    )
  }, [])

  const addOperations = useCallback(
    (
      inputs: Array<Omit<AssetOperation, 'id' | 'operationNo' | 'createdAt'>>,
    ): AssetOperation[] => {
      const maxExisting = operations.reduce((max, op) => {
        const match = /(\d+)$/.exec(op.operationNo)
        return match ? Math.max(max, Number(match[1])) : max
      }, 0)
      const stamp = Date.now()
      const created: AssetOperation[] = inputs.map((input, index) => ({
        ...input,
        id: `aop-${stamp}-${index}`,
        operationNo: `AOP-2026-${String(maxExisting + index + 1).padStart(4, '0')}`,
        createdAt: new Date(stamp).toISOString(),
      }))
      setOperations((prev) => [...created, ...prev])
      return created
    },
    [operations],
  )

  const addOperation = useCallback(
    (input: Omit<AssetOperation, 'id' | 'operationNo' | 'createdAt'>): AssetOperation =>
      addOperations([input])[0],
    [addOperations],
  )

  const updateOperation = useCallback((id: string, patch: Partial<AssetOperation>) => {
    setOperations((prev) => prev.map((op) => (op.id === id ? { ...op, ...patch } : op)))
  }, [])

  const applyOperation = useCallback(
    (op: AssetOperation, actorName: string) => {
      const now = new Date().toISOString()
      const resultStatus =
        op.resultingAssetStatus ?? (op.type === 'Dispose' ? 'Dispose' : 'Active')

      if (op.type === 'Transfer' && op.toLocationId && op.toLocationPath) {
        const asset = assets.find((a) => a.id === op.assetId)
        if (op.fromLocationId) {
          updateLocation(op.fromLocationId, {
            installedAssetId: undefined,
            installedAssetName: undefined,
          })
        }
        updateLocation(op.toLocationId, {
          installedAssetId: asset?.assetId,
          installedAssetName: asset?.name,
        })
        setAssets((prev) =>
          prev.map((a) =>
            a.id === op.assetId
              ? {
                  ...a,
                  status: resultStatus,
                  locationId: op.toLocationId!,
                  locationPath: op.toLocationPath!,
                  lastUpdatedAt: now,
                  lastUpdatedBy: actorName,
                  lifecycleHistory: [
                    {
                      id: `lh-${Date.now()}`,
                      date: now,
                      type: 'Transfer',
                      fromLocation: op.fromLocationPath,
                      toLocation: op.toLocationPath,
                      reason: op.reason,
                      performedBy: actorName,
                    },
                    ...a.lifecycleHistory,
                  ],
                }
              : a,
          ),
        )
      } else if (op.type === 'Swap' && op.swapReplacementAssetId && op.fromLocationId) {
        const oldAsset = assets.find((a) => a.id === op.assetId)
        const newAsset = assets.find((a) => a.id === op.swapReplacementAssetId)
        if (newAsset) {
          updateLocation(op.fromLocationId, {
            installedAssetId: newAsset.assetId,
            installedAssetName: newAsset.name,
          })
        }
        setAssets((prev) =>
          prev.map((a) => {
            if (a.id === op.assetId) {
              return {
                ...a,
                status: resultStatus,
                operationalStatus: 'Under Maintenance',
                locationId: 'loc-area-whs',
                locationPath: 'Site A → Plant 1 → Finished Goods Warehouse',
                lastUpdatedAt: now,
                lastUpdatedBy: actorName,
                lifecycleHistory: [
                  {
                    id: `lh-${Date.now()}-1`,
                    date: now,
                    type: 'Swap',
                    fromLocation: op.fromLocationPath,
                    toLocation: 'Warehouse / Repair',
                    reason: op.reason,
                    performedBy: actorName,
                  },
                  ...a.lifecycleHistory,
                ],
              }
            }
            if (a.id === op.swapReplacementAssetId) {
              return {
                ...a,
                status: 'Active',
                operationalStatus: 'Available',
                classification: 'Serialized Asset',
                locationId: op.fromLocationId!,
                locationPath: op.fromLocationPath ?? a.locationPath,
                lastUpdatedAt: now,
                lastUpdatedBy: actorName,
                lifecycleHistory: [
                  {
                    id: `lh-${Date.now()}-2`,
                    date: now,
                    type: 'Swap',
                    fromLocation: a.locationPath,
                    toLocation: op.fromLocationPath,
                    reason: `Swapped in for ${oldAsset?.assetId ?? op.assetName}`,
                    performedBy: actorName,
                  },
                  ...a.lifecycleHistory,
                ],
              }
            }
            return a
          }),
        )
      } else if (op.type === 'Dispose') {
        if (op.fromLocationId) {
          updateLocation(op.fromLocationId, {
            installedAssetId: undefined,
            installedAssetName: undefined,
          })
        }
        setAssets((prev) =>
          prev.map((a) =>
            a.id === op.assetId
              ? {
                  ...a,
                  status: resultStatus,
                  operationalStatus: 'Offline',
                  lastUpdatedAt: now,
                  lastUpdatedBy: actorName,
                  lifecycleHistory: [
                    {
                      id: `lh-${Date.now()}`,
                      date: now,
                      type: 'Disposal',
                      fromLocation: a.locationPath,
                      reason: `${op.disposalMethod ?? 'Dispose'}: ${op.reason}`,
                      performedBy: actorName,
                    },
                    ...a.lifecycleHistory,
                  ],
                }
              : a,
          ),
        )
      } else if (op.type === 'Buy-off') {
        const asset = assets.find((a) => a.id === op.assetId)
        if (op.toLocationId && asset) {
          updateLocation(op.toLocationId, {
            installedAssetId: asset.assetId,
            installedAssetName: asset.name,
          })
        }
        setAssets((prev) =>
          prev.map((a) =>
            a.id === op.assetId
              ? {
                  ...a,
                  status: resultStatus,
                  operationalStatus: 'Available',
                  lastUpdatedAt: now,
                  lastUpdatedBy: actorName,
                  lifecycleHistory: [
                    {
                      id: `lh-${Date.now()}`,
                      date: now,
                      type: 'Buy-off',
                      toLocation: a.locationPath,
                      reason: op.reason,
                      performedBy: actorName,
                    },
                    ...a.lifecycleHistory,
                  ],
                }
              : a,
          ),
        )
      }
    },
    [assets, updateLocation],
  )

  const decideOperationStep = useCallback(
    (
      opId: string,
      stepOrder: number,
      decision: 'Approved' | 'Rejected',
      comment?: string,
      actorName = 'System',
    ): OperationStatus | undefined => {
      const op = operations.find((o) => o.id === opId)
      if (!op) return undefined
      const nextApprovers = op.approvers.map((ap) =>
        ap.stepOrder === stepOrder
          ? { ...ap, status: decision, decidedAt: new Date().toISOString(), comment }
          : ap,
      )
      if (nextApprovers.some((ap) => ap.status === 'Rejected')) {
        setOperations((prev) =>
          prev.map((o) =>
            o.id === opId ? { ...o, approvers: nextApprovers, status: 'Rejected' } : o,
          ),
        )
        return 'Rejected'
      }
      const allApproved =
        nextApprovers.length > 0 && nextApprovers.every((ap) => ap.status === 'Approved')
      if (!allApproved) {
        setOperations((prev) =>
          prev.map((o) =>
            o.id === opId ? { ...o, approvers: nextApprovers, status: 'Pending Approval' } : o,
          ),
        )
        return 'Pending Approval'
      }

      // Final approval: apply the operation and sync the Location Registry automatically.
      const completedAt = new Date().toISOString()
      setOperations((prev) =>
        prev.map((o) =>
          o.id === opId
            ? { ...o, approvers: nextApprovers, status: 'Approved' as const }
            : o,
        ),
      )
      applyOperation({ ...op, approvers: nextApprovers, status: 'Approved' }, actorName)
      setOperations((prev) =>
        prev.map((o) =>
          o.id === opId
            ? { ...o, status: 'Completed' as const, completedAt, executedByName: actorName }
            : o,
        ),
      )
      return 'Completed'
    },
    [operations, applyOperation],
  )

  const executeOperation = useCallback(
    (opId: string, actorName: string) => {
      const op = operations.find((o) => o.id === opId)
      if (!op) return
      applyOperation(op, actorName)
      setOperations((prev) =>
        prev.map((o) =>
          o.id === opId
            ? {
                ...o,
                status: 'Completed' as const,
                completedAt: new Date().toISOString(),
                executedByName: actorName,
              }
            : o,
        ),
      )
    },
    [operations, applyOperation],
  )

  const value = useMemo(
    () => ({
      assets,
      operations,
      assetStatuses,
      addAssetStatus,
      renameAssetStatus,
      toggleAssetStatusActive,
      addAsset,
      updateAsset,
      addOperation,
      addOperations,
      updateOperation,
      decideOperationStep,
      executeOperation,
    }),
    [
      assets,
      operations,
      assetStatuses,
      addAssetStatus,
      renameAssetStatus,
      toggleAssetStatusActive,
      addAsset,
      updateAsset,
      addOperation,
      addOperations,
      updateOperation,
      decideOperationStep,
      executeOperation,
    ],
  )

  return createElement(AssetContext.Provider, { value }, children)
}

export function useAssetStore() {
  const ctx = useContext(AssetContext)
  if (!ctx) throw new Error('useAssetStore must be used inside AssetProvider')
  return ctx
}
