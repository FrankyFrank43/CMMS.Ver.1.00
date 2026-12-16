import { supabase } from '@/lib/supabase'
import type { WorkRequest, WrAuditEntry, WrAttachment, WrStatus } from './types'

const STORAGE_KEY = 'cmms-work-requests-v1'

const SEED_WORK_REQUESTS: WorkRequest[] = [
  {
    id: 'wr-1',
    wrNumber: 'WR-2026-SITE1-0001',
    siteCode: 'SITE1',
    locationId: 'loc-fl-ovn-01',
    locationPath: 'Site 1 — Klang > Klang Latex Plant A > Dipping Line 3 > Curing Oven Zone',
    assetId: 'ast-ovn-001',
    assetLabel: 'AST-OVN-001 · Curing Oven #1',
    requesterId: '00000000-0000-4000-8000-000000000001',
    requesterName: 'Muhd Zulfariz',
    requesterDepartment: 'Production',
    eventDate: '2026-12-14T08:15:00+08:00',
    submittedAt: '2026-12-14T08:20:00+08:00',
    workType: 'Corrective',
    workGroup: 'Mechanical',
    priority: 'P1 — Emergency',
    problemDescription: 'Oven burner temperature oscillating ±18°C above setpoint; product curing quality affected.',
    attachments: [{ id: 'att-1', name: 'oven_temp_trend.png', sizeLabel: '240 KB' }],
    status: 'Submitted',
    workOrderId: null,
    rejectionReason: null,
    cancellationReason: null,
    acknowledgedBy: null,
    acknowledgedAt: null,
    acknowledgementRemark: null,
    auditTrail: [
      {
        id: 'aud-1',
        at: '2026-12-14T08:20:00+08:00',
        by: 'Muhd Zulfariz',
        action: 'WR Created',
        previousValue: '—',
        newValue: 'Submitted (WR-2026-SITE1-0001)',
      },
    ],
  },
  {
    id: 'wr-2',
    wrNumber: 'WR-2026-SITE1-0002',
    siteCode: 'SITE1',
    locationId: 'loc-fl-pmp-02',
    locationPath: 'Site 1 — Klang > Klang Utility Plant B > Utility Zone > Chiller Pump Bay',
    assetId: 'ast-pmp-002',
    assetLabel: 'AST-PMP-002 · Chiller Circulation Pump B',
    requesterId: 'req-aisyah',
    requesterName: 'Aisyah Rahman',
    requesterDepartment: 'Utilities',
    eventDate: '2026-12-12T14:00:00+08:00',
    submittedAt: '2026-12-12T14:10:00+08:00',
    workType: 'Corrective',
    workGroup: 'Mechanical',
    priority: 'P2 — Urgent',
    problemDescription: 'Mechanical seal weeping at 15 drops/min; minor vibration on drive-end bearing.',
    attachments: [],
    status: 'Approved / Converted to WO',
    workOrderId: 'WO-2026-SITE1-0104',
    woPerformedBy: 'Hafizul Azman',
    rejectionReason: null,
    cancellationReason: null,
    acknowledgedBy: null,
    acknowledgedAt: null,
    acknowledgementRemark: null,
    auditTrail: [
      {
        id: 'aud-2a',
        at: '2026-12-12T14:10:00+08:00',
        by: 'Aisyah Rahman',
        action: 'WR Created',
        previousValue: '—',
        newValue: 'Submitted (WR-2026-SITE1-0002)',
      },
      {
        id: 'aud-2b',
        at: '2026-12-12T15:05:00+08:00',
        by: 'PEM Supervisor',
        action: 'Approved & Converted to WO',
        previousValue: 'Submitted',
        newValue: 'Approved / Converted to WO (WO-2026-SITE1-0104)',
      },
    ],
  },
  {
    id: 'wr-3',
    wrNumber: 'WR-2026-SITE1-0003',
    siteCode: 'SITE1',
    locationId: 'loc-area-pack',
    locationPath: 'Site 1 — Klang > Klang Latex Plant A > Packing Hall',
    assetId: null,
    assetLabel: null,
    requesterId: '00000000-0000-4000-8000-000000000001',
    requesterName: 'Muhd Zulfariz',
    requesterDepartment: 'Production',
    eventDate: '2026-12-10T09:30:00+08:00',
    submittedAt: '2026-12-10T09:35:00+08:00',
    workType: 'Safety',
    workGroup: 'Electrical',
    priority: 'P2 — Urgent',
    problemDescription: 'Emergency exit luminaire flickering near Packing Bay 4.',
    attachments: [],
    status: 'Completed / Pending Acknowledgement',
    workOrderId: 'WO-2026-SITE1-0098',
    woPerformedBy: 'Hafizul Azman',
    rejectionReason: null,
    cancellationReason: null,
    acknowledgedBy: null,
    acknowledgedAt: null,
    acknowledgementRemark: null,
    auditTrail: [
      {
        id: 'aud-3a',
        at: '2026-12-10T09:35:00+08:00',
        by: 'Muhd Zulfariz',
        action: 'WR Created',
        previousValue: '—',
        newValue: 'Submitted (WR-2026-SITE1-0003)',
      },
      {
        id: 'aud-3b',
        at: '2026-12-10T10:00:00+08:00',
        by: 'PEM Engineer',
        action: 'Approved & Converted to WO',
        previousValue: 'Submitted',
        newValue: 'Approved / Converted to WO (WO-2026-SITE1-0098)',
      },
      {
        id: 'aud-3c',
        at: '2026-12-11T16:40:00+08:00',
        by: 'PEM Supervisor',
        action: 'WO Verified & Closed',
        previousValue: 'Approved / Converted to WO',
        newValue: 'Completed / Pending Acknowledgement',
      },
    ],
  },
]

