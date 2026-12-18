/* =========================================================
   Shared workspace demo data
   Everything here is browser-persisted until Supabase is linked.
   ========================================================= */

export type RecordStatus = 'active' | 'inactive'
export type AccountStatus = 'active' | 'inactive' | 'draft'
export type CoreType = 'site' | 'plant' | 'department' | 'location' | 'priority' | 'category' | 'action'

export interface CoreItem {
  id: string
  type: CoreType
  code: string
  name: string
  description?: string
  site?: string
  kind?: string
  slaHours?: number
  status: RecordStatus
  updatedAt: string
}

export interface ProblemItem {
  id: string
  code: string
  name: string
  category: string
  description: string
  status: RecordStatus
}

export interface ProblemTemplate {
  id: string
  name: string
  area: string
  problemIds: string[]
  status: RecordStatus
}

export interface AreaLink {
  id: string
  area: string
  templateId: string
  status: RecordStatus
}

export interface FaultCode {
  id: string
  code: string
  description: string
  category: string
  status: RecordStatus
}

export interface FaultTemplate {
  id: string
  name: string
  equipmentType: string
  codeIds: string[]
  status: RecordStatus
}

export interface AssetMapping {
  id: string
  assetType: string
  templateId: string
  flag: 'Fixed' | 'Transferable'
  autoAssign: boolean
  status: RecordStatus
}

export interface GeneralSettings {
  title: string
  defaultSite: string
  timezone: string
  dateFormat: string
  timeFormat: string
  sessionTimeout: number
  supportEmail: string
}

export interface AutomationRule {
  id: string
  name: string
  trigger: string
  conditions: string
  action: string
  owner: string
  active: boolean
  lastRun: string
}

export interface ResponsibilityGroup {
  id: string
  name: string
  department: string
  level1: string[]
  level2: string[]
  level3: string[]
  active: boolean
}

export interface NotificationRule {
  id: string
  event: string
  reminderHours: number
  level2Hours: number
  level3Hours: number
  channel: 'Email' | 'In-System' | 'Email + In-System'
  active: boolean
}

export interface ReauthEntry {
  id: string
  module: string
  action: string
  roles: string[]
  active: boolean
}

export type AuditEvent = 'create' | 'edit' | 'status' | 'approval' | 'export'

export interface AuditModuleConfig {
  id: string
  module: string
  events: Record<AuditEvent, boolean>
  reasonRequired: boolean
}

export interface AuditLogEntry {
  id: string
  at: string
  actor: string
  module: string
  event: AuditEvent
  reference: string
  detail: string
  reason?: string
}

export interface DocumentConfig {
  id: string
  recordType: string
  format: string
  revision: string
  effectiveDate: string
  status: 'Active' | 'Draft' | 'Superseded'
}

export interface PasswordPolicy {
  minLength: number
  requireUppercase: boolean
  requireNumber: boolean
  requireSymbol: boolean
  expiryDays: number
  lockoutThreshold: number
  mfaRequired: boolean
}

export interface AdConfig {
  enabled: boolean
  provider: 'Microsoft Entra ID' | 'On-prem AD' | 'Okta'
  domain: string
  tenantId: string
  status: 'Connected' | 'Not configured' | 'Error'
  lastSync: string
}

export type RoleKey =
  | 'production'
  | 'technician'
  | 'supervisor'
  | 'engineer'
  | 'manager'
  | 'champion'
  | 'it-admin'

export interface RoleDef {
  key: RoleKey
  name: string
  short: string
  description: string
  tone: 'info' | 'neutral' | 'warning' | 'success' | 'brand' | 'danger'
}

export const ROLES: RoleDef[] = [
  {
    key: 'production',
    name: 'Production User / Requester',
    short: 'Production User',
    description: 'Raise/edit own WR before acceptance, acknowledge completed WO, view own history.',
    tone: 'info',
  },
  {
    key: 'technician',
    name: 'Technician',
    short: 'Technician',
    description: 'Log labour/timecard, execute assigned WO & PM checklists, upload photos, submit for verification.',
    tone: 'neutral',
  },
  {
    key: 'supervisor',
    name: 'Supervisor / Tech Lead',
    short: 'Supervisor',
    description: 'Create WOs/work plans, assign teams/technicians, verify & complete WOs.',
    tone: 'warning',
  },
  {
    key: 'engineer',
    name: 'Maintenance Engineer',
    short: 'Engineer',
    description: 'Create WOs, PM schedules, task lists, asset records; approve technical changes & asset transfers.',
    tone: 'success',
  },
  {
    key: 'manager',
    name: 'Engineering Manager',
    short: 'Engineering Manager',
    description: 'Approve PM deferrals, PM closure, asset transfer/swap/disposal, improvement projects; executive dashboard.',
    tone: 'brand',
  },
  {
    key: 'champion',
    name: 'Site Champion',
    short: 'Site Champion',
    description: 'Manage assigned site assets, locations, PMs, meters, vendors, and site master data.',
    tone: 'info',
  },
  {
    key: 'it-admin',
    name: 'System IT Admin (Superuser)',
    short: 'System IT Admin',
    description: 'Manage accounts, roles, permissions, master settings, integrations, audit trail.',
    tone: 'danger',
  },
]

export const ROLE_BY_KEY: Record<RoleKey, RoleDef> = Object.fromEntries(
  ROLES.map((role) => [role.key, role]),
) as Record<RoleKey, RoleDef>

export const ACCESS_MODULES = [
  'Dashboard',
  'Work Request',
  'Work Order',
  'Preventive Maintenance',
  'Assets',
  'Location / Area',
  'Sparepart',
  'Meters',
  'Permit To Work',
  'Projects',
  'Vendors',
  'Master Settings',
  'Administration',
] as const

export type AccessModule = (typeof ACCESS_MODULES)[number]
export type ActionKey = 'view' | 'create' | 'update' | 'approve' | 'export'
export const ACTIONS: { key: ActionKey; label: string }[] = [
  { key: 'view', label: 'View' },
  { key: 'create', label: 'Create' },
  { key: 'update', label: 'Update' },
  { key: 'approve', label: 'Approve / Close' },
  { key: 'export', label: 'Export' },
]

export type PermissionSet = Record<AccessModule, Record<ActionKey, boolean>>
export interface SiteScope {
  scope: 'All sites' | 'Assigned sites' | 'Primary site'
  reviewDate: string
}

