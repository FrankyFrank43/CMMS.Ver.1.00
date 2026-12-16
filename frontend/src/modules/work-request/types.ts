export type WrStatus =
  | 'Submitted'
  | 'Approved / Converted to WO'
  | 'Rejected'
  | 'Completed / Pending Acknowledgement'
  | 'Acknowledged / Closed'
  | 'Cancelled'

export interface WrAttachment {
  id: string
  name: string
  sizeLabel: string
}

export interface WrAuditEntry {
  id: string
  at: string
  by: string
  action: string
  previousValue: string
  newValue: string
  reason?: string
}

export interface WorkRequest {
  id: string
  wrNumber: string
  siteCode: string
  locationId: string
  locationPath: string
  assetId: string | null
  assetLabel: string | null
  requesterId: string
  requesterName: string
  requesterDepartment: string
  eventDate: string
  submittedAt: string
  workType: string
  workGroup: string
  priority: string
  problemDescription: string
  attachments: WrAttachment[]
  status: WrStatus
  workOrderId: string | null
  woPerformedBy?: string | null
  rejectionReason: string | null
  cancellationReason: string | null
  acknowledgedBy: string | null
  acknowledgedAt: string | null
  acknowledgementRemark: string | null
  auditTrail: WrAuditEntry[]
}
