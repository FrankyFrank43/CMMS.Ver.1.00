import type { PillTone } from '@/components/ui'

export const HERO_IMAGE =
  'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1400&q=80'

export const AVATARS = {
  farid: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=96&h=96&q=80',
  aisyah: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=96&h=96&q=80',
  ravi: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=96&h=96&q=80',
  mei: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=96&h=96&q=80',
  hakim: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=96&h=96&q=80',
}

export type RangeKey = 'week' | 'month' | 'quarter'

export const RANGES: Record<
  RangeKey,
  { label: string; open: number; openHint: string; compliance: number; complianceHint: string; mttr: number; mttrHint: string; down: number; downHint: string }
> = {
  week: {
    label: 'Past 7 days',
    open: 37,
    openHint: '8 due today · 2 overdue',
    compliance: 92.6,
    complianceHint: 'Target 95% · 6 tasks due',
    mttr: 3.1,
    mttrHint: 'Best week this quarter',
    down: 4,
    downHint: '0 critical · 1 awaiting parts',
  },
  month: {
    label: 'Past 30 days',
    open: 128,
    openHint: '24 due today · 6 overdue',
    compliance: 94.2,
    complianceHint: 'Target 95% · 12 tasks due',
    mttr: 3.4,
    mttrHint: '0.3h faster than last month',
    down: 6,
    downHint: '2 critical · 2 awaiting parts',
  },
  quarter: {
    label: 'Past 90 days',
    open: 366,
    openHint: '112 closed · 366 raised',
    compliance: 93.4,
    complianceHint: 'Target 95% · trend improving',
    mttr: 3.7,
    mttrHint: 'Improving since September',
    down: 9,
    downHint: '3 critical · 2 awaiting parts',
  },
}

export const TREND = [
  { month: 'Jan', opened: 86, closed: 74 },
  { month: 'Feb', opened: 92, closed: 81 },
  { month: 'Mar', opened: 78, closed: 80 },
  { month: 'Apr', opened: 104, closed: 88 },
  { month: 'May', opened: 96, closed: 97 },
  { month: 'Jun', opened: 118, closed: 102 },
  { month: 'Jul', opened: 109, closed: 111 },
  { month: 'Aug', opened: 124, closed: 108 },
  { month: 'Sep', opened: 112, closed: 118 },
  { month: 'Oct', opened: 131, closed: 121 },
  { month: 'Nov', opened: 118, closed: 124 },
  { month: 'Dec', opened: 96, closed: 101 },
]

export const COMPLIANCE = [
  { month: 'May', value: 91.4 },
  { month: 'Jun', value: 92.8 },
  { month: 'Jul', value: 90.6 },
  { month: 'Aug', value: 93.1 },
  { month: 'Sep', value: 92.2 },
  { month: 'Oct', value: 93.9 },
  { month: 'Nov', value: 94.2 },
  { month: 'Dec', value: 95.1 },
]

export const WO_STATUS: { label: string; value: number; color: string }[] = [
  { label: 'Open', value: 46, color: 'var(--brand)' },
  { label: 'In progress', value: 38, color: '#0ea5e9' },
  { label: 'Awaiting parts', value: 18, color: '#f59e0b' },
  { label: 'On hold', value: 12, color: '#fb7185' },
  { label: 'Completed', value: 14, color: '#10b981' },
]

export interface WorkOrderRow {
  id: string
  title: string
  asset: string
  location: string
  priority: 'Critical' | 'High' | 'Medium' | 'Low'
  status: 'Open' | 'In progress' | 'Awaiting parts' | 'On hold' | 'Completed'
  owner: keyof typeof AVATARS
  ownerName: string
  due: string
}

export const WORK_ORDERS: WorkOrderRow[] = [
  {
    id: 'WO-24817',
    title: 'Dipping line 3 conveyor jam',
    asset: 'Conveyor CV-03',
    location: 'Dipping',
    priority: 'Critical',
    status: 'In progress',
    owner: 'farid',
    ownerName: 'Farid Rahman',
    due: 'Today · 14:00',
  },
  {
    id: 'WO-24812',
    title: 'Replace former brush set',
    asset: 'Former FM-02',
    location: 'Dipping',
    priority: 'High',
    status: 'Open',
    owner: 'ravi',
    ownerName: 'Ravi Kumar',
    due: 'Today · 16:30',
  },
  {
    id: 'WO-24803',
    title: 'Latex tank agitator seal leak',
    asset: 'Agitator AG-11',
    location: 'Latex prep',
    priority: 'Critical',
    status: 'Awaiting parts',
    owner: 'aisyah',
    ownerName: 'Aisyah Zain',
    due: 'Tomorrow',
  },
  {
    id: 'WO-24798',
    title: 'Quarterly compressor service',
    asset: 'Compressor CP-01',
    location: 'Utilities',
    priority: 'Medium',
    status: 'Open',
    owner: 'hakim',
    ownerName: 'Hakim Yusof',
    due: '12 Dec',
  },
  {
    id: 'WO-24790',
    title: 'Packing line photo-eye alignment',
    asset: 'Packer PK-07',
    location: 'Packing',
    priority: 'Low',
    status: 'Completed',
    owner: 'mei',
    ownerName: 'Mei Ling',
    due: '08 Dec',
  },
  {
    id: 'WO-24784',
    title: 'Boiler feedwater pump vibration',
    asset: 'Pump P-14',
    location: 'Utilities',
    priority: 'High',
    status: 'On hold',
    owner: 'farid',
    ownerName: 'Farid Rahman',
    due: '13 Dec',
  },
]

