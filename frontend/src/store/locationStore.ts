import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type LocationLevel = 'Site' | 'Plant' | 'Line' | 'Zone' | 'Area' | 'Functional Location'
export type LocationType = 'Production' | 'Utility' | 'Facility' | 'Warehouse'
export type LocationStatus = 'Active' | 'Inactive'
export type Criticality = 'High' | 'Medium' | 'Low'
export type OperationalStatus = 'Available' | 'Under Maintenance' | 'Breakdown' | 'Offline'

export interface LocationNode {
  id: string
  locationCode: string
  name: string
  level: LocationLevel
  locationType: LocationType
  parentId: string | null
  department: string
  ownerId: string
  status: LocationStatus
  criticality: Criticality
  isWrSelectableArea: boolean
  problemDescriptionTemplateId?: string
  expectedAssetSlot: boolean
  installedAssetId?: string
  installedAssetName?: string
  operationalStatus: OperationalStatus
  openWrCount: number
  openWoCount: number
  overduePmCount: number
  activePtwCount: number
  activePtwTypes?: string[]
  downtimeHours30d: number
  lastUpdatedAt: string
  lastUpdatedBy: string
  notes: string
}

export const LOCATION_LEVELS: LocationLevel[] = [
  'Site',
  'Plant',
  'Line',
  'Zone',
  'Area',
  'Functional Location',
]

export const LEVEL_ORDER: Record<LocationLevel, number> = {
  Site: 1,
  Plant: 2,
  Line: 3,
  Zone: 4,
  Area: 5,
  'Functional Location': 6,
}

export const VALID_PARENT_LEVELS: Record<LocationLevel, LocationLevel[]> = {
  Site: [],
  Plant: ['Site'],
  Line: ['Plant'],
  Zone: ['Line', 'Plant'],
  Area: ['Zone', 'Line', 'Plant'],
  'Functional Location': ['Area'],
}

export const LOCATION_TYPES: LocationType[] = ['Production', 'Utility', 'Facility', 'Warehouse']

const STORAGE_KEY = 'kossan_cmms_locations_v1'

export function isMissingExpectedAsset(node: LocationNode): boolean {
  return (
    node.status === 'Active' &&
    node.level === 'Functional Location' &&
    node.expectedAssetSlot &&
    !node.installedAssetId
  )
}

export function isValidParentForLevel(
  childLevel: LocationLevel,
  parent: LocationNode,
  editingNodeId?: string,
  allNodes?: LocationNode[],
): boolean {
  if (editingNodeId && parent.id === editingNodeId) return false
  if (!VALID_PARENT_LEVELS[childLevel].includes(parent.level)) return false
  if (editingNodeId && allNodes) {
    // Prevent circular reference: parent cannot be a descendant of editingNodeId
    let cursor: LocationNode | undefined = parent
    const visited = new Set<string>()
    while (cursor && cursor.parentId) {
      if (visited.has(cursor.id)) break
      visited.add(cursor.id)
      if (cursor.parentId === editingNodeId) return false
      cursor = allNodes.find((n) => n.id === cursor?.parentId)
    }
  }
  return true
}

export function getLocationPath(nodeId: string, nodes: LocationNode[]): LocationNode[] {
  const map = new Map(nodes.map((n) => [n.id, n]))
  const path: LocationNode[] = []
  let current = map.get(nodeId)
  const visited = new Set<string>()
  while (current) {
    if (visited.has(current.id)) break
    visited.add(current.id)
    path.unshift(current)
    current = current.parentId ? map.get(current.parentId) : undefined
  }
  return path
}

export function getLocationPathString(nodeId: string, nodes: LocationNode[]): string {
  return getLocationPath(nodeId, nodes)
    .map((n) => n.name)
    .join(' → ')
}

export function suggestLocationCode(parentCode: string | undefined, level: LocationLevel, existingCodes: string[]): string {
  const prefixMap: Record<LocationLevel, string> = {
    Site: 'SITE',
    Plant: 'PLT',
    Line: 'L',
    Zone: 'Z',
    Area: 'AREA',
    'Functional Location': 'FL',
  }
  const base = parentCode ? `${parentCode}-${prefixMap[level]}` : prefixMap[level]
  let index = 1
  while (existingCodes.includes(`${base}-${String(index).padStart(2, '0')}`.toUpperCase())) {
    index++
  }
  return `${base}-${String(index).padStart(2, '0')}`.toUpperCase()
}