export interface Staff {
  id: string
  employeeId: string
  name: string
  email: string
  department: string
  position: string
  sites: string[]
  team: string
  role: RoleKey
  status: AccountStatus
  locked: boolean
  reportingTo: string | null
  lastLogin: string
  phone: string
  userId?: string
  avatarUrl?: string
  authProvider?: 'active_directory' | 'local'
  adUpn?: string
  mustChangePassword?: boolean
}

export interface SodRule {
  id: string
  name: string
  description: string
  active: boolean
}

export interface ChangeEntry {
  id: string
  at: string
  by: string
  module: string
  entity: string
  action: string
  detail: string
}

export interface WorkspaceState {
  core: CoreItem[]
  problems: ProblemItem[]
  problemTemplates: ProblemTemplate[]
  areaLinks: AreaLink[]
  faultCodes: FaultCode[]
  faultTemplates: FaultTemplate[]
  assetMappings: AssetMapping[]
  general: GeneralSettings
  automationRules: AutomationRule[]
  groups: ResponsibilityGroup[]
  notificationRules: NotificationRule[]
  reauth: ReauthEntry[]
  auditConfig: AuditModuleConfig[]
  auditLog: AuditLogEntry[]
  documents: DocumentConfig[]
  password: PasswordPolicy
  ad: AdConfig
  staff: Staff[]
  permissions: Record<RoleKey, PermissionSet>
  siteScopes: Record<RoleKey, SiteScope>
  sodRules: SodRule[]
  changes: ChangeEntry[]
}

export const CONFIG_KEY = 'cmms-workspace-v1'
export const DEMO_USER = 'Muhd Zulfariz'
export const SELF_STAFF_ID = 'st-017'
export const SITE_NAMES = ['Site 1 — Klang', 'Site 2 — Ipoh'] as const
export const DEPARTMENTS = [
  'Mechanical Maintenance',
  'Electrical & Automation',
  'Instrumentation',
  'Utilities',
  'Production',
  'Engineering',
  'Quality Assurance',
  'IT & Systems',
] as const
export const PROBLEM_CATEGORIES = ['Electrical', 'Mechanical', 'Automation', 'Utility', 'Workshop'] as const
export const FAULT_CATEGORIES = ['Electrical', 'Mechanical', 'Utility', 'Automation'] as const

const departments = [...DEPARTMENTS]
const sites = [...SITE_NAMES]