export function loadWorkRequests(): WorkRequest[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return SEED_WORK_REQUESTS
    const parsed = JSON.parse(raw) as WorkRequest[]
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_WORK_REQUESTS
  } catch {
    return SEED_WORK_REQUESTS
  }
}

export function saveWorkRequests(items: WorkRequest[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  } catch {
    // ignore storage quota errors
  }
}

export function generateWrNumber(existing: WorkRequest[], siteCode: string, dateIso: string): string {
  const year = new Date(dateIso).getFullYear() || new Date().getFullYear()
  const cleanSite = (siteCode || 'SITE1').replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  const prefix = `WR-${year}-${cleanSite}-`
  const maxSeq = existing
    .filter((w) => w.wrNumber.startsWith(prefix))
    .reduce((max, w) => {
      const seq = Number.parseInt(w.wrNumber.slice(prefix.length), 10)
      return Number.isFinite(seq) && seq > max ? seq : max
    }, 0)
  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`
}

export function generateWoNumber(existing: WorkRequest[], siteCode: string): string {
  const year = new Date().getFullYear()
  const cleanSite = (siteCode || 'SITE1').replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  const prefix = `WO-${year}-${cleanSite}-`
  const maxSeq = existing
    .filter((w) => w.workOrderId?.startsWith(prefix))
    .reduce((max, w) => {
      const seq = Number.parseInt((w.workOrderId ?? '').slice(prefix.length), 10)
      return Number.isFinite(seq) && seq > max ? seq : max
    }, 100)
  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`
}

export function makeAuditEntry(
  by: string,
  action: string,
  previousValue: string,
  newValue: string,
  reason?: string,
): WrAuditEntry {
  return {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
    by,
    action,
    previousValue,
    newValue,
    ...(reason ? { reason } : {}),
  }
}

export type CreateWrInput = {
  siteCode: string
  locationId: string
  locationPath: string
  assetId: string | null
  assetLabel: string | null
  requesterId: string
  requesterName: string
  requesterDepartment: string
  eventDate: string
  workType: string
  workGroup: string
  priority: string
  problemDescription: string
  attachments: WrAttachment[]
}

interface DbWorkRequestRow {
  id: string
  wr_number: string
  site_code: string
  location_id: string
  location_path: string
  asset_id: string | null
  asset_label: string | null
  requester_id: string | null
  requester_name: string
  requester_department: string
  event_date: string
  submitted_at: string
  work_type: string
  work_group: string
  priority: string
  problem_description: string
  attachments: WrAttachment[] | null
  status: WrStatus
  work_order_id: string | null
  rejection_reason: string | null
  cancellation_reason: string | null
  acknowledged_by: string | null
  acknowledged_at: string | null
  acknowledgement_remark: string | null
  work_request_audit_logs?: {
    id: string
    created_at: string
    actor_name: string
    action: string
    previous_value: string | null
    new_value: string | null
    reason: string | null
  }[]
}