function makeSeedLocations(): LocationNode[] {
  const now = '2026-12-10T06:00:00.000Z'
  return [
    // Site A
    {
      id: 'loc-site-a',
      locationCode: 'SITE-A',
      name: 'Site A — Klang Main Complex',
      level: 'Site',
      locationType: 'Production',
      parentId: null,
      department: 'Operations',
      ownerId: 'st-01',
      status: 'Active',
      criticality: 'High',
      isWrSelectableArea: false,
      expectedAssetSlot: false,
      operationalStatus: 'Available',
      openWrCount: 1,
      openWoCount: 2,
      overduePmCount: 0,
      activePtwCount: 0,
      downtimeHours30d: 0,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'Primary glove manufacturing complex in Klang.',
    },
    {
      id: 'loc-plt-1',
      locationCode: 'SITE-A-PLT-01',
      name: 'Plant 1 — Nitrile Dipping',
      level: 'Plant',
      locationType: 'Production',
      parentId: 'loc-site-a',
      department: 'Production',
      ownerId: 'st-02',
      status: 'Active',
      criticality: 'High',
      isWrSelectableArea: false,
      expectedAssetSlot: false,
      operationalStatus: 'Available',
      openWrCount: 2,
      openWoCount: 4,
      overduePmCount: 1,
      activePtwCount: 1,
      downtimeHours30d: 6.5,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'High-speed nitrile dipping and curing plant.',
    },
    // Full 6-Level Production Branch: Site A -> Plant 1 -> Line 01 -> Zone B -> Oven Area -> FL-OVN-01 & FL-OVN-02
    {
      id: 'loc-line-01',
      locationCode: 'PLT-01-L01',
      name: 'Line 01',
      level: 'Line',
      locationType: 'Production',
      parentId: 'loc-plt-1',
      department: 'Production',
      ownerId: 'st-03',
      status: 'Active',
      criticality: 'High',
      isWrSelectableArea: false,
      expectedAssetSlot: false,
      operationalStatus: 'Available',
      openWrCount: 1,
      openWoCount: 3,
      overduePmCount: 0,
      activePtwCount: 0,
      downtimeHours30d: 4.0,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'Double-former continuous production line.',
    },
    {
      id: 'loc-zone-b',
      locationCode: 'L01-ZB',
      name: 'Zone B — Thermal Curing',
      level: 'Zone',
      locationType: 'Production',
      parentId: 'loc-line-01',
      department: 'Production',
      ownerId: 'st-03',
      status: 'Active',
      criticality: 'High',
      isWrSelectableArea: false,
      expectedAssetSlot: false,
      operationalStatus: 'Available',
      openWrCount: 1,
      openWoCount: 2,
      overduePmCount: 1,
      activePtwCount: 0,
      downtimeHours30d: 3.5,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'High-temperature curing zone.',
    },
    {
      id: 'loc-area-oven',
      locationCode: 'L01-ZB-OVN',
      name: 'Oven Area',
      level: 'Area',
      locationType: 'Production',
      parentId: 'loc-zone-b',
      department: 'Production',
      ownerId: 'st-04',
      status: 'Active',
      criticality: 'High',
      isWrSelectableArea: true,
      problemDescriptionTemplateId: 'pt-01',
      expectedAssetSlot: false,
      operationalStatus: 'Available',
      openWrCount: 2,
      openWoCount: 3,
      overduePmCount: 1,
      activePtwCount: 0,
      downtimeHours30d: 5.5,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'Main curing oven chamber and exhaust section.',
    },
    {
      id: 'loc-fl-ovn-01',
      locationCode: 'FL-OVN-01',
      name: 'Main Gas Burner Slot',
      level: 'Functional Location',
      locationType: 'Production',
      parentId: 'loc-area-oven',
      department: 'Mechanical',
      ownerId: 'st-04',
      status: 'Active',
      criticality: 'High',
      isWrSelectableArea: true,
      problemDescriptionTemplateId: 'pt-01',
      expectedAssetSlot: true,
      installedAssetId: 'AST-1042',
      installedAssetName: 'Eclipse ThermJet Gas Burner #1',
      operationalStatus: 'Available',
      openWrCount: 1,
      openWoCount: 2,
      overduePmCount: 0,
      activePtwCount: 0,
      downtimeHours30d: 2.0,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'Primary combustion slot for Oven Zone B.',
    },
    {
      id: 'loc-fl-ovn-02',
      locationCode: 'FL-OVN-02',
      name: 'Exhaust Fan Slot',
      level: 'Functional Location',
      locationType: 'Production',
      parentId: 'loc-area-oven',
      department: 'Mechanical',
      ownerId: 'st-04',
      status: 'Active',
      criticality: 'High',
      isWrSelectableArea: true,
      problemDescriptionTemplateId: 'pt-01',
      expectedAssetSlot: true,
      installedAssetId: undefined,
      installedAssetName: undefined,
      operationalStatus: 'Offline',
      openWrCount: 1,
      openWoCount: 1,
      overduePmCount: 1,
      activePtwCount: 0,
      downtimeHours30d: 14.5,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'Motor removed for workshop rewinding; slot awaiting replacement.',
    },
    // Utility Branch (Skipping Line & Zone): Site A -> Plant 1 -> Utility Area -> FL-UTL-01 & FL-UTL-02
    {
      id: 'loc-area-util',
      locationCode: 'PLT-01-UTL',
      name: 'Utility Area (Chiller & Air Compressor Room)',
      level: 'Area',
      locationType: 'Utility',
      parentId: 'loc-plt-1',
      department: 'Utilities',
      ownerId: 'st-05',
      status: 'Active',
      criticality: 'High',
      isWrSelectableArea: true,
      problemDescriptionTemplateId: 'pt-02',
      expectedAssetSlot: false,
      operationalStatus: 'Under Maintenance',
      openWrCount: 2,
      openWoCount: 5,
      overduePmCount: 2,
      activePtwCount: 2,
      activePtwTypes: ['LOTO', 'Hot Work'],
      downtimeHours30d: 9.0,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'Centralized plant utilities directly under Plant 1 (skips Line & Zone).',
    },
    {
      id: 'loc-fl-utl-01',
      locationCode: 'FL-UTL-01',
      name: 'Chiller #1 Slot',
      level: 'Functional Location',
      locationType: 'Utility',
      parentId: 'loc-area-util',
      department: 'Utilities',
      ownerId: 'st-05',
      status: 'Active',
      criticality: 'High',
      isWrSelectableArea: true,
      problemDescriptionTemplateId: 'pt-02',
      expectedAssetSlot: true,
      installedAssetId: 'AST-2011',
      installedAssetName: 'Carrier 30XA Screw Chiller #1',
      operationalStatus: 'Available',
      openWrCount: 0,
      openWoCount: 1,
      overduePmCount: 0,
      activePtwCount: 0,
      downtimeHours30d: 1.5,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'Primary process chilled water supply.',
    },
    {
      id: 'loc-fl-utl-02',
      locationCode: 'FL-UTL-02',
      name: 'Main Air Compressor Slot',
      level: 'Functional Location',
      locationType: 'Utility',
      parentId: 'loc-area-util',
      department: 'Utilities',
      ownerId: 'st-05',
      status: 'Active',
      criticality: 'High',
      isWrSelectableArea: true,
      problemDescriptionTemplateId: 'pt-02',
      expectedAssetSlot: true,
      installedAssetId: 'AST-2018',
      installedAssetName: 'Atlas Copco GA90+ Compressor',
      operationalStatus: 'Under Maintenance',
      openWrCount: 2,
      openWoCount: 4,
      overduePmCount: 1,
      activePtwCount: 2,
      activePtwTypes: ['LOTO', 'Hot Work'],
      downtimeHours30d: 7.5,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'Scheduled air-end overhaul in progress under active LOTO & Hot Work PTW.',
    },
    // Additional Production Line 02 with Breakdown
    {
      id: 'loc-line-02',
      locationCode: 'PLT-01-L02',
      name: 'Line 02',
      level: 'Line',
      locationType: 'Production',
      parentId: 'loc-plt-1',
      department: 'Production',
      ownerId: 'st-03',
      status: 'Active',
      criticality: 'Medium',
      isWrSelectableArea: false,
      expectedAssetSlot: false,
      operationalStatus: 'Breakdown',
      openWrCount: 3,
      openWoCount: 4,
      overduePmCount: 1,
      activePtwCount: 1,
      activePtwTypes: ['LOTO'],
      downtimeHours30d: 18.0,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'Line 02 experiencing main drive chain fault.',
    },
    {
      id: 'loc-area-dip',
      locationCode: 'L02-DIP',
      name: 'Dipping Tank Area',
      level: 'Area',
      locationType: 'Production',
      parentId: 'loc-line-02',
      department: 'Production',
      ownerId: 'st-04',
      status: 'Active',
      criticality: 'High',
      isWrSelectableArea: true,
      problemDescriptionTemplateId: 'pt-01',
      expectedAssetSlot: false,
      operationalStatus: 'Breakdown',
      openWrCount: 2,
      openWoCount: 3,
      overduePmCount: 1,
      activePtwCount: 1,
      activePtwTypes: ['LOTO'],
      downtimeHours30d: 18.0,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'Latex dipping tank & circulation pumps.',
    },
    {
      id: 'loc-fl-dip-01',
      locationCode: 'FL-DIP-01',
      name: 'Circulation Pump #1 Slot',
      level: 'Functional Location',
      locationType: 'Production',
      parentId: 'loc-area-dip',
      department: 'Mechanical',
      ownerId: 'st-04',
      status: 'Active',
      criticality: 'High',
      isWrSelectableArea: true,
      problemDescriptionTemplateId: 'pt-01',
      expectedAssetSlot: true,
      installedAssetId: 'AST-1105',
      installedAssetName: 'Grundfos CRN 32-4 Pump',
      operationalStatus: 'Breakdown',
      openWrCount: 2,
      openWoCount: 3,
      overduePmCount: 1,
      activePtwCount: 1,
      activePtwTypes: ['LOTO'],
      downtimeHours30d: 18.0,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'Mechanical seal failure; emergency repair ongoing.',
    },
    // Warehouse directly under Plant 1
    {
      id: 'loc-area-whs',
      locationCode: 'PLT-01-WHS',
      name: 'Finished Goods Warehouse',
      level: 'Area',
      locationType: 'Warehouse',
      parentId: 'loc-plt-1',
      department: 'Logistics',
      ownerId: 'st-02',
      status: 'Active',
      criticality: 'Low',
      isWrSelectableArea: true,
      expectedAssetSlot: false,
      operationalStatus: 'Available',
      openWrCount: 0,
      openWoCount: 1,
      overduePmCount: 0,
      activePtwCount: 0,
      downtimeHours30d: 0,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'Pallet racking and dock levelers.',
    },
    // Site B
    {
      id: 'loc-site-b',
      locationCode: 'SITE-B',
      name: 'Site B — Meru Packaging Hub',
      level: 'Site',
      locationType: 'Facility',
      parentId: null,
      department: 'Operations',
      ownerId: 'st-01',
      status: 'Active',
      criticality: 'Medium',
      isWrSelectableArea: false,
      expectedAssetSlot: false,
      operationalStatus: 'Available',
      openWrCount: 1,
      openWoCount: 1,
      overduePmCount: 0,
      activePtwCount: 0,
      downtimeHours30d: 1.0,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'Secondary packaging and dispatch hub.',
    },
    {
      id: 'loc-plt-2',
      locationCode: 'SITE-B-PLT-02',
      name: 'Plant 2 — Auto Packing',
      level: 'Plant',
      locationType: 'Production',
      parentId: 'loc-site-b',
      department: 'Production',
      ownerId: 'st-02',
      status: 'Active',
      criticality: 'Medium',
      isWrSelectableArea: false,
      expectedAssetSlot: false,
      operationalStatus: 'Available',
      openWrCount: 1,
      openWoCount: 1,
      overduePmCount: 0,
      activePtwCount: 0,
      downtimeHours30d: 1.0,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'Automated boxing and palletizing.',
    },
    {
      id: 'loc-area-fac',
      locationCode: 'PLT-02-FAC',
      name: 'Facility & HVAC Room',
      level: 'Area',
      locationType: 'Facility',
      parentId: 'loc-plt-2',
      department: 'Facilities',
      ownerId: 'st-05',
      status: 'Active',
      criticality: 'Medium',
      isWrSelectableArea: true,
      expectedAssetSlot: false,
      operationalStatus: 'Available',
      openWrCount: 0,
      openWoCount: 1,
      overduePmCount: 0,
      activePtwCount: 0,
      downtimeHours30d: 0,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'Building HVAC and fire suppression.',
    },
    {
      id: 'loc-fl-fac-01',
      locationCode: 'FL-FAC-01',
      name: 'AHU-02 Supply Fan Slot',
      level: 'Functional Location',
      locationType: 'Facility',
      parentId: 'loc-area-fac',
      department: 'Facilities',
      ownerId: 'st-05',
      status: 'Active',
      criticality: 'Medium',
      isWrSelectableArea: true,
      expectedAssetSlot: true,
      installedAssetId: undefined,
      installedAssetName: undefined,
      operationalStatus: 'Offline',
      openWrCount: 0,
      openWoCount: 1,
      overduePmCount: 0,
      activePtwCount: 0,
      downtimeHours30d: 4.0,
      lastUpdatedAt: now,
      lastUpdatedBy: 'Faris Rahman',
      notes: 'Awaiting new VFD-rated blower assembly.',
    },
  ]
}

