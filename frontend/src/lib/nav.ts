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
  Settings2,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react'

export interface ModuleDef {
  id: string
  label: string
  path: string
  group: NavGroup
  icon: LucideIcon
  description: string
  badge?: string
  badgeTone?: 'danger' | 'brand'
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
    path: '/preventive-maintenance',
    group: 'Maintenance',
    icon: Repeat,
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
    planned: [
      { title: 'Master data', desc: 'Core lists, reported problems, area templates, fault codes and asset mapping.' },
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
    planned: [
      { title: 'Staff records', desc: 'Search, edit authorised fields, deactivate or reactivate accounts.' },
      { title: 'Hierarchy', desc: 'Department, manager, supervisor and team reporting structure.' },
      { title: 'User access', desc: 'Seven roles with module-level permissions and site scope.' },
      { title: 'Segregation of duties', desc: 'Conflicting actions blocked by policy with audited overrides.' },
    ],
  },
  {
    id: 'settings',
    label: 'Settings & Admin Access',
    path: '/settings',
    group: 'System',
    icon: Settings2,
    description: 'Organisation profile, numbering, notifications and integrations.',
    planned: [
      { title: 'Organisation profile', desc: 'Plants, shifts, currency, time zone and working calendar.' },
      { title: 'Numbering & statuses', desc: 'Work order sequences, custom statuses and priorities.' },
      { title: 'Notifications', desc: 'Email, mobile push and escalation rules per event.' },
      { title: 'Integrations', desc: 'ERP, procurement, IoT gateways and API keys.' },
    ],
  },
]

export const MODULE_BY_ID = new Map(MODULES.map((m) => [m.id, m]))
