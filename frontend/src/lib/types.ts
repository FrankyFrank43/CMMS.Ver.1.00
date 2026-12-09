export type AppRole =
  | 'admin'
  | 'manager'
  | 'planner'
  | 'supervisor'
  | 'technician'
  | 'requester'
  | 'viewer'

export interface Plant {
  id: string
  code: string
  name: string
}

export interface Profile {
  id: string
  email: string
  full_name: string
  avatar_url: string | null
  phone: string | null
  role: AppRole
  plant_id: string | null
  plant?: Plant | null
  is_active: boolean
}

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: 'Administrator',
  manager: 'Maintenance Manager',
  planner: 'Planner',
  supervisor: 'Supervisor',
  technician: 'Technician',
  requester: 'Requester',
  viewer: 'Viewer',
}
