import { useState } from 'react'
import { IdCard, Save, ShieldCheck, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, Pill } from '@/components/ui'
import { ROLE_LABELS } from '@/lib/types'
import { useAuth } from './auth-context'
import { findMyStaffRecord } from './profile-link'
import { useWorkspace } from '@/modules/shared/workspace-context'
import { departmentOptions } from '@/modules/shared/workspace-data'
import { Field, Modal } from '@/modules/shared/kit'

export function ProfileDialog({ onClose }: { onClose: () => void }) {
  const { profile, updateProfile } = useAuth()
  const { state, update } = useWorkspace()
  const linked = findMyStaffRecord(state.staff, profile)

  const [name, setName] = useState(profile?.full_name ?? '')
  const [email, setEmail] = useState(profile?.email ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [photo, setPhoto] = useState(profile?.avatar_url ?? '')
  const [department, setDepartment] = useState(linked?.department ?? departmentOptions[0])
  const [position, setPosition] = useState(linked?.position ?? '')
  const [team, setTeam] = useState(linked?.team ?? '')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  if (!profile) return null
  const me = profile

  function validate() {
    if (!name.trim()) return 'Full name is required.'
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return 'Enter a valid email / AD username.'
    }
    const duplicate = state.staff.some(
      (person) => person.id !== linked?.id && person.email.toLowerCase() === email.trim().toLowerCase(),
    )
    if (duplicate) return 'That email / AD username is already used by another staff record.'
    if (!position.trim()) return 'Position is required.'
    if (!team.trim()) return 'Team is required.'
    return null
  }

  async function save() {
    const problem = validate()
    if (problem) {
      setError(problem)
      return
    }

    setSaving(true)
    try {
      await updateProfile({
        full_name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || null,
        avatar_url: photo.trim() || null,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your sign-in profile.')
      setSaving(false)
      return
    }

    if (linked) {
      update(
        (draft) => {
          const target = draft.staff.find((person) => person.id === linked.id)
          if (!target) return
          target.name = name.trim()
          target.email = email.trim().toLowerCase()
          target.phone = phone.trim()
          target.department = department
          target.position = position.trim()
          target.team = team.trim()
          target.avatarUrl = photo.trim() || undefined
          target.userId = me.id
        },
        {
          module: 'Administration',
          entity: `${name.trim()} (${linked.employeeId})`,
          action: 'Updated',
          detail: 'Name, contact, position, department and team updated from My Profile',
        },
        {
          module: 'Administration',
          event: 'edit',
          reference: linked.employeeId,
          detail: `${me.full_name} updated their own staff profile`,
          reason: 'Staff self-service profile update',
        },
      )
    }

    setSaving(false)
    toast.success('Profile updated', {
      description: linked
        ? 'Your details were saved and the staff record in Administration now matches.'
        : 'Your sign-in profile was updated.',
    })
    onClose()
  }

  return (
    <Modal
      title="My profile"
      sub="Your personal and work details, linked to your staff record in Administration."
      icon={<UserRound className="size-4" />}
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" onClick={onClose} className="btn">
            Cancel
          </button>
          <button type="button" onClick={() => void save()} className="btn btn-primary" disabled={saving}>
            <Save className="size-4" /> {saving ? 'Saving…' : 'Save profile'}
          </button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-3 rounded-[12px] border border-line bg-surface-2 p-3">
        <Avatar name={name || profile.full_name} src={photo || profile.avatar_url} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-bold text-ink">{name || profile.full_name}</p>
          <p className="truncate text-[10.5px] text-muted">
            {ROLE_LABELS[profile.role]}
            {linked ? ` · ${linked.employeeId}` : ''}
          </p>
        </div>
        <Pill tone="success">Active</Pill>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Full name" htmlFor="profile-name">
          <input
            id="profile-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="input"
            maxLength={80}
          />
        </Field>
        <Field label="Email / AD username" htmlFor="profile-email" hint="Used to match your staff record.">
          <input
            id="profile-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="input"
          />
        </Field>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Phone" htmlFor="profile-phone" hint="Shown to supervisors when work needs escalation.">
          <input
            id="profile-phone"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="input"
            placeholder="+60 12-345 6789"
          />
        </Field>
        <Field label="Profile photo URL" htmlFor="profile-photo" hint="Optional. Leave blank to use your initials.">
          <input
            id="profile-photo"
            value={photo}
            onChange={(event) => setPhoto(event.target.value)}
            className="input"
            placeholder="https://…"
          />
        </Field>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Department" htmlFor="profile-department">
          <select
            id="profile-department"
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
            className="input"
          >
            {departmentOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Position" htmlFor="profile-position">
          <input
            id="profile-position"
            value={position}
            onChange={(event) => setPosition(event.target.value)}
            className="input"
            maxLength={80}
          />
        </Field>
      </div>

      <Field label="Team" className="mt-3" htmlFor="profile-team" hint="Crew or functional team used for assignment.">
        <input
          id="profile-team"
          value={team}
          onChange={(event) => setTeam(event.target.value)}
          className="input"
          maxLength={60}
        />
      </Field>

      <div className="mt-4 rounded-[10px] border border-line bg-surface-2 p-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[10.5px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <IdCard className="size-3.5 text-faint" /> Employee ID{' '}
            <b className="text-ink">{linked?.employeeId ?? 'Not linked'}</b>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-faint" /> Role{' '}
            <b className="text-ink">{ROLE_LABELS[profile.role]}</b>
          </span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] text-muted">Site access</span>
          {(linked?.sites ?? []).map((site) => (
            <span key={site} className="tag">
              {site}
            </span>
          ))}
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-faint">
          Saving updates your Administration staff record immediately. Employee ID, role and site access stay under
          System IT Admin control in Administration → User Access.
        </p>
      </div>

      {error ? (
        <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p>
      ) : null}
    </Modal>
  )
}