const staffSeed: Staff[] = [
  {
    id: SELF_STAFF_ID,
    employeeId: 'KSS-10001',
    name: 'Muhd Zulfariz',
    email: 'manager@kossan.com',
    department: 'Engineering',
    position: 'Maintenance Manager',
    sites: ['Site 1 — Klang', 'Site 2 — Ipoh'],
    team: 'Maintenance Management',
    role: 'manager',
    status: 'active',
    locked: false,
    reportingTo: null,
    lastLogin: '2026-12-10T08:45:00+08:00',
    phone: '+60 12-345 6789',
    userId: '00000000-0000-4000-8000-000000000001',
    avatarUrl:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=96&h=96&q=80',
  },
  {
    id: 'st-001',
    employeeId: 'KSS-10021',
    name: 'Azlan Rahman',
    email: 'azlan.rahman@kossan.com',
    department: 'Engineering',
    position: 'Engineering Manager',
    sites: ['Site 1 — Klang', 'Site 2 — Ipoh'],
    team: 'Engineering Leadership',
    role: 'manager',
    status: 'active',
    locked: false,
    reportingTo: null,
    lastLogin: '2026-12-10T07:42:00+08:00',
    phone: '+60 12-330 4411',
  },
  {
    id: 'st-002',
    employeeId: 'KSS-10108',
    name: 'Zulkifli Hassan',
    email: 'zulkifli.hassan@kossan.com',
    department: 'Engineering',
    position: 'Senior Manager — Plant Operations',
    sites: ['Site 1 — Klang'],
    team: 'Senior Management',
    role: 'manager',
    status: 'active',
    locked: false,
    reportingTo: null,
    lastLogin: '2026-12-09T18:12:00+08:00',
    phone: '+60 12-771 2088',
  },
  {
    id: 'st-003',
    employeeId: 'KSS-10244',
    name: 'Farid Rahman',
    email: 'farid.rahman@kossan.com',
    department: 'Mechanical Maintenance',
    position: 'Maintenance Supervisor',
    sites: ['Site 1 — Klang'],
    team: 'Mechanical A',
    role: 'supervisor',
    status: 'active',
    locked: false,
    reportingTo: 'st-001',
    lastLogin: '2026-12-10T06:58:00+08:00',
    phone: '+60 13-402 1190',
  },
  {
    id: 'st-004',
    employeeId: 'KSS-10310',
    name: 'Aisyah Zain',
    email: 'aisyah.zain@kossan.com',
    department: 'Instrumentation',
    position: 'Instrumentation Supervisor',
    sites: ['Site 1 — Klang'],
    team: 'Instrumentation',
    role: 'supervisor',
    status: 'active',
    locked: false,
    reportingTo: 'st-001',
    lastLogin: '2026-12-10T07:05:00+08:00',
    phone: '+60 12-908 3341',
  },
  {
    id: 'st-005',
    employeeId: 'KSS-10402',
    name: 'Hakim Osman',
    email: 'hakim.osman@kossan.com',
    department: 'Mechanical Maintenance',
    position: 'Maintenance Engineer',
    sites: ['Site 1 — Klang', 'Site 2 — Ipoh'],
    team: 'Reliability',
    role: 'engineer',
    status: 'active',
    locked: false,
    reportingTo: 'st-001',
    lastLogin: '2026-12-10T08:02:00+08:00',
    phone: '+60 11-230 9912',
  },
  {
    id: 'st-006',
    employeeId: 'KSS-10418',
    name: 'Nurul Izzah',
    email: 'nurul.izzah@kossan.com',
    department: 'Engineering',
    position: 'Maintenance Planner',
    sites: ['Site 1 — Klang'],
    team: 'Planning',
    role: 'engineer',
    status: 'active',
    locked: false,
    reportingTo: 'st-001',
    lastLogin: '2026-12-10T07:25:00+08:00',
    phone: '+60 12-661 7012',
  },
  {
    id: 'st-007',
    employeeId: 'KSS-10511',
    name: 'Ravi Kumar',
    email: 'ravi.kumar@kossan.com',
    department: 'Mechanical Maintenance',
    position: 'Senior Technician',
    sites: ['Site 1 — Klang'],
    team: 'Mechanical A',
    role: 'technician',
    status: 'active',
    locked: false,
    reportingTo: 'st-003',
    lastLogin: '2026-12-10T06:44:00+08:00',
    phone: '+60 16-552 8830',
  },
  {
    id: 'st-008',
    employeeId: 'KSS-10524',
    name: 'Mei Ling',
    email: 'mei.ling@kossan.com',
    department: 'Electrical & Automation',
    position: 'Electrical Technician',
    sites: ['Site 1 — Klang'],
    team: 'Electrical A',
    role: 'technician',
    status: 'active',
    locked: false,
    reportingTo: 'st-003',
    lastLogin: '2026-12-09T22:31:00+08:00',
    phone: '+60 12-447 2201',
  },
  {
    id: 'st-009',
    employeeId: 'KSS-10537',
    name: 'Daniel Tan',
    email: 'daniel.tan@kossan.com',
    department: 'Electrical & Automation',
    position: 'Automation Technician',
    sites: ['Site 1 — Klang', 'Site 2 — Ipoh'],
    team: 'Automation',
    role: 'technician',
    status: 'active',
    locked: true,
    reportingTo: 'st-004',
    lastLogin: '2026-12-08T14:10:00+08:00',
    phone: '+60 12-702 5541',
  },
  {
    id: 'st-010',
    employeeId: 'KSS-10602',
    name: 'Hafiz Ismail',
    email: 'hafiz.ismail@kossan.com',
    department: 'Utilities',
    position: 'Utilities Technician',
    sites: ['Site 1 — Klang'],
    team: 'Utilities',
    role: 'technician',
    status: 'inactive',
    locked: false,
    reportingTo: 'st-003',
    lastLogin: '2026-10-28T16:55:00+08:00',
    phone: '+60 17-380 2204',
  },
  {
    id: 'st-011',
    employeeId: 'KSS-10618',
    name: 'Siti Hajar',
    email: 'siti.hajar@kossan.com',
    department: 'Production',
    position: 'Production Executive',
    sites: ['Site 1 — Klang'],
    team: 'Dipping Line 2',
    role: 'production',
    status: 'active',
    locked: false,
    reportingTo: null,
    lastLogin: '2026-12-10T06:20:00+08:00',
    phone: '+60 12-229 7810',
  },
  {
    id: 'st-012',
    employeeId: 'KSS-10631',
    name: 'Rosli Ahmad',
    email: 'rosli.ahmad@kossan.com',
    department: 'Quality Assurance',
    position: 'Site Champion — Klang',
    sites: ['Site 1 — Klang'],
    team: 'Site Leadership',
    role: 'champion',
    status: 'active',
    locked: false,
    reportingTo: 'st-001',
    lastLogin: '2026-12-10T07:51:00+08:00',
    phone: '+60 12-580 0031',
  },
  {
    id: 'st-013',
    employeeId: 'KSS-10704',
    name: 'Lim Wei Jie',
    email: 'wei.jie@kossan.com',
    department: 'IT & Systems',
    position: 'IT Systems Administrator',
    sites: ['Site 1 — Klang', 'Site 2 — Ipoh'],
    team: 'IT Operations',
    role: 'it-admin',
    status: 'active',
    locked: false,
    reportingTo: null,
    lastLogin: '2026-12-10T08:31:00+08:00',
    phone: '+60 12-900 4812',
  },
  {
    id: 'st-014',
    employeeId: 'KSS-10718',
    name: 'Kavitha Raj',
    email: 'kavitha.raj@kossan.com',
    department: 'Quality Assurance',
    position: 'QA Executive',
    sites: ['Site 1 — Klang'],
    team: 'Quality Systems',
    role: 'production',
    status: 'active',
    locked: false,
    reportingTo: null,
    lastLogin: '2026-12-09T17:20:00+08:00',
    phone: '+60 12-411 7702',
  },
  {
    id: 'st-015',
    employeeId: 'KSS-10729',
    name: 'Suresh Menon',
    email: 'suresh.menon@kossan.com',
    department: 'Utilities',
    position: 'Utilities Engineer',
    sites: ['Site 2 — Ipoh'],
    team: 'Utilities',
    role: 'engineer',
    status: 'inactive',
    locked: false,
    reportingTo: 'st-001',
    lastLogin: '2026-09-19T11:04:00+08:00',
    phone: '+60 12-600 1145',
  },
  {
    id: 'st-016',
    employeeId: 'KSS-10733',
    name: 'Amirul Asyraf',
    email: 'amirul.asyraf@kossan.com',
    department: 'Mechanical Maintenance',
    position: 'Mechanical Technician',
    sites: ['Site 2 — Ipoh'],
    team: 'Mechanical B',
    role: 'technician',
    status: 'inactive',
    locked: false,
    reportingTo: 'st-003',
    lastLogin: '2026-11-02T09:12:00+08:00',
    phone: '+60 12-337 0098',
  },
]

function permission(
  entries: Partial<Record<AccessModule, ActionKey[]>>,
): PermissionSet {
  const result = {} as PermissionSet
  for (const moduleName of ACCESS_MODULES) {
    const allowed = entries[moduleName] ?? ['view']
    result[moduleName] = {
      view: allowed.includes('view'),
      create: allowed.includes('create'),
      update: allowed.includes('update'),
      approve: allowed.includes('approve'),
      export: allowed.includes('export'),
    }
  }
  return result
}

