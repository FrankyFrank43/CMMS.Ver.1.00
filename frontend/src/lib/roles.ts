import { ROLE_LABELS, type AppRole } from './types'

const SUPERUSER_ROLES = new Set([
  'admin',
  'superuser',
  'superadmin',
  'system_it_admin',
  'it-admin',
])

const ASSET_EDIT_ROLES = new Set([
  ...SUPERUSER_ROLES,
  'manager',
  'pem_manager',
  'engineering_manager',
  'engineer',
  'pem_engineer',
  'maintenance_engineer',
  'planner',
  'champion',
  'site_champion',
])

const ASSET_APPROVE_ROLES = new Set([
  ...SUPERUSER_ROLES,
  'manager',
  'pem_manager',
  'engineering_manager',
  'engineer',
  'pem_engineer',
  'maintenance_engineer',
  'champion',
  'site_champion',
])

const LOCATION_EDIT_ROLES = new Set([
  ...SUPERUSER_ROLES,
  'manager',
  'pem_manager',
  'engineering_manager',
  'engineer',
  'pem_engineer',
  'maintenance_engineer',
  'champion',
  'site_champion',
])

export function normalizeRoleKey(role?: string | null): string {
  return (role ?? '').trim().toLowerCase()
}

export function isSuperuserRole(role?: string | null): boolean {
  return SUPERUSER_ROLES.has(normalizeRoleKey(role))
}

export function canEditAssetsRole(role?: string | null): boolean {
  return ASSET_EDIT_ROLES.has(normalizeRoleKey(role))
}

export function canApproveAssetOpsRole(role?: string | null): boolean {
  return ASSET_APPROVE_ROLES.has(normalizeRoleKey(role))
}

export function canEditLocationsRole(role?: string | null): boolean {
  return LOCATION_EDIT_ROLES.has(normalizeRoleKey(role))
}

export function getRoleDisplayLabel(role?: string | null): string {
  const key = normalizeRoleKey(role)
  if (!key) return 'Guest'
  if (key === 'superuser' || key === 'superadmin' || key === 'it-admin' || key === 'system_it_admin') {
    return 'System IT Admin (Superuser)'
  }
  if (key in ROLE_LABELS) {
    return ROLE_LABELS[key as AppRole]
  }
  return role ?? 'Guest'
}