function mapDbRowToWorkRequest(row: DbWorkRequestRow): WorkRequest {
  const logs = (row.work_request_audit_logs ?? [])
    .slice()
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((l) => ({
      id: l.id,
      at: l.created_at,
      by: l.actor_name,
      action: l.action,
      previousValue: l.previous_value ?? '—',
      newValue: l.new_value ?? '—',
      ...(l.reason ? { reason: l.reason } : {}),
    }))

  return {
    id: row.id,
    wrNumber: row.wr_number,
    siteCode: row.site_code,
    locationId: row.location_id,
    locationPath: row.location_path,
    assetId: row.asset_id,
    assetLabel: row.asset_label,
    requesterId: row.requester_id ?? '',
    requesterName: row.requester_name,
    requesterDepartment: row.requester_department,
    eventDate: row.event_date,
    submittedAt: row.submitted_at,
    workType: row.work_type,
    workGroup: row.work_group,
    priority: row.priority,
    problemDescription: row.problem_description,
    attachments: Array.isArray(row.attachments) ? row.attachments : [],
    status: row.status,
    workOrderId: row.work_order_id,
    rejectionReason: row.rejection_reason,
    cancellationReason: row.cancellation_reason,
    acknowledgedBy: row.acknowledged_by,
    acknowledgedAt: row.acknowledged_at,
    acknowledgementRemark: row.acknowledgement_remark,
    auditTrail: logs,
  }
}

export async function fetchWorkRequestsFromSupabase(): Promise<{ data: WorkRequest[] | null; error: string | null }> {
  if (!supabase) return { data: null, error: 'Supabase client is not configured.' }
  const { data, error } = await supabase
    .from('work_requests')
    .select('*, work_request_audit_logs(*)')
    .order('submitted_at', { ascending: false })

  if (error) {
    console.error('[WR] fetchWorkRequestsFromSupabase failed:', error)
    return { data: null, error: error.message }
  }
  return {
    data: ((data ?? []) as unknown as DbWorkRequestRow[]).map(mapDbRowToWorkRequest),
    error: null,
  }
}

export async function createWorkRequestInSupabase(
  wr: WorkRequest,
  actorId: string | null,
): Promise<{ data: WorkRequest | null; error: string | null }> {
  if (!supabase) return { data: null, error: 'Supabase client is not configured.' }
  const { data, error } = await supabase
    .from('work_requests')
    .insert({
      wr_number: wr.wrNumber,
      site_code: wr.siteCode,
      location_id: wr.locationId,
      location_path: wr.locationPath,
      asset_id: wr.assetId,
      asset_label: wr.assetLabel,
      requester_id: actorId,
      requester_name: wr.requesterName,
      requester_department: wr.requesterDepartment,
      event_date: wr.eventDate,
      submitted_at: wr.submittedAt,
      work_type: wr.workType,
      work_group: wr.workGroup,
      priority: wr.priority,
      problem_description: wr.problemDescription,
      attachments: wr.attachments,
      status: wr.status,
    })
    .select('*')
    .single()

  if (error || !data) {
    console.error('[WR] createWorkRequestInSupabase failed:', error)
    return { data: null, error: error?.message ?? 'Failed to insert work request.' }
  }

  const firstAudit = wr.auditTrail[0]
  if (firstAudit) {
    const { error: auditError } = await supabase.from('work_request_audit_logs').insert({
      work_request_id: data.id,
      actor_id: actorId,
      actor_name: firstAudit.by,
      action: firstAudit.action,
      previous_value: firstAudit.previousValue,
      new_value: firstAudit.newValue,
      reason: firstAudit.reason ?? null,
    })
    if (auditError) {
      console.error('[WR] audit log insert failed:', auditError)
      return { data: { ...wr, id: data.id }, error: `WR saved, but audit log failed: ${auditError.message}` }
    }
  }

  return { data: { ...wr, id: data.id }, error: null }
}

export async function updateWorkRequestInSupabase(
  workRequestId: string,
  patch: Record<string, unknown>,
  audit: WrAuditEntry,
  actorId: string | null,
): Promise<{ ok: boolean; error: string | null }> {
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' }
  const { error } = await supabase
    .from('work_requests')
    .update(patch)
    .eq('id', workRequestId)

  if (error) {
    console.error('[WR] updateWorkRequestInSupabase failed:', error)
    return { ok: false, error: error.message }
  }

  const { error: auditError } = await supabase.from('work_request_audit_logs').insert({
    work_request_id: workRequestId,
    actor_id: actorId,
    actor_name: audit.by,
    action: audit.action,
    previous_value: audit.previousValue,
    new_value: audit.newValue,
    reason: audit.reason ?? null,
  })

  if (auditError) {
    console.error('[WR] audit log insert failed:', auditError)
    return { ok: true, error: `WR updated, but audit log failed: ${auditError.message}` }
  }

  return { ok: true, error: null }
}
