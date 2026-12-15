import { useState } from 'react'
import {
  Check,
  KeyRound,
  LockKeyhole,
  Network,
  RefreshCw,
  Save,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardBody, CardHeader, Pill } from '@/components/ui'
import { cn } from '@/lib/utils'
import { useWorkspace } from '../shared/workspace-context'
import type { AdConfig, PasswordPolicy } from '../shared/workspace-data'
import { Field, StatusPill, Toggle, formatDateTime } from '../shared/kit'

const PROVIDERS: AdConfig['provider'][] = ['Microsoft Entra ID', 'On-prem AD', 'Okta']

export function PasswordPolicyPage() {
  const { state, update } = useWorkspace()
  const [adForm, setAdForm] = useState<AdConfig>(state.ad)
  const [policy, setPolicy] = useState<PasswordPolicy>(state.password)
  const [prevAd, setPrevAd] = useState(state.ad)
  const [prevPassword, setPrevPassword] = useState(state.password)
  const [syncing, setSyncing] = useState(false)

  if (prevAd !== state.ad) {
    setPrevAd(state.ad)
    setAdForm(state.ad)
  }
  if (prevPassword !== state.password) {
    setPrevPassword(state.password)
    setPolicy(state.password)
  }

  function setAd<K extends keyof AdConfig>(key: K, value: AdConfig[K]) {
    setAdForm((current) => ({ ...current, [key]: value }))
  }

  function saveAd() {
    if (adForm.enabled && (!adForm.domain.trim() || !adForm.tenantId.trim())) {
      toast.error('Domain and tenant ID are required when SSO is enabled')
      return
    }
    update(
      (draft) => {
        draft.ad = { ...adForm }
      },
      {
        module: 'Password & Identity',
        entity: 'Active Directory / SSO',
        action: 'Updated',
        detail: `${adForm.provider} · ${adForm.enabled ? 'enabled' : 'disabled'} · ${adForm.domain}`,
      },
      {
        module: 'Master Settings',
        event: 'edit',
        reference: 'Identity',
        detail: 'Updated directory integration configuration',
        reason: 'Identity policy',
      },
    )
    toast.success('Identity configuration saved')
  }

  function testAdSync() {
    if (!adForm.enabled) {
      toast.error('Enable directory integration first')
      return
    }
    setSyncing(true)
    window.setTimeout(() => {
      const timestamp = new Date().toISOString()
      update(
        (draft) => {
          draft.ad = { ...adForm, status: 'Connected', lastSync: timestamp }
        },
        {
          module: 'Password & Identity',
          entity: 'Active Directory / SSO',
          action: 'Updated',
          detail: `Test sync completed against ${adForm.domain}`,
        },
      )
      setSyncing(false)
      setAdForm((current) => ({ ...current, status: 'Connected', lastSync: timestamp }))
      toast.success('Test AD sync complete', {
        description: `18 users matched · 0 errors · ${adForm.domain}`,
      })
    }, 1200)
  }

  function setPolicyValue<K extends keyof PasswordPolicy>(key: K, value: PasswordPolicy[K]) {
    setPolicy((current) => ({ ...current, [key]: value }))
  }

  function savePolicy() {
    if (policy.minLength < 8) {
      toast.error('Minimum length must be at least 8 characters')
      return
    }
    if (policy.lockoutThreshold < 3 || policy.lockoutThreshold > 10) {
      toast.error('Lockout threshold must be between 3 and 10 attempts')
      return
    }
    if (policy.expiryDays < 30 || policy.expiryDays > 365) {
      toast.error('Password expiry must be between 30 and 365 days')
      return
    }
    update(
      (draft) => {
        draft.password = { ...policy }
      },
      {
        module: 'Password & Identity',
        entity: 'Fallback password policy',
        action: 'Updated',
        detail: `${policy.minLength} chars · ${policy.expiryDays}-day expiry · lockout after ${policy.lockoutThreshold}`,
      },
      {
        module: 'Master Settings',
        event: 'edit',
        reference: 'Password policy',
        detail: 'Updated fallback password policy',
        reason: 'Identity policy',
      },
    )
    toast.success('Password policy saved', {
      description: 'Applies when directory authentication is unavailable.',
    })
  }

  const complexity = [
    policy.requireUppercase && 'uppercase',
    policy.requireNumber && 'number',
    policy.requireSymbol && 'symbol',
  ].filter(Boolean)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">Password & identity policy</h2>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Directory single sign-on is the primary identity path. The fallback password policy covers local
            administrators and outage recovery.
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <StatusPill status={state.ad.status} />
          <Pill tone={state.password.mfaRequired ? 'success' : 'warning'}>{state.password.mfaRequired ? 'MFA enforced' : 'MFA optional'}</Pill>
        </div>
      </div>

      <div className="grid items-start gap-3 xl:grid-cols-12">
        <Card className="xl:col-span-5">
          <CardHeader
            title="Active Directory / SSO"
            sub="Primary authentication path for all staff accounts."
            action={
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-semibold',
                  state.ad.status === 'Connected' ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning',
                )}
              >
                <span className={cn('size-1.5 rounded-full', state.ad.status === 'Connected' ? 'bg-success live-dot' : 'bg-warning')} />
                {state.ad.status === 'Connected' ? 'Directory connected' : state.ad.status}
              </span>
            }
          />
          <CardBody className="space-y-3">
            <div className="flex items-center gap-3 rounded-[10px] border border-line bg-surface-2 px-3 py-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-info-soft text-info">
                <Network className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-semibold text-ink">Use directory single sign-on</p>
                <p className="text-[10px] text-muted">Users authenticate with their Microsoft work account.</p>
              </div>
              <Toggle checked={adForm.enabled} onChange={(next) => setAd('enabled', next)} label="Enable directory SSO" />
            </div>

            <Field label="Identity provider" htmlFor="ad-provider">
              <select
                id="ad-provider"
                value={adForm.provider}
                onChange={(event) => setAd('provider', event.target.value as AdConfig['provider'])}
                className="input"
                disabled={!adForm.enabled}
              >
                {PROVIDERS.map((provider) => <option key={provider} value={provider}>{provider}</option>)}
              </select>
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Domain / tenant name" htmlFor="ad-domain">
                <input
                  id="ad-domain"
                  value={adForm.domain}
                  onChange={(event) => setAd('domain', event.target.value)}
                  className="input font-mono text-[12px]"
                  placeholder="kossan.com.my"
                  disabled={!adForm.enabled}
                />
              </Field>
              <Field label="Tenant ID" htmlFor="ad-tenant">
                <input
                  id="ad-tenant"
                  value={adForm.tenantId}
                  onChange={(event) => setAd('tenantId', event.target.value)}
                  className="input font-mono text-[11px]"
                  placeholder="xxxxxxxx-xxxx-xxxx"
                  disabled={!adForm.enabled}
                />
              </Field>
            </div>

            <div className="rounded-[10px] border border-line bg-surface-2 px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] text-muted">Last successful sync</span>
                <span className="text-[10.5px] font-semibold text-ink">{formatDateTime(adForm.lastSync)}</span>
              </div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="text-[10.5px] text-muted">Provisioning mode</span>
                <span className="text-[10.5px] font-semibold text-ink">SCIM · auto-provision</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-line pt-3">
              <button type="button" onClick={testAdSync} className="btn" disabled={syncing || !adForm.enabled}>
                <RefreshCw className={cn('size-4', syncing && 'animate-spin')} />
                {syncing ? 'Testing connection…' : 'Test AD sync'}
              </button>
              <button type="button" onClick={saveAd} className="btn btn-primary">
                <Save className="size-4" /> Save identity
              </button>
            </div>
            <p className="text-[10px] leading-relaxed text-faint">
              Test AD sync is simulated in demo mode. When linked, the backend performs a service-role directory check
              and never returns tenant secrets to the browser.
            </p>
          </CardBody>
        </Card>

        <Card className="xl:col-span-7">
          <CardHeader
            title="Fallback password policy"
            sub="Applied only when directory authentication is disabled or unavailable."
            action={<LockKeyhole className="size-4 text-faint" />}
          />
          <CardBody className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Minimum length" htmlFor="pw-length">
                <input id="pw-length" type="number" min={8} max={64} value={policy.minLength} onChange={(event) => setPolicyValue('minLength', Number(event.target.value))} className="input" />
              </Field>
              <Field label="Expiry (days)" htmlFor="pw-expiry">
                <input id="pw-expiry" type="number" min={30} max={365} value={policy.expiryDays} onChange={(event) => setPolicyValue('expiryDays', Number(event.target.value))} className="input" />
              </Field>
              <Field label="Lockout after (attempts)" htmlFor="pw-lockout">
                <input id="pw-lockout" type="number" min={3} max={10} value={policy.lockoutThreshold} onChange={(event) => setPolicyValue('lockoutThreshold', Number(event.target.value))} className="input" />
              </Field>
            </div>

            <div>
              <p className="label">Complexity requirements</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  { key: 'requireUppercase' as const, label: 'Uppercase letter', value: policy.requireUppercase },
                  { key: 'requireNumber' as const, label: 'Number', value: policy.requireNumber },
                  { key: 'requireSymbol' as const, label: 'Symbol', value: policy.requireSymbol },
                ].map((rule) => (
                  <label key={rule.key} className={cn('flex cursor-pointer items-center gap-2 rounded-[10px] border px-3 py-2.5', rule.value ? 'border-brand/25 bg-brand-soft/50' : 'border-line bg-surface-2')}>
                    <input
                      type="checkbox"
                      checked={rule.value}
                      onChange={(event) => setPolicyValue(rule.key, event.target.checked)}
                      className="size-4 accent-[var(--brand)]"
                    />
                    <span className="text-[11.5px] font-semibold text-ink">{rule.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-[10px] border border-line bg-surface-2 px-3 py-2.5">
              <div>
                <p className="text-[11.5px] font-semibold text-ink">Require multi-factor authentication</p>
                <p className="text-[10px] text-muted">Applies to both directory and fallback sign-in.</p>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <Toggle checked={policy.mfaRequired} onChange={(next) => setPolicyValue('mfaRequired', next)} label="Require MFA" />
                <span className="text-[10.5px] font-semibold text-muted">{policy.mfaRequired ? 'On' : 'Off'}</span>
              </div>
            </div>

            <div className="rounded-[10px] border border-line bg-surface-2 p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-faint">Effective policy summary</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-ink-2">
                At least <b>{policy.minLength} characters</b>
                {complexity.length ? <> including <b>{complexity.join(', ')}</b></> : null}, expiring every{' '}
                <b>{policy.expiryDays} days</b>. Accounts lock for 15 minutes after <b>{policy.lockoutThreshold} failed attempts</b>.{' '}
                {policy.mfaRequired ? 'MFA is mandatory.' : 'MFA is optional.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-line pt-3">
              <button type="button" onClick={savePolicy} className="btn btn-primary">
                <Save className="size-4" /> Save password policy
              </button>
              <button type="button" onClick={() => setPolicy(state.password)} className="btn">
                Revert
              </button>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Identity assurance" sub="Controls that protect the CMMS sign-in path." />
        <CardBody className="grid gap-3 sm:grid-cols-3">
          {[
            { title: 'Conditional access', desc: 'Managed devices and trusted networks only for administrative roles.', icon: ShieldCheck, tone: 'success' as const, pill: 'Enforced' },
            { title: 'Break-glass account', desc: 'One audited local administrator kept for directory outage recovery.', icon: KeyRound, tone: 'warning' as const, pill: '1 account' },
            { title: 'Access recertification', desc: 'All roles and site scopes reviewed every 180 days by the IT Admin.', icon: Check, tone: 'info' as const, pill: '180 days' },
          ].map((item) => {
            const Icon = item.icon
            return (
              <div key={item.title} className="rounded-[10px] border border-line bg-surface-2 p-3">
                <div className="flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-lg bg-surface text-brand">
                    <Icon className="size-4" />
                  </span>
                  <Pill tone={item.tone}>{item.pill}</Pill>
                </div>
                <p className="mt-2 text-[11.5px] font-bold text-ink">{item.title}</p>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{item.desc}</p>
              </div>
            )
          })}
        </CardBody>
      </Card>
    </div>
  )
}
