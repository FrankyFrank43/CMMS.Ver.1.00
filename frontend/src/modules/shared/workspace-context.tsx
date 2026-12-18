import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/features/auth/auth-context'
import {
  CONFIG_KEY,
  DEMO_USER,
  SELF_STAFF_ID,
  makeSeed,
  type AuditLogEntry,
  type ChangeEntry,
  type RoleKey,
  type Staff,
  type WorkspaceState,
} from './workspace-data'

export interface ChangeInput {
  module: string
  entity: string
  action: string
  detail: string
}

export type AuditInput = Omit<AuditLogEntry, 'id' | 'at' | 'actor'>

interface WorkspaceContextValue {
  state: WorkspaceState
  update: (
    mutator: (draft: WorkspaceState) => void,
    change?: ChangeInput | ChangeInput[],
    audit?: AuditInput | AuditInput[],
  ) => void
  reset: () => void
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

function hydrate(): WorkspaceState {
  const seed = makeSeed()
  try {
    const raw = localStorage.getItem(CONFIG_KEY)
    if (!raw) return seed
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>
    const merged: WorkspaceState = {
      ...seed,
      ...parsed,
      general: { ...seed.general, ...(parsed.general ?? {}) },
      password: { ...seed.password, ...(parsed.password ?? {}) },
      ad: { ...seed.ad, ...(parsed.ad ?? {}) },
      permissions: parsed.permissions ?? seed.permissions,
      siteScopes: parsed.siteScopes ?? seed.siteScopes,
    }
    // Keep previously stored history in step with renamed master-data labels.
    merged.changes = merged.changes.map((entry) => ({
      ...entry,
      entity: normalizeProblemLabels(entry.entity),
      detail: normalizeProblemLabels(entry.detail),
    }))
    merged.auditLog = merged.auditLog.map((entry) => ({
      ...entry,
      detail: normalizeProblemLabels(entry.detail),
    }))
    const selfSeed = seed.staff.find((person) => person.id === SELF_STAFF_ID)
    if (
      selfSeed &&
      !merged.staff.some(
        (person) =>
          person.id === selfSeed.id ||
          person.userId === selfSeed.userId ||
          person.email.toLowerCase() === selfSeed.email.toLowerCase() ||
          person.name.toLowerCase() === selfSeed.name.toLowerCase(),
      )
    ) {
      merged.staff = [selfSeed, ...merged.staff]
    }
    return merged
  } catch {
    return seed
  }
}

function normalizeProblemLabels(value: string) {
  return value
    .replaceAll('Reported Problem', 'Problem Description')
    .replaceAll('Reported problem', 'Problem description')
    .replaceAll('reported problem', 'problem description')
}

function nowIso() {
  return new Date().toISOString()
}

export function newId(prefix: string) {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  return `${prefix}-${random}`
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { demo, status } = useAuth()
  const [state, setState] = useState<WorkspaceState>(hydrate)

  useEffect(() => {
    if (demo || status !== 'authenticated' || !supabase) return
    let active = true
    void supabase
      .from('profiles')
      .select('id, email, full_name, phone, role, is_active, auth_provider, ad_upn, must_change_password, avatar_url')
      .order('created_at', { ascending: true })
      .then(({ data, error }) => {
        if (!active || error || !data) return
        const mapped: Staff[] = data.map((row, idx) => {
          const email = String(row.email ?? '').toLowerCase()
          const isAdmin = row.role === 'admin' || email === 'admin@kossan.com'
          const roleMap: Record<string, RoleKey> = {
            admin: 'it-admin',
            manager: 'manager',
            planner: 'engineer',
            supervisor: 'supervisor',
            technician: 'technician',
            requester: 'production',
            viewer: 'champion',
          }
          return {
            id: String(row.id),
            userId: String(row.id),
            employeeId: email === 'admin@kossan.com' ? 'ADMIN-001' : `KSS-${String(idx + 1).padStart(5, '0')}`,
            name: String(row.full_name ?? row.email ?? 'User'),
            email,
            department: isAdmin ? 'IT & Systems' : 'Production',
            position: isAdmin ? 'System IT Admin (Superuser)' : 'Staff',
            sites: isAdmin ? ['Site 1 — Klang', 'Site 2 — Ipoh'] : ['Site 1 — Klang'],
            team: isAdmin ? 'Digitalization' : 'Operations',
            role: roleMap[String(row.role ?? '')] ?? 'production',
            status: row.is_active === false ? 'inactive' : 'active',
            locked: false,
            reportingTo: null,
            lastLogin: '',
            phone: String(row.phone ?? ''),
            avatarUrl: typeof row.avatar_url === 'string' ? row.avatar_url : undefined,
            authProvider: row.auth_provider === 'active_directory' ? 'active_directory' : 'local',
            adUpn: typeof row.ad_upn === 'string' ? row.ad_upn : undefined,
            mustChangePassword: Boolean(row.must_change_password),
          }
        })
        setState((prev) => ({ ...prev, staff: mapped }))
      })
    return () => {
      active = false
    }
  }, [demo, status])

  useEffect(() => {
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(state))
    } catch {
      // storage may be full or unavailable — keep the session working
    }
  }, [state])

  const update = useCallback<WorkspaceContextValue['update']>((mutator, change, audit) => {
    setState((previous) => {
      const draft =
        typeof structuredClone === 'function'
          ? structuredClone(previous)
          : (JSON.parse(JSON.stringify(previous)) as WorkspaceState)
      mutator(draft)
      const at = nowIso()
      const changes = change ? (Array.isArray(change) ? change : [change]) : []
      for (const entry of changes) {
        const record: ChangeEntry = {
          id: newId('ch'),
          at,
          by: DEMO_USER,
          module: entry.module,
          entity: entry.entity,
          action: entry.action,
          detail: entry.detail,
        }
        draft.changes = [record, ...draft.changes].slice(0, 250)
      }
      const audits = audit ? (Array.isArray(audit) ? audit : [audit]) : []
      for (const entry of audits) {
        const record: AuditLogEntry = { ...entry, id: newId('au'), at, actor: DEMO_USER }
        draft.auditLog = [record, ...draft.auditLog].slice(0, 250)
      }
      return draft
    })
  }, [])

  const reset = useCallback(() => {
    try {
      localStorage.removeItem(CONFIG_KEY)
    } catch {
      // ignore
    }
    setState(makeSeed())
  }, [])

  const value = useMemo(() => ({ state, update, reset }), [state, update, reset])

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context) throw new Error('useWorkspace must be used inside WorkspaceProvider')
  return context
}
