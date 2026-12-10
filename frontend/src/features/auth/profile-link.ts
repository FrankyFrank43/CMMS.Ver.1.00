import type { Profile } from '@/lib/types'
import type { Staff } from '@/modules/shared/workspace-data'

/**
 * Links the signed-in auth profile to its Administration staff record.
 * Prefer the stored user id, then the sign-in email, then the display name so
 * the link survives an administrator changing an email address.
 */
export function findMyStaffRecord(staff: Staff[], profile: Profile | null): Staff | undefined {
  if (!profile) return undefined
  const email = profile.email.trim().toLowerCase()
  const name = profile.full_name.trim().toLowerCase()
  return (
    staff.find((person) => person.userId === profile.id) ??
    staff.find((person) => person.email.toLowerCase() === email) ??
    staff.find((person) => person.name.toLowerCase() === name)
  )
}