const permissionsSeed: Record<RoleKey, PermissionSet> = {
  production: permission({
    Dashboard: ['view'],
    'Work Request': ['view', 'create', 'update'],
    'Work Order': ['view', 'approve'],
    Assets: ['view'],
    'Location / Area': ['view'],
  }),
  technician: permission({
    Dashboard: ['view'],
    'Work Request': ['view', 'create'],
    'Work Order': ['view', 'update'],
    'Preventive Maintenance': ['view', 'update'],
    Assets: ['view'],
    'Location / Area': ['view'],
    Sparepart: ['view', 'update'],
    Meters: ['view', 'create'],
  }),
  supervisor: permission({
    Dashboard: ['view', 'export'],
    'Work Request': ['view', 'create', 'update', 'approve'],
    'Work Order': ['view', 'create', 'update', 'approve', 'export'],
    'Preventive Maintenance': ['view', 'create', 'update'],
    Assets: ['view'],
    'Location / Area': ['view'],
    Sparepart: ['view', 'create', 'update'],
    Meters: ['view', 'create'],
    'Permit To Work': ['view', 'create', 'update', 'approve'],
    Projects: ['view'],
  }),
  engineer: permission({
    Dashboard: ['view', 'export'],
    'Work Request': ['view', 'update', 'approve'],
    'Work Order': ['view', 'create', 'update', 'approve', 'export'],
    'Preventive Maintenance': ['view', 'create', 'update', 'approve', 'export'],
    Assets: ['view', 'create', 'update', 'approve'],
    'Location / Area': ['view', 'create', 'update'],
    Sparepart: ['view', 'create', 'update'],
    Meters: ['view', 'create', 'update'],
    'Permit To Work': ['view', 'create', 'update'],
    Projects: ['view', 'create', 'update'],
    Vendors: ['view'],
  }),
  manager: permission({
    Dashboard: ['view', 'export'],
    'Work Request': ['view', 'approve'],
    'Work Order': ['view', 'approve', 'export'],
    'Preventive Maintenance': ['view', 'approve', 'export'],
    Assets: ['view', 'approve', 'export'],
    'Location / Area': ['view', 'export'],
    Sparepart: ['view', 'export'],
    Meters: ['view', 'export'],
    'Permit To Work': ['view', 'approve'],
    Projects: ['view', 'create', 'update', 'approve', 'export'],
    Vendors: ['view', 'approve'],
    'Master Settings': ['view'],
  }),
  champion: permission({
    Dashboard: ['view', 'export'],
    'Work Request': ['view', 'create', 'update'],
    'Work Order': ['view', 'create', 'update', 'export'],
    'Preventive Maintenance': ['view', 'create', 'update'],
    Assets: ['view', 'create', 'update'],
    'Location / Area': ['view', 'create', 'update'],
    Sparepart: ['view', 'create', 'update'],
    Meters: ['view', 'create', 'update'],
    'Permit To Work': ['view', 'create'],
    Projects: ['view'],
    Vendors: ['view', 'create', 'update'],
    'Master Settings': ['view', 'update'],
  }),
  'it-admin': permission(
    Object.fromEntries(ACCESS_MODULES.map((moduleName) => [moduleName, ['view', 'create', 'update', 'approve', 'export']])) as Record<
      AccessModule,
      ActionKey[]
    >,
  ),
}

const siteScopesSeed: Record<RoleKey, SiteScope> = {
  production: { scope: 'Primary site', reviewDate: '2027-01-31' },
  technician: { scope: 'Primary site', reviewDate: '2027-01-31' },
  supervisor: { scope: 'Assigned sites', reviewDate: '2027-03-31' },
  engineer: { scope: 'Assigned sites', reviewDate: '2027-03-31' },
  manager: { scope: 'All sites', reviewDate: '2027-06-30' },
  champion: { scope: 'Assigned sites', reviewDate: '2027-03-31' },
  'it-admin': { scope: 'All sites', reviewDate: '2027-06-30' },
}

const coreSeed: CoreItem[] = [
  { id: 'core-site-1', type: 'site', code: 'SITE1', name: 'Site 1 — Klang', description: 'Primary manufacturing site', site: 'Site 1 — Klang', status: 'active', updatedAt: '2026-11-02T09:12:00+08:00' },
  { id: 'core-site-2', type: 'site', code: 'SITE2', name: 'Site 2 — Ipoh', description: 'Secondary manufacturing site', site: 'Site 2 — Ipoh', status: 'active', updatedAt: '2026-10-12T09:12:00+08:00' },
  { id: 'core-plant-1', type: 'plant', code: 'PLT-KLG-A', name: 'Klang Latex Plant A', description: 'Latex dipping and packing', site: 'Site 1 — Klang', status: 'active', updatedAt: '2026-11-02T09:12:00+08:00' },
  { id: 'core-plant-2', type: 'plant', code: 'PLT-KLG-B', name: 'Klang Utility Plant B', description: 'Boilers, compressors and WWTP', site: 'Site 1 — Klang', status: 'active', updatedAt: '2026-10-18T14:20:00+08:00' },
  { id: 'core-plant-3', type: 'plant', code: 'PLT-IPH-A', name: 'Ipoh Plant A', description: 'Site 2 manufacturing', site: 'Site 2 — Ipoh', status: 'inactive', updatedAt: '2026-08-04T10:05:00+08:00' },
  { id: 'core-dept-1', type: 'department', code: 'MECH', name: 'Mechanical Maintenance', description: 'Rotating and static equipment', status: 'active', updatedAt: '2026-09-12T08:40:00+08:00' },
  { id: 'core-dept-2', type: 'department', code: 'ELEC', name: 'Electrical & Automation', description: 'Power, drives and controls', status: 'active', updatedAt: '2026-09-12T08:40:00+08:00' },
  { id: 'core-dept-3', type: 'department', code: 'INST', name: 'Instrumentation', description: 'Field instruments and metering', status: 'active', updatedAt: '2026-09-12T08:40:00+08:00' },
  { id: 'core-dept-4', type: 'department', code: 'UTIL', name: 'Utilities', description: 'Steam, air, water and effluent', status: 'active', updatedAt: '2026-09-12T08:40:00+08:00' },
  { id: 'core-dept-5', type: 'department', code: 'PROD', name: 'Production', description: 'Dipping, packing and warehouse', status: 'active', updatedAt: '2026-09-12T08:40:00+08:00' },
  { id: 'core-loc-1', type: 'location', code: 'L3-DIP', name: 'Dipping Line 3', kind: 'Line', site: 'Site 1 — Klang', status: 'active', updatedAt: '2026-11-20T11:15:00+08:00' },
  { id: 'core-loc-2', type: 'location', code: 'Z-UTIL', name: 'Utility Zone', kind: 'Zone', site: 'Site 1 — Klang', status: 'active', updatedAt: '2026-10-01T09:30:00+08:00' },
  { id: 'core-loc-3', type: 'location', code: 'A-PACK', name: 'Packing Hall', kind: 'Area', site: 'Site 1 — Klang', status: 'active', updatedAt: '2026-10-01T09:30:00+08:00' },
  { id: 'core-loc-4', type: 'location', code: 'FL-AG11', name: 'Agitator AG-11 Position', kind: 'Functional Location', site: 'Site 1 — Klang', status: 'active', updatedAt: '2026-11-22T16:05:00+08:00' },
  { id: 'core-loc-5', type: 'location', code: 'FL-BLR01', name: 'Boiler BL-01 Position', kind: 'Functional Location', site: 'Site 1 — Klang', status: 'active', updatedAt: '2026-11-22T16:05:00+08:00' },
  { id: 'core-prio-1', type: 'priority', code: 'P1', name: 'Emergency', description: 'Production stopped or safety risk', slaHours: 2, status: 'active', updatedAt: '2026-09-01T08:00:00+08:00' },
  { id: 'core-prio-2', type: 'priority', code: 'P2', name: 'Urgent', description: 'Production impaired, workaround available', slaHours: 24, status: 'active', updatedAt: '2026-09-01T08:00:00+08:00' },
  { id: 'core-prio-3', type: 'priority', code: 'P3', name: 'Normal', description: 'Planned corrective maintenance', slaHours: 72, status: 'active', updatedAt: '2026-09-01T08:00:00+08:00' },
  { id: 'core-prio-4', type: 'priority', code: 'P4', name: 'Planned', description: 'Scheduled improvement or shutdown work', slaHours: 168, status: 'active', updatedAt: '2026-09-01T08:00:00+08:00' },
  { id: 'core-cat-1', type: 'category', code: 'ELEC', name: 'Electrical', description: 'Power distribution, motors and drives', status: 'active', updatedAt: '2026-09-01T08:00:00+08:00' },
  { id: 'core-cat-2', type: 'category', code: 'MECH', name: 'Mechanical', description: 'Pumps, gearboxes, conveyors and piping', status: 'active', updatedAt: '2026-09-01T08:00:00+08:00' },
  { id: 'core-cat-3', type: 'category', code: 'AUTO', name: 'Automation', description: 'PLC, HMI, sensors and control logic', status: 'active', updatedAt: '2026-09-01T08:00:00+08:00' },
  { id: 'core-cat-4', type: 'category', code: 'WORK', name: 'Workshop', description: 'Fabrication, machining and bench work', status: 'active', updatedAt: '2026-09-01T08:00:00+08:00' },
  { id: 'core-cat-5', type: 'category', code: 'UTIL', name: 'Utility', description: 'Steam, compressed air, water and effluent', status: 'active', updatedAt: '2026-09-01T08:00:00+08:00' },
  { id: 'core-act-1', type: 'action', code: 'ACT-01', name: 'Inspect & Adjust', description: 'Visual inspection followed by adjustment', status: 'active', updatedAt: '2026-09-01T08:00:00+08:00' },
  { id: 'core-act-2', type: 'action', code: 'ACT-02', name: 'Replace Part', description: 'Replace defective component with spare', status: 'active', updatedAt: '2026-09-01T08:00:00+08:00' },
  { id: 'core-act-3', type: 'action', code: 'ACT-03', name: 'Lubricate', description: 'Apply specified lubricant and quantity', status: 'active', updatedAt: '2026-09-01T08:00:00+08:00' },
  { id: 'core-act-4', type: 'action', code: 'ACT-04', name: 'Calibrate', description: 'Calibrate against a traceable reference', status: 'active', updatedAt: '2026-09-01T08:00:00+08:00' },
  { id: 'core-act-5', type: 'action', code: 'ACT-05', name: 'Clean', description: 'Clean equipment and surrounding area', status: 'active', updatedAt: '2026-09-01T08:00:00+08:00' },
  { id: 'core-act-6', type: 'action', code: 'ACT-06', name: 'Test & Verify', description: 'Function test and record result', status: 'active', updatedAt: '2026-09-01T08:00:00+08:00' },
]

