import { supabase } from '@/lib/supabase'
import type { WoAuditEntry, WorkOrder, WoStatus } from './types'

const STORAGE_KEY = 'cmms-work-orders-v1'

export function calculateSlaDueAt(priority: string, fromIso = new Date().toISOString()): string {
  const base = new Date(fromIso).getTime() || Date.now()
  let hours = 72
  if (priority.startsWith('P1')) hours = 2
  else if (priority.startsWith('P2')) hours = 24
  else if (priority.startsWith('P3')) hours = 72
  else if (priority.startsWith('P4')) hours = 168
  return new Date(base + hours * 3600 * 1000).toISOString()
}

export function generateWoNumber(existing: WorkOrder[], siteCode: string): string {
  const year = new Date().getFullYear()
  const cleanSite = (siteCode || 'SITE1').replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  const prefix = `WO-${year}-${cleanSite}-`
  const maxSeq = existing
    .filter((w) => w.woNumber.startsWith(prefix))
    .reduce((max, w) => {
      const seq = Number.parseInt(w.woNumber.slice(prefix.length), 10)
      return Number.isFinite(seq) && seq > max ? seq : max
    }, 100)
  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`
}

export function makeWoAuditEntry(
  by: string,
  action: string,
  previousValue: string,
  newValue: string,
  reason?: string,
): WoAuditEntry {
  return {
    id: `wo-aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
    by,
    action,
    previousValue,
    newValue,
    ...(reason ? { reason } : {}),
  }
}

export function loadWorkOrdersLocal(): WorkOrder[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as WorkOrder[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveWorkOrdersLocal(items: WorkOrder[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  } catch {
    // ignore storage quota errors
  }
}

interface DbWoRow {
  id: string
  wo_number: string
  work_request_id: string | null
  origin_type: WorkOrder['originType']
  site_code: string
  location_id: string
  location_path: string
  asset_id: string | null
  asset_label: string | null
  priority: string
  due_at: string | null
  assigned_to: string | null
  assigned_team: string | null
  status: WoStatus
  findings: string | null
  corrective_action: string | null
  fault_code: string | null
  cause_code: string | null
  action_code: string | null
  delay_code: string | null
  event_start_at: string | null
  event_end_at: string | null
  labor_hours: number | null
  downtime_hours: number | null
  parts_consumed: WorkOrder['partsConsumed'] | null
  attachments: WorkOrder['attachments'] | null
  completed_by: string | null
  completed_signature: WorkOrder['completedSignature'] | null
  verified_by: string | null
  closed_signature: WorkOrder['closedSignature'] | null
  closed_at: string | null
  reopen_reason: string | null
  cancellation_reason: string | null
  acknowledged_by: string | null
  acknowledged_at: string | null
  created_at: string
  work_order_audit_logs?: {
    id: string
    created_at: string
    actor_name: string
    action: string
    previous_value: string | null
    new_value: string | null
    reason: string | null
  }[]
}

function mapDbRowToWo(row: DbWoRow): WorkOrder {
  const logs = (row.work_order_audit_logs ?? [])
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
    woNumber: row.wo_number,
    workRequestId: row.work_request_id,
    originType: row.origin_type,
    siteCode: row.site_code,
    locationId: row.location_id,
    locationPath: row.location_path,
    assetId: row.asset_id,
    assetLabel: row.asset_label,
    priority: row.priority,
    dueAt: row.due_at ?? calculateSlaDueAt(row.priority, row.created_at),
    assignedTo: row.assigned_to,
    assignedTeam: row.assigned_team,
    status: row.status,
    findings: row.findings ?? '',
    correctiveAction: row.corrective_action ?? '',
    faultCode: row.fault_code ?? '',
    causeCode: row.cause_code ?? '',
    actionCode: row.action_code ?? '',
    delayCode: row.delay_code ?? '',
    eventStartAt: row.event_start_at,
    eventEndAt: row.event_end_at,
    laborHours: Number(row.labor_hours ?? 0),
    downtimeHours: Number(row.downtime_hours ?? 0),
    partsConsumed: Array.isArray(row.parts_consumed) ? row.parts_consumed : [],
    attachments: Array.isArray(row.attachments) ? row.attachments : [],
    completedBy: row.completed_by,
    completedSignature: row.completed_signature,
    verifiedBy: row.verified_by,
    closedSignature: row.closed_signature,
    closedAt: row.closed_at,
    reopenReason: row.reopen_reason,
    cancellationReason: row.cancellation_reason,
    acknowledgedBy: row.acknowledged_by,
    acknowledgedAt: row.acknowledged_at,
    createdAt: row.created_at,
    auditTrail: logs,
  }
}

export async function fetchWorkOrdersFromSupabase(): Promise<{ data: WorkOrder[] | null; error: string | null }> {
  if (!supabase) return { data: null, error: 'Supabase client is not configured.' }
  const { data, error } = await supabase
    .from('work_orders')
    .select('*, work_order_audit_logs(*)')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[WO] fetchWorkOrdersFromSupabase failed:', error)
    return { data: null, error: error.message }
  }
  return { data: ((data ?? []) as unknown as DbWoRow[]).map(mapDbRowToWo), error: null }
}

export async function createWorkOrderInSupabase(
  wo: WorkOrder,
  actorId: string | null,
): Promise<{ data: WorkOrder | null; error: string | null }> {
  if (!supabase) return { data: null, error: 'Supabase client is not configured.' }
  const { data, error } = await supabase
    .from('work_orders')
    .insert({
      wo_number: wo.woNumber,
      work_request_id: wo.workRequestId,
      origin_type: wo.originType,
      site_code: wo.siteCode,
      location_id: wo.locationId,
      location_path: wo.locationPath,
      asset_id: wo.assetId,
      asset_label: wo.assetLabel,
      priority: wo.priority,
      due_at: wo.dueAt,
      assigned_to: wo.assignedTo,
      assigned_team: wo.assignedTeam,
      status: wo.status,
      findings: wo.findings,
      corrective_action: wo.correctiveAction,
      created_by: actorId,
    })
    .select('*')
    .single()

  if (error || !data) {
    console.error('[WO] createWorkOrderInSupabase failed:', error)
    return { data: null, error: error?.message ?? 'Failed to insert work order.' }
  }

  const firstAudit = wo.auditTrail[0]
  if (firstAudit) {
    await supabase.from('work_order_audit_logs').insert({
      work_order_id: data.id,
      actor_id: actorId,
      actor_name: firstAudit.by,
      action: firstAudit.action,
      previous_value: firstAudit.previousValue,
      new_value: firstAudit.newValue,
      reason: firstAudit.reason ?? null,
    })
  }

  return { data: { ...wo, id: data.id }, error: null }
}

export async function updateWorkOrderInSupabase(
  workOrderId: string,
  patch: Record<string, unknown>,
  audit: WoAuditEntry,
  actorId: string | null,
): Promise<{ ok: boolean; error: string | null }> {
  if (!supabase) return { ok: false, error: 'Supabase client is not configured.' }
  const { error } = await supabase.from('work_orders').update(patch).eq('id', workOrderId)
  if (error) {
    console.error('[WO] updateWorkOrderInSupabase failed:', error)
    return { ok: false, error: error.message }
  }

  await supabase.from('work_order_audit_logs').insert({
    work_order_id: workOrderId,
    actor_id: actorId,
    actor_name: audit.by,
    action: audit.action,
    previous_value: audit.previousValue,
    new_value: audit.newValue,
    reason: audit.reason ?? null,
  })

  return { ok: true, error: null }
}
