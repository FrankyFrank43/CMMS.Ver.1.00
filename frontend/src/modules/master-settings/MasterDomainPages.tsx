import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardBody, CardHeader } from '@/components/ui'
import {
  loadMasterAutoGenPresets,
  loadMasterPmFrequencies,
  saveMasterAutoGenPresets,
  saveMasterPmFrequencies,
  type MasterPmFrequency,
} from './masterPmStore'

function EditableLookupCard({
  title,
  storageKey,
  defaults,
  placeholder,
}: {
  title: string
  storageKey: string
  defaults: string[]
  placeholder: string
}) {
  const [items, setItems] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      const parsed = raw ? (JSON.parse(raw) as string[]) : null
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : defaults
    } catch {
      return defaults
    }
  })
  const [draft, setDraft] = useState('')

  function persist(next: string[]) {
    setItems(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  return (
    <Card>
      <CardHeader title={title} />
      <CardBody className="space-y-3">
        <div className="flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={placeholder}
            className="input h-9 flex-1"
          />
          <button
            type="button"
            onClick={() => {
              const val = draft.trim()
              if (!val || items.includes(val)) return
              persist([...items, val])
              setDraft('')
              toast.success(`Added "${val}".`)
            }}
            className="btn btn-primary h-9"
          >
            <Plus className="size-3.5" /> Add
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {items.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface-2 px-2.5 py-1 text-[12px] font-medium text-ink"
            >
              {item}
              <button
                type="button"
                onClick={() => persist(items.filter((x) => x !== item))}
                className="text-red-600 hover:text-red-700"
                aria-label={`Remove ${item}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </CardBody>
    </Card>
  )
}

export function MasterAssetPage() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[16px] font-bold text-ink">Master Settings — Asset</h2>
        <p className="text-[12px] text-muted">Configure Asset Categories, Criticality Levels, Classifications, and Statuses.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <EditableLookupCard
          title="Asset Criticality Levels"
          storageKey="cmms-master-asset-criticality-v1"
          defaults={['High', 'Medium', 'Low']}
          placeholder="Add criticality…"
        />
        <EditableLookupCard
          title="Asset Classifications"
          storageKey="cmms-master-asset-classifications-v1"
          defaults={['Serialized Asset', 'Warehouse Spare Unit']}
          placeholder="Add classification…"
        />
      </div>
    </div>
  )
}

export function MasterLocationPage() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[16px] font-bold text-ink">Master Settings — Location / Area</h2>
        <p className="text-[12px] text-muted">Configure Location Types, Area/Section Categories, and Zone Tags.</p>
      </div>
      <EditableLookupCard
        title="Location Hierarchy Levels & Types"
        storageKey="cmms-master-location-types-v1"
        defaults={['Site', 'Plant', 'Line', 'Zone', 'Area', 'Functional Location', 'Production', 'Utility', 'Facility', 'Warehouse']}
        placeholder="Add location type…"
      />
    </div>
  )
}

export function MasterWorkManagementPage() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[16px] font-bold text-ink">Master Settings — Work Request / Work Order</h2>
        <p className="text-[12px] text-muted">Configure Work Types, Origin Types, Cause/Action Codes, and Priority/SLA.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <EditableLookupCard
          title="WO Origin Types"
          storageKey="cmms-master-wo-origins-v1"
          defaults={['Corrective', 'Breakdown / Emergency', 'Self-Finding', 'Inspection', 'Service & Repair', 'Workshop Service']}
          placeholder="Add origin type…"
        />
        <EditableLookupCard
          title="Priority & SLA Matrix"
          storageKey="cmms-master-wo-priorities-v1"
          defaults={['P1 — Emergency (2h)', 'P2 — Urgent (24h)', 'P3 — Normal (72h)', 'P4 — Planned (168h)']}
          placeholder="Add priority…"
        />
      </div>
    </div>
  )
}

export function MasterPmPage() {
  const [frequencies, setFrequencies] = useState<MasterPmFrequency[]>(() => loadMasterPmFrequencies())
  const [newFreq, setNewFreq] = useState('')
  const [newFreqDays, setNewFreqDays] = useState(30)
  const [presets, setPresets] = useState<string[]>(() => loadMasterAutoGenPresets())
  const [newPreset, setNewPreset] = useState('')

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[16px] font-bold text-ink">Master Settings — Preventive Maintenance</h2>
        <p className="text-[12px] text-muted">Configure PM Frequencies (with exact day intervals), PM Auto-Generate Day presets, and PM Step Types.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="PM Frequencies" sub="Each frequency maps to an exact interval in days for scheduling & forecast." />
          <CardBody className="space-y-3">
            <div className="flex gap-2">
              <input value={newFreq} onChange={(e) => setNewFreq(e.target.value)} placeholder="Name (e.g. Bi-Weekly)…" className="input h-9 flex-1" />
              <input
                type="number"
                min={1}
                value={newFreqDays}
                onChange={(e) => setNewFreqDays(Math.max(1, Number(e.target.value) || 1))}
                title="Interval in days"
                className="input h-9 w-24"
              />
              <button
                type="button"
                onClick={() => {
                  const val = newFreq.trim()
                  if (!val || frequencies.some((f) => f.name.toLowerCase() === val.toLowerCase())) return
                  const next = [...frequencies, { name: val, intervalDays: newFreqDays }]
                  setFrequencies(next)
                  saveMasterPmFrequencies(next)
                  setNewFreq('')
                  toast.success(`Added frequency "${val}" (${newFreqDays} days).`)
                }}
                className="btn btn-primary h-9"
              >
                <Plus className="size-3.5" /> Add
              </button>
            </div>
            <div className="divide-y divide-line rounded-[9px] border border-line">
              {frequencies.map((f) => (
                <div key={f.name} className="flex items-center justify-between px-3 py-2 text-[12.5px]">
                  <div>
                    <span className="font-medium text-ink">{f.name}</span>
                    <span className="ml-2 text-[11px] text-muted">({f.intervalDays} {f.intervalDays === 1 ? 'day' : 'days'})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = frequencies.filter((x) => x.name !== f.name)
                      setFrequencies(next)
                      saveMasterPmFrequencies(next)
                    }}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="PM Auto-Generate Day Presets" sub="Lead time options for Generated PM Schedules." />
          <CardBody className="space-y-3">
            <div className="flex gap-2">
              <input value={newPreset} onChange={(e) => setNewPreset(e.target.value)} placeholder="Add preset (e.g. 5 Days)…" className="input h-9 flex-1" />
              <button
                type="button"
                onClick={() => {
                  const val = newPreset.trim()
                  if (!val || presets.includes(val)) return
                  const next = [...presets, val]
                  setPresets(next)
                  saveMasterAutoGenPresets(next)
                  setNewPreset('')
                  toast.success(`Added preset "${val}".`)
                }}
                className="btn btn-primary h-9"
              >
                <Plus className="size-3.5" /> Add
              </button>
            </div>
            <div className="divide-y divide-line rounded-[9px] border border-line">
              {presets.map((p) => (
                <div key={p} className="flex items-center justify-between px-3 py-2 text-[12.5px]">
                  <span className="font-medium text-ink">{p}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = presets.filter((x) => x !== p)
                      setPresets(next)
                      saveMasterAutoGenPresets(next)
                    }}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  )
}