export const UPCOMING_PM: {
  day: string
  month: string
  title: string
  asset: string
  due: string
  frequency: string
  owner: keyof typeof AVATARS
  today: boolean
}[] = [
  {
    day: '09',
    month: 'Dec',
    title: 'Dipping line 1 weekly inspection',
    asset: 'Dipping line DL-01',
    due: 'Today · 15:00',
    frequency: 'Weekly',
    owner: 'farid',
    today: true,
  },
  {
    day: '10',
    month: 'Dec',
    title: 'Latex tank level sensor calibration',
    asset: 'Tank TK-04',
    due: 'Tomorrow · 09:00',
    frequency: 'Monthly',
    owner: 'aisyah',
    today: false,
  },
  {
    day: '11',
    month: 'Dec',
    title: 'Compressor air filter replacement',
    asset: 'Compressor CP-01',
    due: 'Thu · 10:00',
    frequency: 'Quarterly',
    owner: 'hakim',
    today: false,
  },
  {
    day: '12',
    month: 'Dec',
    title: 'Packing line conveyor lubrication',
    asset: 'Packer PK-07',
    due: 'Fri · 08:00',
    frequency: 'Fortnightly',
    owner: 'mei',
    today: false,
  },
  {
    day: '13',
    month: 'Dec',
    title: 'Boiler safety valve test',
    asset: 'Boiler BL-01',
    due: 'Sat · 11:00',
    frequency: 'Annual',
    owner: 'ravi',
    today: false,
  },
]

export const ALERTS: {
  title: string
  meta: string
  count: number
  tone: PillTone
  icon: 'parts' | 'permit' | 'pm' | 'meter'
  to: string
}[] = [
  {
    title: 'Spare part below reorder point',
    meta: 'Bearing 6205-2RS · Store A · 4 left',
    count: 8,
    tone: 'danger',
    icon: 'parts',
    to: '/spareparts',
  },
  {
    title: 'Permit expiring within 24 hours',
    meta: 'Hot work · Dipping line 3 · expires 18:00',
    count: 2,
    tone: 'warning',
    icon: 'permit',
    to: '/ptw',
  },
  {
    title: 'PM tasks overdue',
    meta: '6 tasks across Latex prep and Utilities',
    count: 6,
    tone: 'warning',
    icon: 'pm',
    to: '/preventive-maintenance',
  },
  {
    title: 'Meter reading anomaly',
    meta: 'Compressor CP-01 running hours +18% vs baseline',
    count: 1,
    tone: 'info',
    icon: 'meter',
    to: '/meters',
  },
]

export const ASSET_HEALTH = [
  { name: 'Dipping line DL-01', code: 'DL-01', score: 94, status: 'Healthy' as const, trend: '+2' },
  { name: 'Compressor CP-01', code: 'CP-01', score: 78, status: 'Watch' as const, trend: '-4' },
  { name: 'Former FM-02', code: 'FM-02', score: 61, status: 'At risk' as const, trend: '-9' },
  { name: 'Boiler BL-01', code: 'BL-01', score: 88, status: 'Healthy' as const, trend: '+1' },
  { name: 'Packer PK-07', code: 'PK-07', score: 83, status: 'Watch' as const, trend: '0' },
]

export const CREW_LOAD = [
  { name: 'Farid Rahman', trade: 'Mechanical', open: 7, capacity: 9, avatar: 'farid' as const },
  { name: 'Aisyah Zain', trade: 'Instrumentation', open: 5, capacity: 8, avatar: 'aisyah' as const },
  { name: 'Ravi Kumar', trade: 'Mechanical', open: 8, capacity: 9, avatar: 'ravi' as const },
  { name: 'Mei Ling', trade: 'Electrical', open: 3, capacity: 8, avatar: 'mei' as const },
]