const problemsSeed: ProblemItem[] = [
  { id: 'prb-1', code: 'PRB-001', name: 'No power / trip', category: 'Electrical', description: 'Equipment will not start or breaker tripped', status: 'active' },
  { id: 'prb-2', code: 'PRB-002', name: 'Abnormal noise', category: 'Mechanical', description: 'Grinding, knocking or vibration from equipment', status: 'active' },
  { id: 'prb-3', code: 'PRB-003', name: 'Overheating', category: 'Mechanical', description: 'Bearing, motor or heater above normal temperature', status: 'active' },
  { id: 'prb-4', code: 'PRB-004', name: 'Leak — steam', category: 'Utility', description: 'Visible steam leak from pipework or valve', status: 'active' },
  { id: 'prb-5', code: 'PRB-005', name: 'Leak — chemical', category: 'Utility', description: 'Chemical or latex leak requiring containment', status: 'active' },
  { id: 'prb-6', code: 'PRB-006', name: 'Sensor reading error', category: 'Automation', description: 'Instrument reading drifting or frozen', status: 'active' },
  { id: 'prb-7', code: 'PRB-007', name: 'PLC / HMI alarm', category: 'Automation', description: 'Control system alarm or communication fault', status: 'active' },
  { id: 'prb-8', code: 'PRB-008', name: 'Conveyor jam', category: 'Mechanical', description: 'Product jam or chain slipped on conveyor', status: 'active' },
  { id: 'prb-9', code: 'PRB-009', name: 'Burner flame failure', category: 'Utility', description: 'Burner fails to light or flame drops out', status: 'active' },
  { id: 'prb-10', code: 'PRB-010', name: 'Air pressure low', category: 'Utility', description: 'Compressed air header below setpoint', status: 'active' },
  { id: 'prb-11', code: 'PRB-011', name: 'Water flow low', category: 'Utility', description: 'Cooling or process water flow below target', status: 'active' },
  { id: 'prb-12', code: 'PRB-012', name: 'Mechanical seal leak', category: 'Mechanical', description: 'Product or water leaking at pump seal', status: 'active' },
  { id: 'prb-13', code: 'PRB-013', name: 'VFD fault', category: 'Electrical', description: 'Variable frequency drive alarm or trip', status: 'active' },
  { id: 'prb-14', code: 'PRB-014', name: 'Instrument air failure', category: 'Utility', description: 'No instrument air to valve or transmitter', status: 'inactive' },
]

const problemTemplatesSeed: ProblemTemplate[] = [
  { id: 'pt-1', name: 'Oven Problem', area: 'Dipping Ovens', problemIds: ['prb-1', 'prb-3', 'prb-9', 'prb-10'], status: 'active' },
  { id: 'pt-2', name: 'Leach Tank Problem', area: 'Latex Preparation', problemIds: ['prb-5', 'prb-12', 'prb-6', 'prb-11'], status: 'active' },
  { id: 'pt-3', name: 'Packing Line Problem', area: 'Packing', problemIds: ['prb-1', 'prb-8', 'prb-13', 'prb-7'], status: 'active' },
  { id: 'pt-4', name: 'Boiler House Problem', area: 'Utilities', problemIds: ['prb-4', 'prb-9', 'prb-11', 'prb-10'], status: 'active' },
  { id: 'pt-5', name: 'Compressor Problem', area: 'Utilities', problemIds: ['prb-1', 'prb-3', 'prb-10', 'prb-13'], status: 'active' },
  { id: 'pt-6', name: 'General Building Problem', area: 'Facilities', problemIds: ['prb-1', 'prb-2', 'prb-4'], status: 'inactive' },
]

