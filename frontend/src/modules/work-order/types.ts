export type WoStatus =
  | 'Open'
  | 'Assigned'
  | 'In Progress'
  | 'In-Progress'
  | 'Pending Verify'
  | 'Completed'
  | 'Completed / Pending Verification'
  | 'Rework Required'
  | 'Closed'
  | 'Cancelled'

export type WoOriginType =
  | 'WR Conversion'
  | 'Preventive Maintenance'
  | 'Corrective'
  | 'Breakdown / Emergency'
  | 'Self-Finding'
  | 'Inspection'
  | 'Service & Repair'
  | 'Workshop Service'

export interface WoPartConsumption {
  id: string
  partCode: string
  partName: string
  quantity: number
  uom: string
}

export interface WoSignature {
  printedName: string
  signedAt: string
  meaning: string
}

export interface WoAuditEntry {
  id: string
  at: string
  by: string
  action: string
  previousValue: string
  newValue: string
  reason?: string
}

export interface WorkOrder {
  id: string
  woNumber: string
  workRequestId: string | null
  originType: WoOriginType
  siteCode: string
  locationId: string
  locationPath: string
  assetId: string | null
  assetLabel: string | null
  priority: string
  dueAt: string
  assignedTo: string | null
  assignedTeam: string | null
  status: WoStatus
  findings: string
  correctiveAction: string
  faultCode: string
  causeCode: string
  actionCode: string
  delayCode: string
  eventStartAt: string | null
  eventEndAt: string | null
  laborHours: number
  downtimeHours: number
  partsConsumed: WoPartConsumption[]
  attachments: { id: string; name: string; sizeLabel: string }[]
  completedBy: string | null
  completedSignature: WoSignature | null
  verifiedBy: string | null
  closedSignature: WoSignature | null
  closedAt: string | null
  reopenReason: string | null
  cancellationReason: string | null
  acknowledgedBy: string | null
  acknowledgedAt: string | null
  createdAt: string
  auditTrail: WoAuditEntry[]
}
