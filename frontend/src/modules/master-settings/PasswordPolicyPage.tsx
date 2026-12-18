import { useState } from 'react'
import {
  Activity,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Save,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Card, CardBody, CardHeader, Pill } from '@/components/ui'
import { useWorkspace } from '@/modules/shared/workspace-context'
import {
  loadSecurityPolicy,
  saveSecurityPolicy,
  type SecurityPolicyState,
} from './securityPolicyStore'

type SecurityTab = 'password' | 'brute-force' | 'sessions' | 'activity' | 'concurrent' | 'inactive'

const TABS: { key: SecurityTab; label: string; icon: typeof KeyRound }[] = [
  { key: 'password', label: 'Password Policy', icon: KeyRound },
  { key: 'brute-force', label: 'Brute-Force Protection', icon: ShieldAlert },
  { key: 'sessions', label: 'Sessions', icon: Lock },
  { key: 'activity', label: 'Activity', icon: Activity },
  { key: 'concurrent', label: 'Concurrent Users', icon: Users },
  { key: 'inactive', label: 'Inactive Users', icon: UserX },
]

export function PasswordPolicyPage() {
  const { state: workspace, update: updateWorkspace } = useWorkspace()
  const [tab, setTab] = useState<SecurityTab>('password')
  const [policy, setPolicy] = useState<SecurityPolicyState>(() => loadSecurityPolicy())
  const [revealDefault, setRevealDefault] = useState(false)
  const [signOutUserId, setSignOutUserId] = useState('')
  const [activeSeats, setActiveSeats] = useState([
    { id: 's-1', name: 'Muhd Zulfariz', email: 'manager@kossan.com', auth: 'Local Directory', device: 'Chrome · Windows', ip: '10.14.2.18', since: '08:15 AM' },
    { id: 's-2', name: 'Aisyah Rahman', email: 'aisyah@kossan.com.my', auth: 'Active Directory (SSO)', device: 'Edge · Windows', ip: '10.14.3.42', since: '08:40 AM' },
    { id: 's-3', name: 'Hafizul Azman', email: 'hafizul@kossan.com.my', auth: 'Local Directory', device: 'Mobile Safari', ip: '10.14.8.11', since: '09:05 AM' },
  ])
  const [failedLogins] = useState([
    { id: 'fl-1', at: '2026-12-16 09:42:11', username: 'hafizul@kossan.com.my', authMode: 'Local Directory', ip: '10.14.8.11', reason: 'Invalid password (attempt 2 of 5)' },
    { id: 'fl-2', at: '2026-12-16 08:19:04', username: 'unknown.user@kossan.com.my', authMode: 'Local Directory', ip: '192.168.10.55', reason: 'Account not found' },
  ])

  const lockedAccounts = workspace.staff.filter((s) => s.locked)

  function handleSave() {
    saveSecurityPolicy(policy)
    toast.success('Security & Access Policy saved.')
  }

  function handleForceAllLocalChange() {
    updateWorkspace(
      (draft) => {
        draft.staff = draft.staff.map((s) =>
          (s.authProvider ?? 'local') === 'local' ? { ...s, mustChangePassword: true } : s,
        )
      },
      {
        module: 'Master Settings',
        entity: 'Password Policy',
        action: 'Force Password Change',
        detail: 'Forced all Local Directory accounts to change password on next login (AD/SSO excluded).',
      },
    )
    setPolicy((p) => ({ ...p, password: { ...p.password, forceAllLocalChange: true } }))
    toast.success('All Local Directory users will be prompted to change password on next login.')
  }

  function handleUnlockAccount(staffId: string, name: string) {
    updateWorkspace(
      (draft) => {
        draft.staff = draft.staff.map((s) => (s.id === staffId ? { ...s, locked: false } : s))
      },
      {
        module: 'Security & Access',
        entity: name,
        action: 'Account Unlocked',
        detail: `Manually unlocked ${name} from Activity monitor`,
      },
    )
    toast.success(`${name} unlocked.`)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-bold tracking-[-0.02em] text-ink">Security &amp; Access Policy</h2>
          <p className="text-[12px] text-muted">
            Configure Dual Authentication (AD/SSO &amp; Local Directory), Brute-Force Protection, Sessions, Seat Governance, and GxP Inactive User Lifecycle.
          </p>
        </div>
        <button type="button" onClick={handleSave} className="btn btn-primary h-9">
          <Save className="size-3.5" /> Save Policy
        </button>
      </div>

      {/* 6 Sub-Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-[12px] border border-line bg-surface p-1.5">
        {TABS.map((t) => {
          const Icon = t.icon
          const active = tab === t.key
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-[12px] font-semibold transition-colors',
                active ? 'bg-brand text-white shadow-sm' : 'text-muted hover:bg-surface-2 hover:text-ink',
              )}
            >
              <Icon className="size-3.5" />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* 1. Password Policy */}
      {tab === 'password' ? (
        <Card>
          <CardHeader title="Local Directory Password Policy" sub="Applies to Local Directory accounts. Active Directory (SSO) passwords are governed centrally by corporate AD." />
          <CardBody className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Default Temporary Password</label>
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <input
                      type={revealDefault ? 'text' : 'password'}
                      value={policy.password.defaultPassword}
                      onChange={(e) =>
                        setPolicy((p) => ({ ...p, password: { ...p.password, defaultPassword: e.target.value } }))
                      }
                      className="input h-9 pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setRevealDefault((v) => !v)}
                      title={revealDefault ? 'Hide' : 'Click to reveal'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                    >
                      {revealDefault ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(policy.password.defaultPassword)
                      toast.success('Default password copied.')
                    }}
                    title="Copy default password"
                    className="btn h-9 px-2.5"
                  >
                    <Copy className="size-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Minimum Password Length</label>
                <input
                  type="number"
                  min={6}
                  max={64}
                  value={policy.password.minLength}
                  onChange={(e) =>
                    setPolicy((p) => ({ ...p, password: { ...p.password, minLength: Number(e.target.value) || 8 } }))
                  }
                  className="input h-9"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Password Expiration (0 = never)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    value={policy.password.expirationValue}
                    onChange={(e) =>
                      setPolicy((p) => ({
                        ...p,
                        password: { ...p.password, expirationValue: Math.max(0, Number(e.target.value)) },
                      }))
                    }
                    className="input h-9 w-24"
                  />
                  <select
                    value={policy.password.expirationUnit}
                    onChange={(e) =>
                      setPolicy((p) => ({
                        ...p,
                        password: { ...p.password, expirationUnit: e.target.value as 'Days' | 'Months' | 'Years' },
                      }))
                    }
                    className="input h-9 flex-1"
                  >
                    <option value="Days">Days</option>
                    <option value="Months">Months</option>
                    <option value="Years">Years</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {[
                { key: 'requireUpperLower', label: 'Require uppercase & lowercase characters' },
                { key: 'requireSpecialChar', label: 'Require at least 1 special character' },
                { key: 'requireNumber', label: 'Require at least 1 number' },
              ].map((item) => (
                <label key={item.key} className="flex items-center gap-2 rounded-[9px] border border-line bg-surface-2 px-3 py-2.5 text-[12px] text-ink">
                  <input
                    type="checkbox"
                    checked={Boolean(policy.password[item.key as keyof typeof policy.password])}
                    onChange={(e) =>
                      setPolicy((p) => ({
                        ...p,
                        password: { ...p.password, [item.key]: e.target.checked },
                      }))
                    }
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-amber-200 bg-amber-50 p-3">
              <div>
                <p className="text-[12px] font-bold text-amber-900">Force All Local Users to Change Password Immediately</p>
                <p className="text-[11px] text-amber-800">Applies only to Local Directory accounts. Active Directory (SSO) users are unaffected.</p>
              </div>
              <button type="button" onClick={handleForceAllLocalChange} className="btn h-9 border-amber-300 bg-white text-amber-900 hover:bg-amber-100">
                Trigger Password Reset
              </button>
            </div>
          </CardBody>
        </Card>
      ) : null}

      {/* 2. Brute-Force Protection */}
      {tab === 'brute-force' ? (
        <Card>
          <CardHeader title="Brute-Force Protection" sub="Protects Local Directory sign-ins. Active Directory (SSO) sign-ins are protected by the corporate Identity Provider." />
          <CardBody className="space-y-4">
            <label className="flex items-center gap-2.5 text-[12.5px] font-semibold text-ink">
              <input
                type="checkbox"
                checked={policy.bruteForce.enabled}
                onChange={(e) => setPolicy((p) => ({ ...p, bruteForce: { ...p.bruteForce, enabled: e.target.checked } }))}
              />
              Enable Brute-Force Protection for Local Directory Sign-Ins
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Wrong Passwords / User</label>
                <input
                  type="number"
                  min={1}
                  value={policy.bruteForce.maxWrongPasswordsPerUser}
                  onChange={(e) =>
                    setPolicy((p) => ({
                      ...p,
                      bruteForce: { ...p.bruteForce, maxWrongPasswordsPerUser: Number(e.target.value) || 5 },
                    }))
                  }
                  className="input h-9"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Observation Window (min)</label>
                <input
                  type="number"
                  min={1}
                  value={policy.bruteForce.observationWindowMinutes}
                  onChange={(e) =>
                    setPolicy((p) => ({
                      ...p,
                      bruteForce: { ...p.bruteForce, observationWindowMinutes: Number(e.target.value) || 15 },
                    }))
                  }
                  className="input h-9"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Lockout Duration (min, 0 = admin unlock)</label>
                <input
                  type="number"
                  min={0}
                  value={policy.bruteForce.lockoutDurationMinutes}
                  onChange={(e) =>
                    setPolicy((p) => ({
                      ...p,
                      bruteForce: { ...p.bruteForce, lockoutDurationMinutes: Math.max(0, Number(e.target.value)) },
                    }))
                  }
                  className="input h-9"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Wrong Passwords / IP (0 = off)</label>
                <input
                  type="number"
                  min={0}
                  value={policy.bruteForce.maxWrongPasswordsPerIp}
                  onChange={(e) =>
                    setPolicy((p) => ({
                      ...p,
                      bruteForce: { ...p.bruteForce, maxWrongPasswordsPerIp: Math.max(0, Number(e.target.value)) },
                    }))
                  }
                  className="input h-9"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex items-center gap-2 rounded-[9px] border border-line bg-surface-2 px-3 py-2.5 text-[12px] text-ink">
                <input
                  type="checkbox"
                  checked={policy.bruteForce.emailUserOnLock}
                  onChange={(e) =>
                    setPolicy((p) => ({ ...p, bruteForce: { ...p.bruteForce, emailUserOnLock: e.target.checked } }))
                  }
                />
                Email user when sign-in is locked
              </label>
              <label className="flex items-center gap-2 rounded-[9px] border border-line bg-surface-2 px-3 py-2.5 text-[12px] text-ink">
                <input
                  type="checkbox"
                  checked={policy.bruteForce.emailAdminsOnLock}
                  onChange={(e) =>
                    setPolicy((p) => ({ ...p, bruteForce: { ...p.bruteForce, emailAdminsOnLock: e.target.checked } }))
                  }
                />
                Email designated security / IT admin addresses
              </label>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-ink">Security / IT Admin Alert Emails (comma-separated)</label>
              <input
                type="text"
                value={policy.bruteForce.adminAlertEmails}
                onChange={(e) =>
                  setPolicy((p) => ({ ...p, bruteForce: { ...p.bruteForce, adminAlertEmails: e.target.value } }))
                }
                placeholder="it-security@kossan.com.my, soc@kossan.com.my"
                className="input h-9"
              />
            </div>
          </CardBody>
        </Card>
      ) : null}

      {/* 3. Sessions */}
      {tab === 'sessions' ? (
        <Card>
          <CardHeader title="Session Governance" sub="Control idle timeouts, maximum session lifetimes, and device alerts." />
          <CardBody className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Idle Timeout (min, 0 = off)</label>
                <input
                  type="number"
                  min={0}
                  value={policy.sessions.idleTimeoutMinutes}
                  onChange={(e) =>
                    setPolicy((p) => ({ ...p, sessions: { ...p.sessions, idleTimeoutMinutes: Math.max(0, Number(e.target.value)) } }))
                  }
                  className="input h-9"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Max Session Length (hrs, 0 = off)</label>
                <input
                  type="number"
                  min={0}
                  value={policy.sessions.maxSessionLengthHours}
                  onChange={(e) =>
                    setPolicy((p) => ({ ...p, sessions: { ...p.sessions, maxSessionLengthHours: Math.max(0, Number(e.target.value)) } }))
                  }
                  className="input h-9"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">"Remember Me" Duration (days)</label>
                <input
                  type="number"
                  min={0}
                  value={policy.sessions.rememberMeDays}
                  onChange={(e) =>
                    setPolicy((p) => ({ ...p, sessions: { ...p.sessions, rememberMeDays: Math.max(0, Number(e.target.value)) } }))
                  }
                  className="input h-9"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Unfinished Sign-In Cleanup (days)</label>
                <input
                  type="number"
                  min={1}
                  value={policy.sessions.unfinishedSignInCleanupDays}
                  onChange={(e) =>
                    setPolicy((p) => ({
                      ...p,
                      sessions: { ...p.sessions, unfinishedSignInCleanupDays: Math.max(1, Number(e.target.value)) },
                    }))
                  }
                  className="input h-9"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex items-center gap-2 rounded-[9px] border border-line bg-surface-2 px-3 py-2.5 text-[12px] text-ink">
                <input
                  type="checkbox"
                  checked={policy.sessions.emailOnNewDevice}
                  onChange={(e) =>
                    setPolicy((p) => ({ ...p, sessions: { ...p.sessions, emailOnNewDevice: e.target.checked } }))
                  }
                />
                Email user on sign-in from a new device
              </label>
              <label className="flex items-center gap-2 rounded-[9px] border border-line bg-surface-2 px-3 py-2.5 text-[12px] text-ink">
                <input
                  type="checkbox"
                  checked={policy.sessions.promptBeforeTakeover}
                  onChange={(e) =>
                    setPolicy((p) => ({ ...p, sessions: { ...p.sessions, promptBeforeTakeover: e.target.checked } }))
                  }
                />
                Prompt before taking over an already-open session
              </label>
            </div>
          </CardBody>
        </Card>
      ) : null}

      {/* 4. Activity */}
      {tab === 'activity' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Card>
              <CardBody className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-muted">Locked Now</p>
                  <p className="mt-1 text-[24px] font-bold text-ink">{lockedAccounts.length}</p>
                </div>
                <Lock className="size-6 text-red-500" />
              </CardBody>
            </Card>
            <Card>
              <CardBody className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-muted">Failed Sign-Ins Today</p>
                  <p className="mt-1 text-[24px] font-bold text-ink">{failedLogins.length}</p>
                </div>
                <ShieldAlert className="size-6 text-amber-500" />
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader title="Sign A User Out Everywhere" sub="Immediately revoke all active sessions for a user." />
            <CardBody className="flex flex-wrap items-center gap-2.5">
              <select
                value={signOutUserId}
                onChange={(e) => setSignOutUserId(e.target.value)}
                className="input h-9 max-w-sm flex-1"
              >
                <option value="">Select staff member…</option>
                {workspace.staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.email})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!signOutUserId}
                onClick={() => {
                  const target = workspace.staff.find((s) => s.id === signOutUserId)
                  setActiveSeats((prev) => prev.filter((seat) => seat.email !== target?.email))
                  toast.success(`Signed ${target?.name ?? 'user'} out everywhere.`)
                }}
                className="btn btn-primary h-9"
              >
                Revoke All Sessions
              </button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Locked Accounts" />
            <CardBody className="overflow-x-auto p-0">
              <table className="w-full text-left text-[12px]">
                <thead className="border-b border-line bg-surface-2 text-[11px] uppercase text-muted">
                  <tr>
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-4 py-2.5">Username / Email</th>
                    <th className="px-4 py-2.5">Auth Type</th>
                    <th className="px-4 py-2.5">Unlocks In</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {lockedAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-muted">No locked accounts.</td>
                    </tr>
                  ) : (
                    lockedAccounts.map((acc) => (
                      <tr key={acc.id}>
                        <td className="px-4 py-2.5 font-semibold text-ink">{acc.name}</td>
                        <td className="px-4 py-2.5 text-muted">{acc.email}</td>
                        <td className="px-4 py-2.5">
                          <Pill tone="neutral">{(acc.authProvider ?? 'local') === 'active_directory' ? 'AD / SSO' : 'Local'}</Pill>
                        </td>
                        <td className="px-4 py-2.5 text-muted">Admin Unlock</td>
                        <td className="px-4 py-2.5 text-right">
                          <button type="button" onClick={() => handleUnlockAccount(acc.id, acc.name)} className="btn h-7 px-2.5 text-[11px]">
                            <Unlock className="size-3" /> Unlock
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Recent Failed Sign-Ins" />
            <CardBody className="overflow-x-auto p-0">
              <table className="w-full text-left text-[12px]">
                <thead className="border-b border-line bg-surface-2 text-[11px] uppercase text-muted">
                  <tr>
                    <th className="px-4 py-2.5">Timestamp</th>
                    <th className="px-4 py-2.5">Username</th>
                    <th className="px-4 py-2.5">Auth Mode</th>
                    <th className="px-4 py-2.5">IP Address</th>
                    <th className="px-4 py-2.5">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {failedLogins.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-2.5 font-mono text-[11.5px] text-muted">{row.at}</td>
                      <td className="px-4 py-2.5 font-medium text-ink">{row.username}</td>
                      <td className="px-4 py-2.5">{row.authMode}</td>
                      <td className="px-4 py-2.5 font-mono text-[11.5px] text-muted">{row.ip}</td>
                      <td className="px-4 py-2.5 text-red-600">{row.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardBody>
          </Card>
        </div>
      ) : null}

      {/* 5. Concurrent Users */}
      {tab === 'concurrent' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: 'Seats In Use Now', value: activeSeats.length },
              { label: 'Logins Refused', value: 0 },
              { label: 'Peak Today', value: 14 },
              { label: 'Peak This Month', value: 29 },
            ].map((kpi) => (
              <Card key={kpi.label}>
                <CardBody>
                  <p className="text-[11px] font-semibold uppercase text-muted">{kpi.label}</p>
                  <p className="mt-1 text-[22px] font-bold text-ink">{kpi.value}</p>
                </CardBody>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader title="Seat Governance Settings" sub="Restricted to System IT Admin / Site Admin." />
            <CardBody className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Max Concurrent Seats (0 = unlimited)</label>
                <input
                  type="number"
                  min={0}
                  value={policy.concurrent.maxConcurrentSeats}
                  onChange={(e) =>
                    setPolicy((p) => ({ ...p, concurrent: { ...p.concurrent, maxConcurrentSeats: Math.max(0, Number(e.target.value)) } }))
                  }
                  className="input h-9"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Grace Allowance (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={policy.concurrent.graceAllowancePercent}
                  onChange={(e) =>
                    setPolicy((p) => ({ ...p, concurrent: { ...p.concurrent, graceAllowancePercent: Math.max(0, Number(e.target.value)) } }))
                  }
                  className="input h-9"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Max Devices / Person (0 = unlimited)</label>
                <input
                  type="number"
                  min={0}
                  value={policy.concurrent.maxDevicesPerPerson}
                  onChange={(e) =>
                    setPolicy((p) => ({ ...p, concurrent: { ...p.concurrent, maxDevicesPerPerson: Math.max(0, Number(e.target.value)) } }))
                  }
                  className="input h-9"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Idle Tab Release (min)</label>
                <input
                  type="number"
                  min={1}
                  value={policy.concurrent.idleTabReleaseMinutes}
                  onChange={(e) =>
                    setPolicy((p) => ({ ...p, concurrent: { ...p.concurrent, idleTabReleaseMinutes: Math.max(1, Number(e.target.value)) } }))
                  }
                  className="input h-9"
                />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Using A Seat Now" />
            <CardBody className="overflow-x-auto p-0">
              <table className="w-full text-left text-[12px]">
                <thead className="border-b border-line bg-surface-2 text-[11px] uppercase text-muted">
                  <tr>
                    <th className="px-4 py-2.5">User</th>
                    <th className="px-4 py-2.5">Auth</th>
                    <th className="px-4 py-2.5">Device</th>
                    <th className="px-4 py-2.5">IP</th>
                    <th className="px-4 py-2.5">Since</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {activeSeats.map((seat) => (
                    <tr key={seat.id}>
                      <td className="px-4 py-2.5 font-semibold text-ink">{seat.name}</td>
                      <td className="px-4 py-2.5 text-muted">{seat.auth}</td>
                      <td className="px-4 py-2.5 text-muted">{seat.device}</td>
                      <td className="px-4 py-2.5 font-mono text-[11.5px] text-muted">{seat.ip}</td>
                      <td className="px-4 py-2.5 text-muted">{seat.since}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSeats((prev) => prev.filter((s) => s.id !== seat.id))
                            toast.success(`Forced sign-out for ${seat.name}.`)
                          }}
                          className="btn h-7 px-2.5 text-[11px] text-red-600"
                        >
                          Force Sign-Out
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardBody>
          </Card>
        </div>
      ) : null}

      {/* 6. Inactive Users */}
      {tab === 'inactive' ? (
        <Card>
          <CardHeader title="Inactive Users — GxP-Compliant Lifecycle" sub="Automatically deactivate accounts after prolonged inactivity while preserving ALCOA+ audit attribution." />
          <CardBody className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-[10px] border border-brand/25 bg-brand-soft p-3 text-[12px] text-ink">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" />
              <div>
                <p className="font-bold text-brand">21 CFR Part 11 / ALCOA+ Audit Retention Safeguard (UC-DI-04 &amp; DI-16)</p>
                <p className="mt-0.5 text-muted">
                  Users with historical records or audit logs are <b>never permanently hard-deleted</b>. Inactive accounts are set to{' '}
                  <b>Inactive &amp; Locked</b> (`status = 'inactive'`), preserving user ID and historical attribution.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-ink">Set Inactive After (0 = disabled)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    value={policy.inactive.inactiveAfterValue}
                    onChange={(e) =>
                      setPolicy((p) => ({
                        ...p,
                        inactive: { ...p.inactive, inactiveAfterValue: Math.max(0, Number(e.target.value)) },
                      }))
                    }
                    className="input h-9 w-24"
                  />
                  <select
                    value={policy.inactive.inactiveAfterUnit}
                    onChange={(e) =>
                      setPolicy((p) => ({
                        ...p,
                        inactive: { ...p.inactive, inactiveAfterUnit: e.target.value as 'Months' | 'Years' },
                      }))
                    }
                    className="input h-9 flex-1"
                  >
                    <option value="Months">Months</option>
                    <option value="Years">Years</option>
                  </select>
                </div>
              </div>
              <div className="flex items-end">
                <div className="flex items-center gap-2 rounded-[9px] border border-line bg-surface-2 px-3 py-2 text-[12px] text-ink">
                  <UserCheck className="size-4 text-emerald-600" />
                  <span>Action: <b>Deactivate &amp; Lock Account</b> (No hard delete)</span>
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      ) : null}
    </div>
  )
}