const areaLinksSeed: AreaLink[] = [
  { id: 'al-1', area: 'Dipping Ovens', templateId: 'pt-1', status: 'active' },
  { id: 'al-2', area: 'Latex Preparation', templateId: 'pt-2', status: 'active' },
  { id: 'al-3', area: 'Packing', templateId: 'pt-3', status: 'active' },
  { id: 'al-4', area: 'Utilities', templateId: 'pt-4', status: 'active' },
  { id: 'al-5', area: 'Compressed Air', templateId: 'pt-5', status: 'active' },
  { id: 'al-6', area: 'Facilities', templateId: 'pt-6', status: 'inactive' },
]

const faultCodesSeed: FaultCode[] = [
  { id: 'fc-1', code: 'F-EL-001', description: 'Contactor coil open circuit', category: 'Electrical', status: 'active' },
  { id: 'fc-2', code: 'F-EL-002', description: 'Motor winding insulation failure', category: 'Electrical', status: 'active' },
  { id: 'fc-3', code: 'F-EL-003', description: 'VFD overcurrent trip', category: 'Electrical', status: 'active' },
  { id: 'fc-4', code: 'F-EL-004', description: 'Earth leakage trip', category: 'Electrical', status: 'active' },
  { id: 'fc-5', code: 'F-ME-001', description: 'Bearing outer race spalling', category: 'Mechanical', status: 'active' },
  { id: 'fc-6', code: 'F-ME-002', description: 'Mechanical seal face wear', category: 'Mechanical', status: 'active' },
  { id: 'fc-7', code: 'F-ME-003', description: 'Coupling misalignment', category: 'Mechanical', status: 'active' },
  { id: 'fc-8', code: 'F-ME-004', description: 'Gear tooth pitting', category: 'Mechanical', status: 'active' },
  { id: 'fc-9', code: 'F-AU-001', description: 'PLC digital output failure', category: 'Automation', status: 'active' },
  { id: 'fc-10', code: 'F-AU-002', description: 'Analogue input drift', category: 'Automation', status: 'active' },
  { id: 'fc-11', code: 'F-AU-003', description: 'HMI communication timeout', category: 'Automation', status: 'active' },
  { id: 'fc-12', code: 'F-UT-001', description: 'Steam trap blocked', category: 'Utility', status: 'active' },
  { id: 'fc-13', code: 'F-UT-002', description: 'Compressed air leak at joint', category: 'Utility', status: 'active' },
  { id: 'fc-14', code: 'F-UT-003', description: 'Burner nozzle carbon build-up', category: 'Utility', status: 'active' },
  { id: 'fc-15', code: 'F-UT-004', description: 'Cooling tower fan belt slip', category: 'Utility', status: 'inactive' },
]

const faultTemplatesSeed: FaultTemplate[] = [
  { id: 'ft-1', name: 'Line Gas Burner', equipmentType: 'Gas Burner', codeIds: ['fc-14', 'fc-1', 'fc-10', 'fc-12'], status: 'active' },
  { id: 'ft-2', name: 'Induction Motor', equipmentType: 'Motor', codeIds: ['fc-2', 'fc-1', 'fc-5', 'fc-7'], status: 'active' },
  { id: 'ft-3', name: 'Centrifugal Pump', equipmentType: 'Pump', codeIds: ['fc-6', 'fc-5', 'fc-7', 'fc-2'], status: 'active' },
  { id: 'ft-4', name: 'Metering Pump', equipmentType: 'Metering Pump', codeIds: ['fc-6', 'fc-10', 'fc-7'], status: 'active' },
  { id: 'ft-5', name: 'Gearbox', equipmentType: 'Gearbox', codeIds: ['fc-8', 'fc-5', 'fc-7', 'fc-3'], status: 'active' },
  { id: 'ft-6', name: 'PLC Panel', equipmentType: 'Control Panel', codeIds: ['fc-9', 'fc-11', 'fc-4', 'fc-1'], status: 'active' },
]

const assetMappingsSeed: AssetMapping[] = [
  { id: 'am-1', assetType: 'Induction Motor', templateId: 'ft-2', flag: 'Fixed', autoAssign: true, status: 'active' },
  { id: 'am-2', assetType: 'Centrifugal Pump', templateId: 'ft-3', flag: 'Fixed', autoAssign: true, status: 'active' },
  { id: 'am-3', assetType: 'Metering Pump', templateId: 'ft-4', flag: 'Transferable', autoAssign: false, status: 'active' },
  { id: 'am-4', assetType: 'Gas Burner', templateId: 'ft-1', flag: 'Fixed', autoAssign: true, status: 'active' },
  { id: 'am-5', assetType: 'Gearbox', templateId: 'ft-5', flag: 'Transferable', autoAssign: true, status: 'active' },
  { id: 'am-6', assetType: 'Control Panel', templateId: 'ft-6', flag: 'Transferable', autoAssign: false, status: 'active' },
]

const automationSeed: AutomationRule[] = [
  { id: 'rule-1', name: 'Breakdown WO — auto downtime', trigger: 'Breakdown WO Created', conditions: 'Priority = Emergency or Urgent', action: 'Auto-record Downtime', owner: 'Engineering Manager', active: true, lastRun: '2026-12-10T06:42:00+08:00' },
  { id: 'rule-2', name: 'Meter reading out of range', trigger: 'Meter Reading Out of Range', conditions: 'Delta > 15% against 30-day baseline', action: 'Notify Maintenance Group', owner: 'Instrumentation Supervisor', active: true, lastRun: '2026-12-09T21:18:00+08:00' },
  { id: 'rule-3', name: 'PM overdue escalation', trigger: 'PM Overdue', conditions: 'Overdue by more than 48 hours', action: 'Escalate to Level 2', owner: 'Maintenance Planner', active: true, lastRun: '2026-12-10T07:00:00+08:00' },
  { id: 'rule-4', name: 'Repeat failure follow-up', trigger: 'Breakdown WO Created', conditions: 'Same asset has 3 breakdowns in 30 days', action: 'Create Follow-up WO', owner: 'Reliability Engineer', active: true, lastRun: '2026-12-08T15:32:00+08:00' },
  { id: 'rule-5', name: 'High-value PR approval', trigger: 'Purchase Requisition Submitted', conditions: 'Value above RM 5,000', action: 'Notify Maintenance Group', owner: 'Engineering Manager', active: false, lastRun: '2026-11-28T10:12:00+08:00' },
  { id: 'rule-6', name: 'Permit expiry warning', trigger: 'Permit Approaching Expiry', conditions: 'Within 60 minutes of validity end', action: 'Notify Permit Holder + Safety', owner: 'Safety Officer', active: true, lastRun: '2026-12-10T05:55:00+08:00' },
]

