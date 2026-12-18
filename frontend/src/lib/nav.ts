import {
  Box,
  CalendarDays,
  ClipboardList,
  Database,
  FolderKanban,
  Gauge,
  Handshake,
  Inbox,
  LayoutDashboard,
  MapPin,
  Package,
  Repeat,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react'

export interface SubModuleDef {
  id: string
  label: string
  path: string
}

export interface ModuleDef {
  id: string
  label: string
  path: string
  group: NavGroup
  icon: LucideIcon
  description: string
  badge?: string
  badgeTone?: 'danger' | 'brand'
  children?: SubModuleDef[]
  planned: { title: string; desc: string }[]
}

export type NavGroup = 'Overview' | 'Maintenance' | 'Assets & Inventory' | 'Compliance' | 'Operations' | 'System'

export const NAV_GROUPS: NavGroup[] = [
  'Overview',
  'Maintenance',
  'Assets & Inventory',
  'Compliance',
  'Operations',
  'System',
]

export const MODULES: ModuleDef[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/',
    group: 'Overview',
    icon: LayoutDashboard,
    description: "Live plant health, maintenance KPIs and today's priorities.",
    planned: [],
  },
  {
    id: 'calendar',
    label: 'Calendar',
    path: '/calendar',
    group: 'Overview',
    icon: CalendarDays,
    description: 'One schedule for preventive work, corrective jobs, permits and shutdowns.',
    planned: [
      { title: 'Maintenance calendar', desc: 'Month, week and agenda views of every scheduled job.' },
      { title: 'Drag-and-drop rescheduling', desc: 'Move work orders and PM tasks across days with conflict warnings.' },
      { title: 'Crew availability', desc: 'See technician shifts, leave and on-call coverage beside the work.' },
      { title: 'Permit overlay', desc: 'Plot PTW validity windows against the jobs that depend on them.' },
    ],
  },
  {
    id: 'preventive-maintenance',
    label: 'Preventive Maintenance',
    path: '/pm',
    group: 'Maintenance',
    icon: Repeat,
    children: [
      { id: 'pm-overview', label: 'PM Overview', path: '/pm/overview' },
      { id: 'pm-schedules', label: 'PM Schedule', path: '/pm/schedules' },
      { id: 'pm-tasks', label: 'PM Task', path: '/pm/tasks' },
      { id: 'pm-generate', label: 'PM Generation (Manual)', path: '/pm/generate' },
      { id: 'pm-forecast', label: 'PM Forecast', path: '/pm/forecast' },
    ],
    description: 'Plans, frequencies and checklists that keep assets ahead of failure.',
    planned: [
      { title: 'PM plans & triggers', desc: 'Time-based, meter-based and condition-based schedules.' },
      { title: 'Digital checklists', desc: 'Step-by-step task templates with readings and photo capture.' },
      { title: 'Compliance tracking', desc: 'On-time completion, skipped tasks and overdue escalation.' },
      { title: 'Auto-generated work orders', desc: 'Spawn jobs ahead of due dates with the right crew and parts.' },
    ],
  },
  {
    id: 'work-request',
    label: 'Work Request',
    path: '/work-request',
    group: 'Maintenance',
    icon: Inbox,
    description: 'A simple intake for anyone on site to report a fault or request work.',
    planned: [
      { title: 'Request intake', desc: 'QR-code and mobile form with photo and priority guidance.' },
      { title: 'Triage board', desc: 'Review, reject, duplicate or approve incoming requests.' },
      { title: 'Convert to work order', desc: 'One-click conversion with requester and asset carried over.' },
      { title: 'SLA timers', desc: 'Response and resolution targets by priority and area.' },
    ],
  },
  {
    id: 'work-order',
    label: 'Work Order',
    path: '/work-order',
    group: 'Maintenance',
    icon: ClipboardList,
    badge: '24',
    badgeTone: 'brand',
    description: 'Plan, assign, execute and sign off every maintenance job.',
    planned: [
      { title: 'Job lifecycle', desc: 'Open → assigned → in progress → completed, with full audit trail.' },
      { title: 'Parts & labour', desc: 'Reserve spares, log hours and capture downtime cost.' },
      { title: 'Assignment board', desc: 'Drag work between technicians and shifts with workload checks.' },
      { title: 'Digital sign-off', desc: 'Checklist completion, photos and supervisor approval.' },
    ],
  },
  {
    id: 'assets',
    label: 'Assets',
    path: '/assets',
    group: 'Assets & Inventory',
    icon: Box,
    description: 'The equipment register — identity, hierarchy, health and history.',
    children: [
      { id: 'assets-overview', label: 'Overview', path: '/assets/overview' },
      { id: 'assets-live-status', label: 'Live Status', path: '/assets/live-status' },
      { id: 'assets-list', label: 'Asset List', path: '/assets/list' },
      { id: 'assets-add', label: 'Add Asset', path: '/assets/add' },
      { id: 'assets-operations', label: 'Asset Operations', path: '/assets/operations' },
    ],
    planned: [
      { title: 'Asset registry', desc: 'Tag, category, criticality, location and warranty details.' },
      { title: 'Asset hierarchy', desc: 'Site → area → line → machine → component relationships.' },
      { title: 'QR / barcode labels', desc: 'Scan-to-open asset, history or request form.' },
      { title: 'Health & downtime', desc: 'MTBF, MTTR, availability and cost of ownership per asset.' },
    ],
  },
  {
    id: 'locations',
    label: 'Location / Area',
    path: '/locations',
    group: 'Assets & Inventory',
    icon: MapPin,
    description: 'Structure the plant into areas, rooms and functional locations.',
    children: [
      { id: 'locations-overview', label: 'Overview', path: '/locations/overview' },
      { id: 'locations-live-status', label: 'Live Status', path: '/locations/live-status' },
      { id: 'locations-list', label: 'Location List', path: '/locations/list' },
    ],
    planned: [
      { title: 'Location tree', desc: 'Multi-plant hierarchy down to line and equipment position.' },
      { title: 'Area ownership', desc: 'Assign supervisors, crews and default cost centres.' },
      { title: 'Asset mapping', desc: 'See every asset and open job inside a selected area.' },
      { title: 'Floor plans', desc: 'Pin equipment onto uploaded layout drawings.' },
    ],
  },
  {
    id: 'spareparts',
    label: 'Sparepart',
    path: '/spareparts',
    group: 'Assets & Inventory',
    icon: Package,
    description: 'Stock levels, reorder points and part movement across stores.',
    planned: [
      { title: 'Inventory register', desc: 'Part numbers, bin locations, units and preferred vendors.' },
      { title: 'Reorder alerts', desc: 'Min / max levels with automatic purchase suggestions.' },
      { title: 'Stock movements', desc: 'Receive, issue, transfer and return with full traceability.' },
      { title: 'Barcode issuing', desc: 'Scan parts to a work order and deduct stock instantly.' },
    ],
  },
  {
    id: 'meters',
    label: 'Meters',
    path: '/meters',
    group: 'Assets & Inventory',
    icon: Gauge,
    description: 'Readings and running hours that trigger maintenance at the right time.',
    planned: [
      { title: 'Meter registry', desc: 'Counters, gauges and running-hour meters per asset.' },
      { title: 'Reading capture', desc: 'Manual entry, import or IoT feed with validation rules.' },
      { title: 'Threshold rules', desc: 'Generate work orders when a limit or delta is crossed.' },
      { title: 'Trend analysis', desc: 'Consumption and condition trends against baseline.' },
    ],
  },
  {
    id: 'ptw',
    label: 'Permit To Work',
    path: '/ptw',
    group: 'Compliance',
    icon: ShieldCheck,
    badge: '2',
    badgeTone: 'danger',
    description: 'Control high-risk work with permits, isolation and approvals.',
    planned: [
      { title: 'Permit types', desc: 'Hot work, confined space, work at height, electrical isolation.' },
      { title: 'Isolation / LOTO', desc: 'Lock-out points, tag register and energy source checks.' },
      { title: 'Approval chain', desc: 'Requester, area authority, safety officer and issuer sign-off.' },
      { title: 'Validity & extension', desc: 'Live permit status, expiry alerts and controlled extensions.' },
    ],
  },
  {
    id: 'projects',
    label: 'Project Management',
    path: '/projects',
    group: 'Operations',
    icon: FolderKanban,
    description: 'Track improvement and shutdown projects alongside daily work.',
    planned: [
      { title: 'Project plans', desc: 'Phases, milestones and deliverables with owners.' },
      { title: 'Budget tracking', desc: 'Approved vs committed vs actual spend per project.' },
      { title: 'Task board', desc: 'Kanban and timeline views linked to maintenance jobs.' },
      { title: 'Shutdown coordination', desc: 'Group work orders, contractors and permits into one event.' },
    ],
  },
  {
    id: 'vendors',
    label: 'Vendor Management',
    path: '/vendors',
    group: 'Operations',
    icon: Handshake,
    description: 'Contractors and suppliers, their contracts and their performance.',
    planned: [
      { title: 'Vendor directory', desc: 'Contacts, services, certifications and coverage areas.' },
      { title: 'Contracts', desc: 'Terms, rates, validity and renewal reminders.' },
      { title: 'Performance scorecards', desc: 'Response time, quality and cost per vendor.' },
      { title: 'Contractor access', desc: 'Limited portal access for assigned jobs and permits.' },
    ],
  },
  {
    id: 'master-settings',
    label: 'Master Settings',
    path: '/master-settings',
    group: 'System',
    icon: Database,
    description: 'Controlled lists, automation, escalation, signatures, audit rules and identity policy.',
    children: [
      { id: 'ms-master-data', label: 'Master Data', path: '/master-settings/master-data' },
      { id: 'ms-general', label: 'General', path: '/master-settings/general' },
      { id: 'ms-rules', label: 'Rules & Automation', path: '/master-settings/rules' },
      { id: 'ms-notifications', label: 'Notifications', path: '/master-settings/notifications' },
      { id: 'ms-reauth', label: 'Re-auth', path: '/master-settings/reauth' },
      { id: 'ms-audit-config', label: 'Audit Config', path: '/master-settings/audit-config' },
      { id: 'ms-document-no', label: 'Document No.', path: '/master-settings/document-no' },
      { id: 'ms-password-policy', label: 'Security & Password Policy', path: '/master-settings/password-policy' },
      { id: 'ms-assets', label: 'Asset', path: '/master/assets' },
      { id: 'ms-locations', label: 'Location / Area', path: '/master/locations' },
      { id: 'ms-work-mgmt', label: 'Work Request / Work Order', path: '/master/work-management' },
      { id: 'ms-pm', label: 'Preventive Maintenance', path: '/master/pm' },
    ],
    planned: [
      { title: 'Master data', desc: 'Core lists, problem descriptions, area templates, fault codes and asset mapping.' },
      { title: 'Automation & escalation', desc: 'Rules, responsibility groups and notification routing.' },
      { title: 'Audit & signature', desc: 'Re-authentication, audit trail coverage and controlled document numbers.' },
      { title: 'Identity policy', desc: 'Directory single sign-on and the fallback password policy.' },
    ],
  },
  {
    id: 'administration',
    label: 'Administration',
    path: '/administration',
    group: 'System',
    icon: Users,
    description: 'Staff accounts, hierarchy, roles, permissions and segregation-of-duties controls.',
    children: [
      { id: 'admin-overview', label: 'Overview', path: '/administration/overview' },
      { id: 'admin-staff-records', label: 'Staff Records', path: '/administration/staff' },
      { id: 'admin-add-staff', label: 'Add Staff', path: '/administration/staff/new' },
      { id: 'admin-staff-hierarchy', label: 'Staff Hierarchy', path: '/administration/hierarchy' },
      { id: 'admin-user-access', label: 'User Access', path: '/administration/user-access' },
    ],
    planned: [
      { title: 'Staff records', desc: 'Search, edit authorised fields, deactivate or reactivate accounts.' },
      { title: 'Hierarchy', desc: 'Department, manager, supervisor and team reporting structure.' },
      { title: 'User access', desc: 'Seven roles with module-level permissions and site scope.' },
      { title: 'Segregation of duties', desc: 'Conflicting actions blocked by policy with audited overrides.' },
    ],
  },
]

export const MODULE_BY_ID = new Map(MODULES.map((m) => [m.id, m]))
