import { useState } from 'react'
import { ShieldAlert, X } from 'lucide-react'

interface ReauthModalProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  onCancel: () => void
  onConfirm: (reason: string) => void
}

export function ReauthModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm & Sign',
  onCancel,
  onConfirm,
}: ReauthModalProps) {
  const [password, setPassword] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  if (!open) return null

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!password.trim()) {
      setError('Enter your password to re-authenticate.')
      return
    }
    if (!reason.trim()) {
      setError('A reason for this change is required for the audit trail.')
      return
    }
    const cleanReason = reason.trim()
    setPassword('')
    setReason('')
    setError('')
    onConfirm(cleanReason)
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close re-authentication modal"
        onClick={onCancel}
        className="absolute inset-0 bg-[#020617]/60 backdrop-blur-sm"
      />
      <form
        onSubmit={handleSubmit}
        className="animate-pop relative w-full max-w-[440px] rounded-[16px] border border-line bg-surface p-5 shadow-[var(--shadow-lg)]"
      >
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-brand/10 text-brand">
            <ShieldAlert className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] font-bold text-ink">{title}</h3>
            <p className="mt-0.5 text-[12px] text-muted">{description}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="grid size-7 place-items-center rounded-lg text-faint hover:bg-surface-3 hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-[11.5px] font-semibold text-ink">
              Password (Re-authentication)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setError('')
              }}
              placeholder="Enter your password"
              className="h-9 w-full rounded-[10px] border border-line bg-surface-2 px-3 text-[12.5px] text-ink outline-none focus:border-brand"
              autoFocus
            />
          </div>

          <div>
            <label className="mb-1 block text-[11.5px] font-semibold text-ink">
              Reason for Change (Audit Trail)
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value)
                setError('')
              }}
              placeholder="e.g. Commissioning new oven exhaust slot"
              className="w-full rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-[12.5px] text-ink outline-none focus:border-brand"
            />
          </div>

          {error ? <p className="text-[11.5px] font-medium text-red-600">{error}</p> : null}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 rounded-[10px] border border-line px-3.5 text-[12.5px] font-semibold text-muted hover:bg-surface-3 hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-9 rounded-[10px] bg-brand px-4 text-[12.5px] font-semibold text-white shadow-sm hover:opacity-95"
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>
  )
}
