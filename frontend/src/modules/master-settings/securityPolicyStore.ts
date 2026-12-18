export type AuthProviderMode = 'active_directory' | 'local'

export interface PasswordPolicyConfig {
  defaultPassword: string
  minLength: number
  expirationValue: number
  expirationUnit: 'Days' | 'Months' | 'Years'
  requireUpperLower: boolean
  requireSpecialChar: boolean
  requireNumber: boolean
  forceAllLocalChange: boolean
}

export interface BruteForceConfig {
  enabled: boolean
  maxWrongPasswordsPerUser: number
  observationWindowMinutes: number
  lockoutDurationMinutes: number
  maxWrongPasswordsPerIp: number
  emailUserOnLock: boolean
  emailAdminsOnLock: boolean
  adminAlertEmails: string
}

export interface SessionPolicyConfig {
  idleTimeoutMinutes: number
  maxSessionLengthHours: number
  rememberMeDays: number
  unfinishedSignInCleanupDays: number
  emailOnNewDevice: boolean
  promptBeforeTakeover: boolean
}

export interface ConcurrentSeatConfig {
  maxConcurrentSeats: number
  graceAllowancePercent: number
  maxDevicesPerPerson: number
  idleTabReleaseMinutes: number
  bypassRoles: string[]
  bypassUsers: string[]
}

export interface InactiveUserConfig {
  enabled: boolean
  inactiveAfterValue: number
  inactiveAfterUnit: 'Months' | 'Years'
  scopedRoles: string[]
}

export interface WorkOrderPolicyConfig {
  maxWorkingHoursPerDay: number
  autoStopTimerEnabled: boolean
  reauthOnWoCancel: boolean
}

export interface SecurityPolicyState {
  password: PasswordPolicyConfig
  bruteForce: BruteForceConfig
  sessions: SessionPolicyConfig
  concurrent: ConcurrentSeatConfig
  inactive: InactiveUserConfig
  workOrder: WorkOrderPolicyConfig
}

const STORAGE_KEY = 'cmms-security-policy-v1'

export const DEFAULT_SECURITY_POLICY: SecurityPolicyState = {
  password: {
    defaultPassword: 'Kossan@2026!',
    minLength: 8,
    expirationValue: 90,
    expirationUnit: 'Days',
    requireUpperLower: true,
    requireSpecialChar: true,
    requireNumber: true,
    forceAllLocalChange: false,
  },
  bruteForce: {
    enabled: true,
    maxWrongPasswordsPerUser: 5,
    observationWindowMinutes: 15,
    lockoutDurationMinutes: 30,
    maxWrongPasswordsPerIp: 20,
    emailUserOnLock: true,
    emailAdminsOnLock: true,
    adminAlertEmails: 'it-security@kossan.com.my',
  },
  sessions: {
    idleTimeoutMinutes: 30,
    maxSessionLengthHours: 12,
    rememberMeDays: 14,
    unfinishedSignInCleanupDays: 7,
    emailOnNewDevice: true,
    promptBeforeTakeover: true,
  },
  concurrent: {
    maxConcurrentSeats: 50,
    graceAllowancePercent: 10,
    maxDevicesPerPerson: 2,
    idleTabReleaseMinutes: 15,
    bypassRoles: ['System IT Admin (Superuser)'],
    bypassUsers: [],
  },
  inactive: {
    enabled: true,
    inactiveAfterValue: 6,
    inactiveAfterUnit: 'Months',
    scopedRoles: ['Requestor', 'PEM Technician'],
  },
  workOrder: {
    maxWorkingHoursPerDay: 14,
    autoStopTimerEnabled: true,
    reauthOnWoCancel: true,
  },
}

export function loadSecurityPolicy(): SecurityPolicyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SECURITY_POLICY
    const parsed = JSON.parse(raw) as Partial<SecurityPolicyState>
    return {
      password: { ...DEFAULT_SECURITY_POLICY.password, ...parsed.password },
      bruteForce: { ...DEFAULT_SECURITY_POLICY.bruteForce, ...parsed.bruteForce },
      sessions: { ...DEFAULT_SECURITY_POLICY.sessions, ...parsed.sessions },
      concurrent: { ...DEFAULT_SECURITY_POLICY.concurrent, ...parsed.concurrent },
      inactive: { ...DEFAULT_SECURITY_POLICY.inactive, ...parsed.inactive },
      workOrder: { ...DEFAULT_SECURITY_POLICY.workOrder, ...parsed.workOrder },
    }
  } catch {
    return DEFAULT_SECURITY_POLICY
  }
}

export function saveSecurityPolicy(state: SecurityPolicyState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // ignore storage errors
  }
}

export function validatePasswordAgainstPolicy(
  password: string,
  policy: PasswordPolicyConfig,
): string[] {
  const errors: string[] = []
  if (password.length < policy.minLength) {
    errors.push(`Must be at least ${policy.minLength} characters`)
  }
  if (policy.requireUpperLower && (!/[A-Z]/.test(password) || !/[a-z]/.test(password))) {
    errors.push('Must include both uppercase and lowercase letters')
  }
  if (policy.requireNumber && !/[0-9]/.test(password)) {
    errors.push('Must include at least 1 number')
  }
  if (policy.requireSpecialChar && !/[^A-Za-z0-9]/.test(password)) {
    errors.push('Must include at least 1 special character')
  }
  return errors
}