const groupsSeed: ResponsibilityGroup[] = [
  { id: 'grp-1', name: 'Klang Maintenance Escalation', department: 'Mechanical Maintenance', level1: ['st-003'], level2: ['st-001'], level3: ['st-002'], active: true },
  { id: 'grp-2', name: 'Utilities Breakdown Response', department: 'Utilities', level1: ['st-010'], level2: ['st-001'], level3: ['st-002'], active: true },
  { id: 'grp-3', name: 'Instrumentation Escalation', department: 'Instrumentation', level1: ['st-004'], level2: ['st-001'], level3: ['st-002'], active: true },
  { id: 'grp-4', name: 'Electrical & Automation', department: 'Electrical & Automation', level1: ['st-003'], level2: ['st-001'], level3: ['st-002'], active: true },
]

const notificationSeed: NotificationRule[] = [
  { id: 'nr-1', event: 'WR Submitted', reminderHours: 4, level2Hours: 24, level3Hours: 48, channel: 'Email + In-System', active: true },
  { id: 'nr-2', event: 'WR Acknowledge', reminderHours: 8, level2Hours: 24, level3Hours: 48, channel: 'In-System', active: true },
  { id: 'nr-3', event: 'WO Assigned', reminderHours: 2, level2Hours: 12, level3Hours: 24, channel: 'Email + In-System', active: true },
  { id: 'nr-4', event: 'PM Overdue', reminderHours: 24, level2Hours: 48, level3Hours: 72, channel: 'Email + In-System', active: true },
  { id: 'nr-5', event: 'Approval Pending', reminderHours: 12, level2Hours: 24, level3Hours: 48, channel: 'Email', active: true },
  { id: 'nr-6', event: 'WO Completed — acknowledgement', reminderHours: 24, level2Hours: 48, level3Hours: 72, channel: 'In-System', active: true },
  { id: 'nr-7', event: 'Meter Out of Range', reminderHours: 2, level2Hours: 8, level3Hours: 24, channel: 'Email + In-System', active: false },
]

const reauthSeed: ReauthEntry[] = [
  { id: 'ra-1', module: 'Work Order', action: 'WO Verification / Closure', roles: ['Supervisor', 'Engineering Manager'], active: true },
  { id: 'ra-2', module: 'Preventive Maintenance', action: 'PM Deferral Approval', roles: ['Engineering Manager'], active: true },
  { id: 'ra-3', module: 'Assets', action: 'Asset Disposal', roles: ['Engineering Manager', 'Site Champion'], active: true },
  { id: 'ra-4', module: 'Preventive Maintenance', action: 'Task List Approval', roles: ['Maintenance Engineer', 'Engineering Manager'], active: true },
  { id: 'ra-5', module: 'Master Settings', action: 'Master Data Change', roles: ['System IT Admin (Superuser)', 'Site Champion'], active: true },
  { id: 'ra-6', module: 'Administration', action: 'User Role Change', roles: ['System IT Admin (Superuser)'], active: true },
  { id: 'ra-7', module: 'Permit To Work', action: 'Permit Issue', roles: ['Supervisor', 'Safety Officer'], active: true },
  { id: 'ra-8', module: 'Meters', action: 'Meter Reading Adjustment', roles: ['Maintenance Engineer'], active: false },
]

const auditConfigSeed: AuditModuleConfig[] = [
  { id: 'ac-1', module: 'Work Request', events: { create: true, edit: true, status: true, approval: true, export: false }, reasonRequired: false },
  { id: 'ac-2', module: 'Work Order', events: { create: true, edit: true, status: true, approval: true, export: true }, reasonRequired: true },
  { id: 'ac-3', module: 'Preventive Maintenance', events: { create: true, edit: true, status: true, approval: true, export: false }, reasonRequired: true },
  { id: 'ac-4', module: 'Assets', events: { create: true, edit: true, status: true, approval: true, export: true }, reasonRequired: true },
  { id: 'ac-5', module: 'Sparepart', events: { create: true, edit: true, status: true, approval: false, export: true }, reasonRequired: false },
  { id: 'ac-6', module: 'Permit To Work', events: { create: true, edit: true, status: true, approval: true, export: true }, reasonRequired: true },
  { id: 'ac-7', module: 'Master Settings', events: { create: true, edit: true, status: true, approval: false, export: false }, reasonRequired: true },
  { id: 'ac-8', module: 'Administration', events: { create: true, edit: true, status: true, approval: true, export: true }, reasonRequired: true },
]

const auditLogSeed: AuditLogEntry[] = [
  { id: 'au-1', at: '2026-12-10T08:12:00+08:00', actor: 'Azlan Rahman', module: 'Work Order', event: 'approval', reference: 'WO-24812', detail: 'Work order closed and verified', reason: 'Repair completed, vibration within limit' },
  { id: 'au-2', at: '2026-12-10T07:38:00+08:00', actor: 'Nurul Izzah', module: 'Preventive Maintenance', event: 'edit', reference: 'PM-0047', detail: 'Frequency changed from monthly to quarterly', reason: 'OEM recommendation Rev 03' },
  { id: 'au-3', at: '2026-12-10T06:55:00+08:00', actor: 'Lim Wei Jie', module: 'Administration', event: 'status', reference: 'KSS-10602', detail: 'Account deactivated', reason: 'Resignation effective 01 Dec 2026' },
  { id: 'au-4', at: '2026-12-09T17:20:00+08:00', actor: 'Hakim Osman', module: 'Assets', event: 'edit', reference: 'AG-11', detail: 'Criticality changed from B to A', reason: 'Production impact review' },
  { id: 'au-5', at: '2026-12-09T15:02:00+08:00', actor: 'Rosli Ahmad', module: 'Master Settings', event: 'edit', reference: 'PRB-006', detail: 'Problem description updated', reason: 'Clarify instrument drift symptoms' },
  { id: 'au-6', at: '2026-12-09T11:44:00+08:00', actor: 'Farid Rahman', module: 'Work Request', event: 'status', reference: 'WR-7712', detail: 'Status changed from Submitted to Acknowledged' },
  { id: 'au-7', at: '2026-12-08T09:15:00+08:00', actor: 'Aisyah Zain', module: 'Meters', event: 'approval', reference: 'MTR-0091', detail: 'Meter adjustment approved', reason: 'Transmitter replaced and ranged' },
]

