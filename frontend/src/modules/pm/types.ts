export type PmStepInputType =
  | 'Pass / Fail'
  | 'Yes / No'
  | 'Numeric Reading'
  | 'Text / Observation'

export type PmStepActionType = 'Inspection' | 'Service' | 'Swap' | 'Transfer'

export interface PmTaskStep {
  id: string
  stepOrder: number
  stepType?: PmStepActionType
  instruction: string
  inputType: PmStepInputType
  minLimit?: number | null
  maxLimit?: number | null
  isRequired: boolean
  photoRequired: boolean
}

export interface PmTaskList {
  id: string
  code: string
  title: string
  workGroup: string
  category: string
  estimatedDurationHrs: number
  safetyLotoNotes: string
  revision: string
  status: 'active' | 'draft' | 'inactive'
  steps: PmTaskStep[]
  createdAt: string
  auditTrail: PmAuditEntry[]
}

export type PmFrequency =
  | 'Daily'
  | 'Weekly'
  | 'Monthly'
  | 'Quarterly'
  | 'Semi-Annual'
  | 'Annual'
  | 'Custom'

export type PmScheduleStatus = 'active' | 'draft' | 'suspended' | 'inactive'

export interface PmSchedule {
  id: string
  scheduleCode: string
  title: string
  siteCode: string
  locationId: string
  locationPath: string
  assetId: string | null
  assetLabel: string | null
  taskListId: string
  frequency: PmFrequency
  customInterval?: number
  customUnit?: 'Days' | 'Weeks' | 'Months'
  meterThreshold?: number | null
  startDate: string
  nextDueDate: string
  leadTimeDays: number
  priority: string
  workGroup: string
  assignedTo: string[]
  spareParts?: { id: string; code: string; name: string; onHand: number; qty: number }[]
  consumable?: string
  vendorId?: string
  schedulingMode: 'fixed' | 'floating'
  status: PmScheduleStatus
  suspendReason?: string | null
  createdAt: string
  auditTrail: PmAuditEntry[]
}

export interface PmGenerationLog {
  id: string
  pmScheduleId: string
  woNumber: string
  dueDateCycle: string
  generatedBy: string
  generatedAt: string
}

export interface PmAuditEntry {
  id: string
  at: string
  by: string
  action: string
  previousValue: string
  newValue: string
  reason?: string
}
