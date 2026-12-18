import { getFrequencyIntervalDays } from '@/modules/master-settings/masterPmStore'
import type {
  PmAuditEntry,
  PmFrequency,
  PmGenerationLog,
  PmSchedule,
  PmTaskList,
} from './types'

const TASK_LISTS_KEY = 'cmms-pm-task-lists-v1'
const SCHEDULES_KEY = 'cmms-pm-schedules-v1'
const GEN_LOGS_KEY = 'cmms-pm-gen-logs-v1'

export function makePmAuditEntry(
  by: string,
  action: string,
  previousValue: string,
  newValue: string,
  reason?: string,
): PmAuditEntry {
  return {
    id: `pm-aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
    by,
    action,
    previousValue,
    newValue,
    ...(reason ? { reason } : {}),
  }
}

export function loadPmTaskLists(): PmTaskList[] {
  try {
    const raw = localStorage.getItem(TASK_LISTS_KEY)
    return raw ? (JSON.parse(raw) as PmTaskList[]) : []
  } catch {
    return []
  }
}

export function savePmTaskLists(items: PmTaskList[]): void {
  try {
    localStorage.setItem(TASK_LISTS_KEY, JSON.stringify(items))
  } catch {
    // ignore
  }
}

export function loadPmSchedules(): PmSchedule[] {
  try {
    const raw = localStorage.getItem(SCHEDULES_KEY)
    return raw ? (JSON.parse(raw) as PmSchedule[]) : []
  } catch {
    return []
  }
}

export function savePmSchedules(items: PmSchedule[]): void {
  try {
    localStorage.setItem(SCHEDULES_KEY, JSON.stringify(items))
  } catch {
    // ignore
  }
}

export function loadPmGenLogs(): PmGenerationLog[] {
  try {
    const raw = localStorage.getItem(GEN_LOGS_KEY)
    return raw ? (JSON.parse(raw) as PmGenerationLog[]) : []
  } catch {
    return []
  }
}

export function savePmGenLogs(items: PmGenerationLog[]): void {
  try {
    localStorage.setItem(GEN_LOGS_KEY, JSON.stringify(items))
  } catch {
    // ignore
  }
}

export function generateTaskListCode(existing: PmTaskList[]): string {
  const prefix = 'TL-'
  const maxSeq = existing.reduce((max, t) => {
    const seq = Number.parseInt(t.code.replace(prefix, ''), 10)
    return Number.isFinite(seq) && seq > max ? seq : max
  }, 0)
  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`
}

export function generateScheduleCode(existing: PmSchedule[], siteCode: string): string {
  const cleanSite = (siteCode || 'SITE1').replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  const prefix = `PM-${cleanSite}-`
  const maxSeq = existing
    .filter((s) => s.scheduleCode.startsWith(prefix))
    .reduce((max, s) => {
      const seq = Number.parseInt(s.scheduleCode.slice(prefix.length), 10)
      return Number.isFinite(seq) && seq > max ? seq : max
    }, 0)
  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`
}

export function advanceDueDate(
  baseDateStr: string,
  frequency: PmFrequency,
  customInterval = 1,
  customUnit: 'Days' | 'Weeks' | 'Months' = 'Months',
): string {
  const d = new Date(baseDateStr || new Date().toISOString().slice(0, 10))
  if (frequency === 'Custom') {
    if (customUnit === 'Days') d.setDate(d.getDate() + customInterval)
    else if (customUnit === 'Weeks') d.setDate(d.getDate() + customInterval * 7)
    else d.setMonth(d.getMonth() + customInterval)
    return d.toISOString().slice(0, 10)
  }
  const days = getFrequencyIntervalDays(frequency)
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}