const documentSeed: DocumentConfig[] = [
  { id: 'doc-1', recordType: 'Work Request', format: 'PEM-WR-001', revision: 'Rev 02', effectiveDate: '2026-11-01', status: 'Active' },
  { id: 'doc-2', recordType: 'Corrective WO', format: 'PEM-CWO-001', revision: 'Rev 03', effectiveDate: '2026-11-01', status: 'Active' },
  { id: 'doc-3', recordType: 'PM WO', format: 'PEM-PMWO-001', revision: 'Rev 02', effectiveDate: '2026-10-15', status: 'Active' },
  { id: 'doc-4', recordType: 'PM Task List', format: 'PEM-PMTL-001', revision: 'Rev 01', effectiveDate: '2027-01-01', status: 'Draft' },
]

const sodSeed: SodRule[] = [
  { id: 'sod-1', name: 'Performer cannot verify own WO', description: 'Prevent a technician from independently verifying/closing a Work Order they performed.', active: true },
  { id: 'sod-2', name: 'Requester cannot approve own WR', description: 'A requester cannot approve, plan or close the work request they raised.', active: true },
  { id: 'sod-3', name: 'Asset disposal dual control', description: 'Asset disposal requires an Engineering Manager plus a Site Champion.', active: true },
  { id: 'sod-4', name: 'Role change requires IT Admin', description: 'Only the System IT Admin may change another user’s role or permission set.', active: true },
  { id: 'sod-5', name: 'PM deferral independent approval', description: 'The person requesting a PM deferral cannot be the approver.', active: true },
  { id: 'sod-6', name: 'Master data change reason mandatory', description: 'Every master data edit requires a reason for change.', active: false },
]

const changesSeed: ChangeEntry[] = [
  { id: 'ch-1', at: '2026-12-10T08:05:00+08:00', by: 'Lim Wei Jie', module: 'Administration', entity: 'Hafiz Ismail (KSS-10602)', action: 'Deactivated', detail: 'Resigned — responsibility group replacement pending' },
  { id: 'ch-2', at: '2026-12-09T16:40:00+08:00', by: 'Rosli Ahmad', module: 'Master Data', entity: 'Problem Description — PRB-006', action: 'Updated', detail: 'Description clarified' },
  { id: 'ch-3', at: '2026-12-09T15:12:00+08:00', by: 'Nurul Izzah', module: 'Master Data', entity: 'Fault Template — Centrifugal Pump', action: 'Updated', detail: 'Added F-ME-006 seal face wear' },
  { id: 'ch-4', at: '2026-12-09T09:30:00+08:00', by: 'Muhd Zulfariz', module: 'Notifications', entity: 'Utilities Breakdown Response', action: 'Updated', detail: 'Level 1 PIC is inactive — replacement required' },
  { id: 'ch-5', at: '2026-12-08T17:50:00+08:00', by: 'Azlan Rahman', module: 'Rules / Automation', entity: 'PM overdue escalation', action: 'Updated', detail: 'Level 2 escalation changed to 48h' },
  { id: 'ch-6', at: '2026-12-08T10:15:00+08:00', by: 'Lim Wei Jie', module: 'User Access', entity: 'Technician role', action: 'Updated', detail: 'Meter reading create permission enabled' },
]

export function makeSeed(): WorkspaceState {
  return {
    core: coreSeed.map((item) => ({ ...item })),
    problems: problemsSeed.map((item) => ({ ...item })),
    problemTemplates: problemTemplatesSeed.map((item) => ({ ...item, problemIds: [...item.problemIds] })),
    areaLinks: areaLinksSeed.map((item) => ({ ...item })),
    faultCodes: faultCodesSeed.map((item) => ({ ...item })),
    faultTemplates: faultTemplatesSeed.map((item) => ({ ...item, codeIds: [...item.codeIds] })),
    assetMappings: assetMappingsSeed.map((item) => ({ ...item })),
    general: {
      title: 'Kossan CMMS',
      defaultSite: sites[0],
      timezone: 'Asia/Kuala_Lumpur (MYT, UTC+8)',
      dateFormat: 'DD/MM/YYYY',
      timeFormat: '24-hour',
      sessionTimeout: 30,
      supportEmail: 'cmms.support@kossan.com',
    },
    automationRules: automationSeed.map((item) => ({ ...item })),
    groups: groupsSeed.map((item) => ({ ...item, level1: [...item.level1], level2: [...item.level2], level3: [...item.level3] })),
    notificationRules: notificationSeed.map((item) => ({ ...item })),
    reauth: reauthSeed.map((item) => ({ ...item, roles: [...item.roles] })),
    auditConfig: auditConfigSeed.map((item) => ({ ...item, events: { ...item.events } })),
    auditLog: auditLogSeed.map((item) => ({ ...item })),
    documents: documentSeed.map((item) => ({ ...item })),
    password: {
      minLength: 12,
      requireUppercase: true,
      requireNumber: true,
      requireSymbol: true,
      expiryDays: 90,
      lockoutThreshold: 5,
      mfaRequired: true,
    },
    ad: {
      enabled: true,
      provider: 'Microsoft Entra ID',
      domain: 'kossan.com.my',
      tenantId: '8f2c41d6-73a0-4f1b-9c6e-kossan-prod',
      status: 'Connected',
      lastSync: '2026-12-10T06:00:00+08:00',
    },
    staff: staffSeed.map((item) => ({ ...item, sites: [...item.sites] })),
    permissions: JSON.parse(JSON.stringify(permissionsSeed)) as Record<RoleKey, PermissionSet>,
    siteScopes: JSON.parse(JSON.stringify(siteScopesSeed)) as Record<RoleKey, SiteScope>,
    sodRules: sodSeed.map((item) => ({ ...item })),
    changes: changesSeed.map((item) => ({ ...item })),
  }
}

export const TRIGGERS = [
  'Breakdown WO Created',
  'Corrective WO Created',
  'Meter Reading Out of Range',
  'PM Overdue',
  'PM Task Completed',
  'Work Request Submitted',
  'Permit Approaching Expiry',
  'Purchase Requisition Submitted',
] as const

export const SYSTEM_ACTIONS = [
  'Auto-record Downtime',
  'Notify Maintenance Group',
  'Create Follow-up WO',
  'Escalate to Level 2',
  'Escalate to Level 3',
  'Create Work Request',
  'Set Asset to Watch',
  'Block Asset from Assignment',
] as const

export const NOTIFICATION_EVENTS = [
  'WR Submitted',
  'WR Acknowledge',
  'WO Assigned',
  'PM Overdue',
  'Approval Pending',
  'WO Completed — acknowledgement',
  'Meter Out of Range',
  'Permit Expiring',
] as const

export const departmentOptions = departments
export const siteOptions = sites