function hydrateLocations(): LocationNode[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return makeSeedLocations()
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as LocationNode[]
    return makeSeedLocations()
  } catch {
    return makeSeedLocations()
  }
}

interface LocationContextValue {
  locations: LocationNode[]
  addLocation: (node: Omit<LocationNode, 'id' | 'lastUpdatedAt'>) => LocationNode
  updateLocation: (id: string, patch: Partial<LocationNode>) => void
  deactivateLocation: (id: string, actorName: string) => void
  reactivateLocation: (id: string, actorName: string) => void
  resetLocations: () => void
}

const LocationContext = createContext<LocationContextValue | null>(null)

export function LocationProvider({ children }: { children: ReactNode }) {
  const [locations, setLocations] = useState<LocationNode[]>(hydrateLocations)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(locations))
    } catch {
      // ignore storage quota errors
    }
  }, [locations])

  const addLocation = useCallback((node: Omit<LocationNode, 'id' | 'lastUpdatedAt'>): LocationNode => {
    const created: LocationNode = {
      ...node,
      id: `loc-${crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10)}`,
      lastUpdatedAt: new Date().toISOString(),
    }
    setLocations((prev) => [created, ...prev])
    return created
  }, [])

  const updateLocation = useCallback((id: string, patch: Partial<LocationNode>) => {
    setLocations((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, ...patch, lastUpdatedAt: new Date().toISOString() }
          : item,
      ),
    )
  }, [])

  const deactivateLocation = useCallback((id: string, actorName: string) => {
    setLocations((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'Inactive',
              operationalStatus: 'Offline',
              lastUpdatedAt: new Date().toISOString(),
              lastUpdatedBy: actorName,
            }
          : item,
      ),
    )
  }, [])

  const reactivateLocation = useCallback((id: string, actorName: string) => {
    setLocations((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'Active',
              operationalStatus: 'Available',
              lastUpdatedAt: new Date().toISOString(),
              lastUpdatedBy: actorName,
            }
          : item,
      ),
    )
  }, [])

  const resetLocations = useCallback(() => {
    const seed = makeSeedLocations()
    setLocations(seed)
  }, [])

  const value = useMemo(
    () => ({
      locations,
      addLocation,
      updateLocation,
      deactivateLocation,
      reactivateLocation,
      resetLocations,
    }),
    [locations, addLocation, updateLocation, deactivateLocation, reactivateLocation, resetLocations],
  )

  return createElement(LocationContext.Provider, { value }, children)
}

export function useLocationStore() {
  const ctx = useContext(LocationContext)
  if (!ctx) throw new Error('useLocationStore must be used inside LocationProvider')
  return ctx
}
