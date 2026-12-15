import { useMemo, useState } from 'react'
import {
  ArrowRight,
  Building2,
  Check,
  CircleAlert,
  ClipboardList,
  Factory,
  History,
  Layers,
  ListChecks,
  MapPin,
  Pencil,
  Plus,
  Search,
  Siren,
  Tags,
  Trash2,
  TriangleAlert,
  UsersRound,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardBody, CardHeader, Pill } from '@/components/ui'
import { cn } from '@/lib/utils'
import {
  isValidParentForLevel,
  useLocationStore,
  type LocationLevel,
} from '@/store/locationStore'
import { useAssetStore, type AssetStatusOption } from '@/store/assetStore'
import { useWorkspace, newId } from '../shared/workspace-context'
import {
  FAULT_CATEGORIES,
  PROBLEM_CATEGORIES,
  siteOptions,
  type AreaLink,
  type AssetMapping,
  type CoreItem,
  type CoreType,
  type FaultCode,
  type FaultTemplate,
  type ProblemItem,
  type ProblemTemplate,
  type RecordStatus,
} from '../shared/workspace-data'
import {
  ConfirmDialog,
  Drawer,
  Field,
  Modal,
  NoRows,
  SearchBox,
  Segmented,
  StatusPill,
  Toggle,
  formatDate,
  formatDateTime,
} from '../shared/kit'

const CORE_TYPES: {
  key: CoreType
  label: string
  singular: string
  icon: LucideIcon
  blurb: string
}[] = [
  { key: 'site', label: 'Site', singular: 'site', icon: Building2, blurb: 'Top-level operating locations.' },
  { key: 'plant', label: 'Plant', singular: 'plant', icon: Factory, blurb: 'Plants and production units within a site.' },
  { key: 'department', label: 'Department', singular: 'department', icon: UsersRound, blurb: 'Owning departments for work and cost.' },
  { key: 'priority', label: 'Priority', singular: 'priority', icon: Siren, blurb: 'SLA bands from emergency to planned.' },
  { key: 'category', label: 'Category', singular: 'category', icon: Tags, blurb: 'Work classification used in reporting.' },
  { key: 'action', label: 'Action Code', singular: 'action code', icon: ListChecks, blurb: 'Standard maintenance action codes.' },
]

const LOCATION_KINDS = ['Line', 'Zone', 'Area', 'Functional Location'] as const

type MainTab = 'core' | 'problems' | 'faults' | 'asset-status'
type ProblemTab = 'problems' | 'templates' | 'links'
type FaultTab = 'codes' | 'templates' | 'mapping'

interface CoreInput {
  code: string
  name: string
  description: string
  site: string
  kind: string
  parentLocationId?: string
  slaHours: number
  status: RecordStatus
}

export function MasterDataPage() {
  const { state, update } = useWorkspace()
  const {
    assets,
    assetStatuses,
    addAssetStatus,
    renameAssetStatus,
    toggleAssetStatusActive,
  } = useAssetStore()
  const [statusDialog, setStatusDialog] = useState<{ item: AssetStatusOption | null } | null>(null)
  const [locationKindTab, setLocationKindTab] = useState<'All' | (typeof LOCATION_KINDS)[number]>('All')
  const [tab, setTab] = useState<MainTab>('core')
  const [coreType, setCoreType] = useState<CoreType>('site')
  const [coreSearch, setCoreSearch] = useState('')
  const [historyOpen, setHistoryOpen] = useState(false)

  const [coreDialog, setCoreDialog] = useState<{ item: CoreItem | null } | null>(null)
  const [coreDelete, setCoreDelete] = useState<CoreItem | null>(null)

  const [problemTab, setProblemTab] = useState<ProblemTab>('problems')
  const [problemDialog, setProblemDialog] = useState<{ item: ProblemItem | null } | null>(null)
  const [problemDelete, setProblemDelete] = useState<ProblemItem | null>(null)
  const [templateDialog, setTemplateDialog] = useState<{ item: ProblemTemplate | null } | null>(null)
  const [templateDelete, setTemplateDelete] = useState<ProblemTemplate | null>(null)
  const [linkDialog, setLinkDialog] = useState<{ item: AreaLink | null } | null>(null)
  const [linkDelete, setLinkDelete] = useState<AreaLink | null>(null)
  const [problemSearch, setProblemSearch] = useState('')
  const [previewLinkId, setPreviewLinkId] = useState(state.areaLinks[0]?.id ?? '')

  const [faultTab, setFaultTab] = useState<FaultTab>('codes')
  const [faultDialog, setFaultDialog] = useState<{ item: FaultCode | null } | null>(null)
  const [faultDelete, setFaultDelete] = useState<FaultCode | null>(null)
  const [faultTemplateDialog, setFaultTemplateDialog] = useState<{ item: FaultTemplate | null } | null>(null)
  const [faultTemplateDelete, setFaultTemplateDelete] = useState<FaultTemplate | null>(null)
  const [mappingDialog, setMappingDialog] = useState<{ item: AssetMapping | null } | null>(null)
  const [mappingDelete, setMappingDelete] = useState<AssetMapping | null>(null)
  const [faultSearch, setFaultSearch] = useState('')

  const activeType = CORE_TYPES.find((type) => type.key === coreType) ?? CORE_TYPES[0]
  const coreItems = useMemo(() => {
    const query = coreSearch.trim().toLowerCase()
    return state.core
      .filter((item) => item.type === coreType)
      .filter(
        (item) =>
          !query ||
          item.code.toLowerCase().includes(query) ||
          item.name.toLowerCase().includes(query) ||
          (item.description ?? '').toLowerCase().includes(query),
      )
  }, [state.core, coreType, coreSearch])

  const problems = useMemo(() => {
    const query = problemSearch.trim().toLowerCase()
    return state.problems.filter(
      (item) =>
        !query ||
        item.code.toLowerCase().includes(query) ||
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query),
    )
  }, [state.problems, problemSearch])

  const faultCodes = useMemo(() => {
    const query = faultSearch.trim().toLowerCase()
    return state.faultCodes.filter(
      (item) =>
        !query ||
        item.code.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query),
    )
  }, [state.faultCodes, faultSearch])

  const previewLink = state.areaLinks.find((link) => link.id === previewLinkId) ?? state.areaLinks[0]
  const previewTemplate = state.problemTemplates.find((template) => template.id === previewLink?.templateId)
  const previewProblems = state.problems.filter((problem) => previewTemplate?.problemIds.includes(problem.id))

  function saveCore(type: CoreType, input: CoreInput, existing: CoreItem | null) {
    const code = input.code.trim().toUpperCase()
    const name = input.name.trim()
    if (!code || !name) return 'Code and name are required.'
    const duplicate = state.core.some(
      (item) =>
        item.type === type && item.code.toLowerCase() === code.toLowerCase() && item.id !== existing?.id,
    )
    if (duplicate) return `A ${type} with code ${code} already exists.`
    if (type === 'priority' && (!Number.isFinite(input.slaHours) || input.slaHours <= 0)) {
      return 'SLA hours must be greater than zero.'
    }
    update(
      (draft) => {
        if (existing) {
          const target = draft.core.find((item) => item.id === existing.id)
          if (target) Object.assign(target, { ...input, code, name, updatedAt: new Date().toISOString() })
        } else {
          draft.core.unshift({
            id: newId('core'),
            type,
            ...input,
            code,
            name,
            updatedAt: new Date().toISOString(),
          })
        }
      },
      {
        module: 'Master Data',
        entity: `${activeType.label} — ${code}`,
        action: existing ? 'Updated' : 'Created',
        detail: existing ? `Changed ${code} (${name})` : `Added ${name} to ${activeType.label.toLowerCase()} list`,
      },
      {
        module: 'Master Settings',
        event: existing ? 'edit' : 'create',
        reference: code,
        detail: `${existing ? 'Updated' : 'Created'} ${type} master record`,
        reason: 'Controlled master data maintenance',
      },
    )
    toast.success(existing ? 'Master record updated' : 'Master record added', {
      description: `${name} is available across the workspace.`,
    })
    return null
  }

  function deleteCore(item: CoreItem) {
    update(
      (draft) => {
        draft.core = draft.core.filter((row) => row.id !== item.id)
      },
      {
        module: 'Master Data',
        entity: `${activeType.label} — ${item.code}`,
        action: 'Deactivated',
        detail: `Removed ${item.name}`,
      },
    )
    toast.success('Master record removed', { description: `${item.name} was deleted from the list.` })
    setCoreDelete(null)
  }

  function saveProblem(input: Omit<ProblemItem, 'id'>, existing: ProblemItem | null) {
    if (!input.code.trim() || !input.name.trim()) return 'Code and problem name are required.'
    const duplicate = state.problems.some(
      (item) => item.code.toLowerCase() === input.code.trim().toLowerCase() && item.id !== existing?.id,
    )
    if (duplicate) return `Problem code ${input.code.trim()} already exists.`
    update(
      (draft) => {
        if (existing) {
          const target = draft.problems.find((item) => item.id === existing.id)
          if (target) Object.assign(target, input)
        } else {
          draft.problems.unshift({ ...input, id: newId('prb') })
        }
      },
      {
        module: 'Master Data',
        entity: `Problem Description — ${input.code}`,
        action: existing ? 'Updated' : 'Created',
        detail: `${existing ? 'Updated' : 'Added'} ${input.name}`,
      },
    )
    toast.success(existing ? 'Problem updated' : 'Problem added')
    return null
  }

  function saveTemplate(input: Omit<ProblemTemplate, 'id'>, existing: ProblemTemplate | null) {
    if (!input.name.trim() || !input.area.trim()) return 'Template name and area are required.'
    update(
      (draft) => {
        if (existing) {
          const target = draft.problemTemplates.find((item) => item.id === existing.id)
          if (target) Object.assign(target, input)
        } else {
          draft.problemTemplates.unshift({ ...input, id: newId('pt') })
        }
      },
      {
        module: 'Master Data',
        entity: `Problem Template — ${input.name}`,
        action: existing ? 'Updated' : 'Created',
        detail: `${input.problemIds.length} problems linked to ${input.area}`,
      },
    )
    toast.success(existing ? 'Area template updated' : 'Area template created')
    return null
  }

  function saveLink(input: Omit<AreaLink, 'id'>, existing: AreaLink | null) {
    if (!input.area.trim() || !input.templateId) return 'Area and template are required.'
    update(
      (draft) => {
        if (existing) {
          const target = draft.areaLinks.find((item) => item.id === existing.id)
          if (target) Object.assign(target, input)
        } else {
          draft.areaLinks.unshift({ ...input, id: newId('al') })
        }
      },
      {
        module: 'Master Data',
        entity: `Area Link — ${input.area}`,
        action: existing ? 'Updated' : 'Created',
        detail: `Requesters in ${input.area} now see the linked problem template`,
      },
    )
    toast.success(existing ? 'Area linking updated' : 'Area linked to template')
    return null
  }

  function saveFault(input: Omit<FaultCode, 'id'>, existing: FaultCode | null) {
    if (!input.code.trim() || !input.description.trim()) return 'Fault code and description are required.'
    const duplicate = state.faultCodes.some(
      (item) => item.code.toLowerCase() === input.code.trim().toLowerCase() && item.id !== existing?.id,
    )
    if (duplicate) return `Fault code ${input.code.trim()} already exists.`
    update(
      (draft) => {
        if (existing) {
          const target = draft.faultCodes.find((item) => item.id === existing.id)
          if (target) Object.assign(target, input)
        } else {
          draft.faultCodes.unshift({ ...input, id: newId('fc') })
        }
      },
      {
        module: 'Master Data',
        entity: `Fault Code — ${input.code}`,
        action: existing ? 'Updated' : 'Created',
        detail: input.description,
      },
    )
    toast.success(existing ? 'Fault code updated' : 'Fault code added')
    return null
  }

  function saveFaultTemplate(input: Omit<FaultTemplate, 'id'>, existing: FaultTemplate | null) {
    if (!input.name.trim() || !input.equipmentType.trim()) return 'Template name and equipment type are required.'
    update(
      (draft) => {
        if (existing) {
          const target = draft.faultTemplates.find((item) => item.id === existing.id)
          if (target) Object.assign(target, input)
        } else {
          draft.faultTemplates.unshift({ ...input, id: newId('ft') })
        }
      },
      {
        module: 'Master Data',
        entity: `Fault Template — ${input.name}`,
        action: existing ? 'Updated' : 'Created',
        detail: `${input.codeIds.length} fault codes for ${input.equipmentType}`,
      },
    )
    toast.success(existing ? 'Fault template updated' : 'Fault template created')
    return null
  }

  function saveMapping(input: Omit<AssetMapping, 'id'>, existing: AssetMapping | null) {
    if (!input.assetType.trim() || !input.templateId) return 'Asset type and fault template are required.'
    update(
      (draft) => {
        if (existing) {
          const target = draft.assetMappings.find((item) => item.id === existing.id)
          if (target) Object.assign(target, input)
        } else {
          draft.assetMappings.unshift({ ...input, id: newId('am') })
        }
      },
      {
        module: 'Master Data',
        entity: `Asset Mapping — ${input.assetType}`,
        action: existing ? 'Updated' : 'Created',
        detail: `${input.flag} template · auto-assign ${input.autoAssign ? 'on' : 'off'}`,
      },
    )
    toast.success(existing ? 'Asset mapping updated' : 'Asset mapping created')
    return null
  }

  function toggleMapping(row: AssetMapping, next: boolean) {
    update(
      (draft) => {
        const target = draft.assetMappings.find((item) => item.id === row.id)
        if (target) target.autoAssign = next
      },
      {
        module: 'Master Data',
        entity: `Asset Mapping — ${row.assetType}`,
        action: 'Updated',
        detail: `Auto-assign when new asset registered ${next ? 'enabled' : 'disabled'}`,
      },
    )
    toast.success('Auto-assign preference saved')
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">Master data library</h2>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Controlled lists that drive request forms, work orders, fault capture and reporting.
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={() => setHistoryOpen(true)} className="btn btn-sm">
            <History className="size-3.5" /> Change history
          </button>
        </div>
      </div>

      <Segmented<MainTab>
        value={tab}
        onChange={setTab}
        items={[
          { key: 'core', label: 'Core Lists', count: state.core.length },
          { key: 'problems', label: 'Problem Description Setup', count: state.problems.length },
          { key: 'faults', label: 'Fault Code Setup', count: state.faultCodes.length },
          { key: 'asset-status', label: 'Asset Status', count: assetStatuses.length },
        ]}
      />

      {tab === 'core' ? (
        <div className="grid items-start gap-3 xl:grid-cols-12">
          <Card className="xl:col-span-3">
            <CardHeader title="Lists" sub="Pick a list to maintain." />
            <CardBody className="space-y-1 p-3">
              {CORE_TYPES.map((type) => {
                const Icon = type.icon
                const count = state.core.filter((item) => item.type === type.key).length
                const active = coreType === type.key
                return (
                  <button
                    key={type.key}
                    type="button"
                    onClick={() => {
                      setCoreType(type.key)
                      setCoreSearch('')
                    }}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-[10px] border px-2.5 py-2 text-left transition-colors',
                      active
                        ? 'border-brand/20 bg-brand-soft'
                        : 'border-transparent hover:border-line hover:bg-surface-2',
                    )}
                  >
                    <span
                      className={cn(
                        'grid size-8 shrink-0 place-items-center rounded-lg',
                        active ? 'bg-surface text-brand' : 'bg-surface-3 text-muted',
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          'block text-[12px] font-semibold',
                          active ? 'text-brand' : 'text-ink',
                        )}
                      >
                        {type.label}
                      </span>
                      <span className="block truncate text-[10px] text-muted">{type.blurb}</span>
                    </span>
                    <span className="text-[10px] font-bold text-faint">{count}</span>
                  </button>
                )
              })}
            </CardBody>
          </Card>

          <Card className="xl:col-span-9">
            <CardHeader
              title={`${activeType.label} list`}
              sub={`${coreItems.length} record${coreItems.length === 1 ? '' : 's'} · codes must be unique within this list.`}
              action={
                <button
                  type="button"
                  onClick={() => setCoreDialog({ item: null })}
                  className="btn btn-primary btn-sm"
                >
                  <Plus className="size-3.5" /> Add {activeType.singular}
                </button>
              }
            />
            <div className="flex flex-wrap items-center gap-2 px-5 py-3">
              <SearchBox value={coreSearch} onChange={setCoreSearch} placeholder="Search code or name…" className="w-full max-w-xs" />
              <span className="text-[10.5px] text-faint">
                Priority SLA bands: Emergency 2h · Urgent 1d · Normal 3d · Planned 7d
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Name</th>
                    <th>Context</th>
                    <th>Status</th>
                    <th>Updated</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {coreItems.length === 0 ? (
                    <NoRows colSpan={6}>No {activeType.label.toLowerCase()} records match the filter.</NoRows>
                  ) : (
                    coreItems.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <span className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-ink-2">
                            {item.code}
                          </span>
                        </td>
                        <td>
                          <p className="font-semibold text-ink">{item.name}</p>
                          {item.description ? (
                            <p className="mt-0.5 max-w-[340px] truncate text-[10.5px] text-muted">
                              {item.description}
                            </p>
                          ) : null}
                        </td>
                        <td className="text-[11px]">
                          {coreType === 'priority' ? (
                            <Pill tone={item.slaHours && item.slaHours <= 24 ? 'danger' : 'info'} plain>
                              {item.slaHours}h SLA
                            </Pill>
                          ) : coreType === 'location' ? (
                            <span>
                              {item.kind} <span className="text-faint">· {item.site}</span>
                            </span>
                          ) : coreType === 'site' ? (
                            <span className="text-faint">{item.description || 'Operating site'}</span>
                          ) : item.site ? (
                            <span className="text-muted">{item.site}</span>
                          ) : (
                            <span className="text-faint">Global</span>
                          )}
                        </td>
                        <td>
                          <StatusPill status={item.status} />
                        </td>
                        <td className="whitespace-nowrap text-[10.5px] text-faint">{formatDate(item.updatedAt)}</td>
                        <td>
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setCoreDialog({ item })}
                              className="icon-btn icon-btn--sm"
                              aria-label={`Edit ${item.name}`}
                            >
                              <Pencil className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setCoreDelete(item)}
                              className="icon-btn icon-btn--sm hover:border-danger/30 hover:bg-danger-soft hover:text-danger"
                              aria-label={`Delete ${item.name}`}
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center gap-2 border-t border-line px-4 py-3 text-[10.5px] text-muted">
              <Layers className="size-3.5 text-faint" />
              Changes are recorded in the configuration change history and QA audit trail.
            </div>
          </Card>
        </div>
      ) : null}

      {tab === 'problems' ? (
        <div className="space-y-3">
          <Segmented<ProblemTab>
            value={problemTab}
            onChange={setProblemTab}
            items={[
              { key: 'problems', label: 'Problem Description List', count: state.problems.length },
              { key: 'templates', label: 'Area templates', count: state.problemTemplates.length },
              { key: 'links', label: 'Area linking', count: state.areaLinks.length },
            ]}
          />

          {problemTab === 'problems' ? (
            <Card>
              <CardHeader
                title="Problem Description Master List"
                sub="The problem statements a requester can choose on the work request form."
                action={
                  <button type="button" onClick={() => setProblemDialog({ item: null })} className="btn btn-primary btn-sm">
                    <Plus className="size-3.5" /> Add problem
                  </button>
                }
              />
              <div className="px-5 py-3">
                <SearchBox value={problemSearch} onChange={setProblemSearch} placeholder="Search problem code, name or category…" className="max-w-sm" />
              </div>
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Problem</th>
                      <th>Category</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {problems.length === 0 ? (
                      <NoRows colSpan={5}>No problem descriptions match the search.</NoRows>
                    ) : (
                      problems.map((problem) => (
                        <tr key={problem.id}>
                          <td>
                            <span className="font-mono text-[10.5px] font-semibold">{problem.code}</span>
                          </td>
                          <td>
                            <p className="font-semibold text-ink">{problem.name}</p>
                            <p className="mt-0.5 max-w-[460px] truncate text-[10.5px] text-muted">{problem.description}</p>
                          </td>
                          <td>
                            <Pill tone="neutral">{problem.category}</Pill>
                          </td>
                          <td>
                            <StatusPill status={problem.status} />
                          </td>
                          <td>
                            <div className="flex items-center justify-end gap-1">
                              <button type="button" onClick={() => setProblemDialog({ item: problem })} className="icon-btn icon-btn--sm" aria-label="Edit problem">
                                <Pencil className="size-3.5" />
                              </button>
                              <button type="button" onClick={() => setProblemDelete(problem)} className="icon-btn icon-btn--sm hover:border-danger/30 hover:bg-danger-soft hover:text-danger" aria-label="Delete problem">
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : null}

          {problemTab === 'templates' ? (
            <Card>
              <CardHeader
                title="Area problem templates"
                sub="Curated problem sets requesters see for a specific area, such as Oven Problem or Leach Tank Problem."
                action={
                  <button type="button" onClick={() => setTemplateDialog({ item: null })} className="btn btn-primary btn-sm">
                    <Plus className="size-3.5" /> New template
                  </button>
                }
              />
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Template name</th>
                      <th>Area</th>
                      <th>Problems</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.problemTemplates.map((template) => {
                      const linked = state.problems.filter((problem) => template.problemIds.includes(problem.id))
                      return (
                        <tr key={template.id}>
                          <td>
                            <p className="font-semibold text-ink">{template.name}</p>
                            <p className="mt-0.5 text-[10.5px] text-faint">Template ID {template.id.toUpperCase()}</p>
                          </td>
                          <td>
                            <Pill tone="info" plain>
                              {template.area}
                            </Pill>
                          </td>
                          <td>
                            <div className="flex flex-wrap gap-1">
                              {linked.slice(0, 3).map((problem) => (
                                <span key={problem.id} className="tag">
                                  {problem.name}
                                </span>
                              ))}
                              {linked.length > 3 ? <span className="tag">+{linked.length - 3} more</span> : null}
                            </div>
                          </td>
                          <td>
                            <StatusPill status={template.status} />
                          </td>
                          <td>
                            <div className="flex items-center justify-end gap-1">
                              <button type="button" onClick={() => setTemplateDialog({ item: template })} className="icon-btn icon-btn--sm" aria-label="Edit template">
                                <Pencil className="size-3.5" />
                              </button>
                              <button type="button" onClick={() => setTemplateDelete(template)} className="icon-btn icon-btn--sm hover:border-danger/30 hover:bg-danger-soft hover:text-danger" aria-label="Delete template">
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : null}

          {problemTab === 'links' ? (
            <div className="grid items-start gap-3 xl:grid-cols-12">
              <Card className="xl:col-span-8">
                <CardHeader
                  title="Area linking"
                  sub="Map each area to a template so a requester only sees relevant problems."
                  action={
                    <button type="button" onClick={() => setLinkDialog({ item: null })} className="btn btn-primary btn-sm">
                      <Plus className="size-3.5" /> Link area
                    </button>
                  }
                />
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Area</th>
                        <th>Problem template</th>
                        <th>Status</th>
                        <th className="text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.areaLinks.map((link) => {
                        const template = state.problemTemplates.find((item) => item.id === link.templateId)
                        return (
                          <tr key={link.id} onClick={() => setPreviewLinkId(link.id)}>
                            <td>
                              <p className="font-semibold text-ink">{link.area}</p>
                              <p className="mt-0.5 text-[10.5px] text-faint">Click the row to preview</p>
                            </td>
                            <td>
                              <Pill tone="brand" plain>
                                {template?.name ?? 'Unmapped'}
                              </Pill>
                            </td>
                            <td>
                              <StatusPill status={link.status} />
                            </td>
                            <td>
                              <div className="flex items-center justify-end gap-1">
                                <button type="button" onClick={() => setLinkDialog({ item: link })} className="icon-btn icon-btn--sm" aria-label="Edit link">
                                  <Pencil className="size-3.5" />
                                </button>
                                <button type="button" onClick={() => setLinkDelete(link)} className="icon-btn icon-btn--sm hover:border-danger/30 hover:bg-danger-soft hover:text-danger" aria-label="Delete link">
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>

              <Card className="xl:col-span-4">
                <CardHeader title="Requester preview" sub="Exactly what the production user sees after selecting the area." />
                <CardBody className="space-y-3">
              {coreType === 'location' ? (
                <div className="flex flex-wrap gap-1.5 border-b border-line pb-2">
                  {(['All', ...LOCATION_KINDS] as const).map((kindOption) => (
                    <button
                      key={kindOption}
                      type="button"
                      onClick={() => setLocationKindTab(kindOption)}
                      className={cn(
                        'rounded-lg px-2.5 py-1 text-[11.5px] font-semibold transition-colors',
                        locationKindTab === kindOption
                          ? 'bg-brand text-white'
                          : 'bg-surface-2 text-muted hover:text-ink',
                      )}
                    >
                      {kindOption === 'All' ? 'All Locations' : `${kindOption}s`}
                    </button>
                  ))}
                </div>
              ) : null}
                  <Field label="Area">
                    <select value={previewLinkId} onChange={(event) => setPreviewLinkId(event.target.value)} className="input">
                      {state.areaLinks.map((link) => (
                        <option key={link.id} value={link.id}>
                          {link.area}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <div className="rounded-[12px] border border-line bg-surface-2 p-3">
                    <div className="flex items-center gap-2">
                      <span className="grid size-8 place-items-center rounded-lg bg-brand-soft text-brand">
                        <ClipboardList className="size-4" />
                      </span>
                      <div>
                        <p className="text-[12px] font-bold text-ink">{previewTemplate?.name ?? 'No template linked'}</p>
                        <p className="text-[10px] text-muted">
                          {previewProblems.length} problem option{previewProblems.length === 1 ? '' : 's'}
                        </p>
                      </div>
                    </div>
                    <ul className="mt-3 space-y-1.5">
                      {previewProblems.length === 0 ? (
                        <li className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-[11px] text-faint">
                          No problems linked to this area yet.
                        </li>
                      ) : (
                        previewProblems.map((problem) => (
                          <li key={problem.id} className="flex items-start gap-2 rounded-lg border border-line bg-surface px-2.5 py-2">
                            <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-line text-[8px] text-faint">
                              ○
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[11.5px] font-semibold text-ink">{problem.name}</span>
                              <span className="block truncate text-[10px] text-muted">{problem.category}</span>
                            </span>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                  <p className="flex items-start gap-1.5 text-[10.5px] leading-relaxed text-muted">
                    <CircleAlert className="mt-0.5 size-3 shrink-0" />
                    Only active links with active problems are shown to requesters. Inactive records stay available for
                    historical work orders.
                  </p>
                </CardBody>
              </Card>
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === 'faults' ? (
        <div className="space-y-3">
          <Segmented<FaultTab>
            value={faultTab}
            onChange={setFaultTab}
            items={[
              { key: 'codes', label: 'Fault code master', count: state.faultCodes.length },
              { key: 'templates', label: 'Fault templates', count: state.faultTemplates.length },
              { key: 'mapping', label: 'Asset mapping', count: state.assetMappings.length },
            ]}
          />

          {faultTab === 'codes' ? (
            <Card>
              <CardHeader
                title="Fault code master list"
                sub="Standard fault codes and descriptions used during corrective execution."
                action={
                  <button type="button" onClick={() => setFaultDialog({ item: null })} className="btn btn-primary btn-sm">
                    <Plus className="size-3.5" /> Add fault code
                  </button>
                }
              />
              <div className="px-5 py-3">
                <SearchBox value={faultSearch} onChange={setFaultSearch} placeholder="Search code, description or category…" className="max-w-sm" />
              </div>
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Fault code</th>
                      <th>Description</th>
                      <th>Category</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {faultCodes.length === 0 ? (
                      <NoRows colSpan={5}>No fault codes match the search.</NoRows>
                    ) : (
                      faultCodes.map((code) => (
                        <tr key={code.id}>
                          <td>
                            <span className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-ink-2">
                              {code.code}
                            </span>
                          </td>
                          <td className="font-medium text-ink">{code.description}</td>
                          <td>
                            <Pill tone="neutral">{code.category}</Pill>
                          </td>
                          <td>
                            <StatusPill status={code.status} />
                          </td>
                          <td>
                            <div className="flex items-center justify-end gap-1">
                              <button type="button" onClick={() => setFaultDialog({ item: code })} className="icon-btn icon-btn--sm" aria-label="Edit fault code">
                                <Pencil className="size-3.5" />
                              </button>
                              <button type="button" onClick={() => setFaultDelete(code)} className="icon-btn icon-btn--sm hover:border-danger/30 hover:bg-danger-soft hover:text-danger" aria-label="Delete fault code">
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : null}

          {faultTab === 'templates' ? (
            <Card>
              <CardHeader
                title="Fault templates by equipment type"
                sub="Reusable fault sets for line gas burners, induction motors, centrifugal pumps, metering pumps and gearboxes."
                action={
                  <button type="button" onClick={() => setFaultTemplateDialog({ item: null })} className="btn btn-primary btn-sm">
                    <Plus className="size-3.5" /> New fault template
                  </button>
                }
              />
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Equipment type</th>
                      <th>Template</th>
                      <th>Fault codes</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...state.faultTemplates]
                      .sort((a, b) => a.equipmentType.localeCompare(b.equipmentType))
                      .map((template) => {
                        const linked = state.faultCodes.filter((code) => template.codeIds.includes(code.id))
                        return (
                          <tr key={template.id}>
                            <td>
                              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                                <Wrench className="size-3.5 text-faint" /> {template.equipmentType}
                              </span>
                            </td>
                            <td>
                              <p className="font-semibold text-ink">{template.name}</p>
                              <p className="mt-0.5 text-[10.5px] text-faint">Template ID {template.id.toUpperCase()}</p>
                            </td>
                            <td>
                              <div className="flex flex-wrap gap-1">
                                {linked.slice(0, 3).map((code) => (
                                  <span key={code.id} className="tag font-mono">
                                    {code.code}
                                  </span>
                                ))}
                                {linked.length > 3 ? <span className="tag">+{linked.length - 3}</span> : null}
                              </div>
                            </td>
                            <td>
                              <StatusPill status={template.status} />
                            </td>
                            <td>
                              <div className="flex items-center justify-end gap-1">
                                <button type="button" onClick={() => setFaultTemplateDialog({ item: template })} className="icon-btn icon-btn--sm" aria-label="Edit fault template">
                                  <Pencil className="size-3.5" />
                                </button>
                                <button type="button" onClick={() => setFaultTemplateDelete(template)} className="icon-btn icon-btn--sm hover:border-danger/30 hover:bg-danger-soft hover:text-danger" aria-label="Delete fault template">
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : null}

          {faultTab === 'mapping' ? (
            <Card>
              <CardHeader
                title="Asset–template mapping"
                sub="Decide which fault template follows an asset type, and whether it is fixed or transferable."
                action={
                  <button type="button" onClick={() => setMappingDialog({ item: null })} className="btn btn-primary btn-sm">
                    <Plus className="size-3.5" /> Add mapping
                  </button>
                }
              />
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Asset type</th>
                      <th>Fault template</th>
                      <th>Flag</th>
                      <th>Auto-assign on registration</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.assetMappings.map((mapping) => {
                      const template = state.faultTemplates.find((item) => item.id === mapping.templateId)
                      return (
                        <tr key={mapping.id}>
                          <td className="font-semibold text-ink">{mapping.assetType}</td>
                          <td>{template?.name ?? 'Unmapped'}</td>
                          <td>
                            <Pill tone={mapping.flag === 'Fixed' ? 'info' : 'warning'}>{mapping.flag}</Pill>
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <Toggle
                                checked={mapping.autoAssign}
                                onChange={(next) => toggleMapping(mapping, next)}
                                label={`Auto-assign ${mapping.assetType}`}
                                size="sm"
                              />
                              <span className="text-[10.5px] text-muted">
                                {mapping.autoAssign ? 'On' : 'Off'}
                              </span>
                            </div>
                          </td>
                          <td>
                            <StatusPill status={mapping.status} />
                          </td>
                          <td>
                            <div className="flex items-center justify-end gap-1">
                              <button type="button" onClick={() => setMappingDialog({ item: mapping })} className="icon-btn icon-btn--sm" aria-label="Edit mapping">
                                <Pencil className="size-3.5" />
                              </button>
                              <button type="button" onClick={() => setMappingDelete(mapping)} className="icon-btn icon-btn--sm hover:border-danger/30 hover:bg-danger-soft hover:text-danger" aria-label="Delete mapping">
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div className="flex items-start gap-2 border-t border-line px-4 py-3 text-[10.5px] text-muted">
                <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" />
                Fixed templates stay with the asset when it is transferred. Transferable templates follow the destination
                area. Auto-assign applies when a new asset record is registered.
              </div>
            </Card>
          ) : null}
        </div>
      ) : null}

      {tab === 'asset-status' ? (
        <Card>
          <CardHeader
            title="Asset Status Master List"
            sub="Statuses available to operations and filters. Renaming updates every asset currently using it."
            action={
              <button
                type="button"
                onClick={() => setStatusDialog({ item: null })}
                className="btn btn-primary btn-sm"
              >
                <Plus className="size-3.5" /> Add status
              </button>
            }
          />
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Assets using it</th>
                  <th>Available</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {assetStatuses.map((status) => {
                  const usage = assets.filter((a) => a.status === status.name).length
                  return (
                    <tr key={status.id}>
                      <td className="font-semibold text-ink">{status.name}</td>
                      <td>{usage}</td>
                      <td>
                        <Toggle
                          checked={status.active}
                          onChange={() => {
                            toggleAssetStatusActive(status.id)
                            update(
                              () => {},
                              {
                                module: 'Master Data',
                                entity: `Asset Status — ${status.name}`,
                                action: status.active ? 'Deactivated' : 'Activated',
                                detail: status.active
                                  ? 'Hidden from new status selections'
                                  : 'Available for new status selections',
                              },
                            )
                            toast.success(
                              `${status.name} ${status.active ? 'deactivated' : 'activated'}`,
                            )
                          }}
                          label={status.active ? 'Available' : 'Hidden'}
                        />
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setStatusDialog({ item: status })}
                            className="icon-btn icon-btn--sm"
                            aria-label="Edit asset status"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-start gap-2 border-t border-line px-4 py-3 text-[10.5px] text-muted">
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" />
            Deactivated statuses remain on existing assets but are not offered in operation listings.
          </div>
        </Card>
      ) : null}

      {/* Dialogs */}
      {statusDialog ? (
        <AssetStatusDialog
          item={statusDialog.item}
          onClose={() => setStatusDialog(null)}
          onSave={(name) => {
            const trimmed = name.trim()
            if (!trimmed) return 'Enter a status name.'
            const duplicate = assetStatuses.some(
              (s) =>
                s.id !== statusDialog.item?.id &&
                s.name.toLowerCase() === trimmed.toLowerCase(),
            )
            if (duplicate) return `"${trimmed}" already exists.`
            if (statusDialog.item) {
              renameAssetStatus(statusDialog.item.id, trimmed)
              update(
                () => {},
                {
                  module: 'Master Data',
                  entity: `Asset Status — ${trimmed}`,
                  action: 'Edited',
                  detail: `Renamed from ${statusDialog.item.name}`,
                },
              )
              toast.success('Asset status updated')
            } else {
              addAssetStatus(trimmed)
              update(
                () => {},
                {
                  module: 'Master Data',
                  entity: `Asset Status — ${trimmed}`,
                  action: 'Created',
                  detail: 'Asset status added',
                },
              )
              toast.success('Asset status added')
            }
            setStatusDialog(null)
            return null
          }}
        />
      ) : null}

      {coreDialog ? (
        <CoreDialog
          type={coreType}
          label={activeType.label}
          item={coreDialog.item}
          onClose={() => setCoreDialog(null)}
          onSave={(input) => {
            const error = saveCore(coreType, input, coreDialog.item)
            if (!error) setCoreDialog(null)
            return error
          }}
        />
      ) : null}

      {coreDelete ? (
        <ConfirmDialog
          title={`Delete ${activeType.singular}?`}
          message={
            <>
              <b className="text-ink-2">
                {coreDelete.code} — {coreDelete.name}
              </b>{' '}
              will be removed from the {activeType.label.toLowerCase()} list. Existing records that reference it are not
              deleted.
            </>
          }
          confirmLabel="Delete record"
          onCancel={() => setCoreDelete(null)}
          onConfirm={() => deleteCore(coreDelete)}
        />
      ) : null}

      {problemDialog ? (
        <ProblemDialog
          item={problemDialog.item}
          onClose={() => setProblemDialog(null)}
          onSave={(input) => {
            const error = saveProblem(input, problemDialog.item)
            if (!error) setProblemDialog(null)
            return error
          }}
        />
      ) : null}

      {problemDelete ? (
        <ConfirmDialog
          title="Delete problem description?"
          message={
            <>
              <b className="text-ink-2">{problemDelete.name}</b> will be removed. Area templates referencing it keep the
              remaining problems.
            </>
          }
          confirmLabel="Delete problem"
          onCancel={() => setProblemDelete(null)}
          onConfirm={() => {
            update(
              (draft) => {
                draft.problems = draft.problems.filter((item) => item.id !== problemDelete.id)
                draft.problemTemplates = draft.problemTemplates.map((template) => ({
                  ...template,
                  problemIds: template.problemIds.filter((id) => id !== problemDelete.id),
                }))
              },
              {
                module: 'Master Data',
                entity: `Problem Description — ${problemDelete.code}`,
                action: 'Deactivated',
                detail: `Removed ${problemDelete.name}`,
              },
            )
            toast.success('Problem removed')
            setProblemDelete(null)
          }}
        />
      ) : null}

      {templateDialog ? (
        <ProblemTemplateDialog
          item={templateDialog.item}
          problems={state.problems}
          onClose={() => setTemplateDialog(null)}
          onSave={(input) => {
            const error = saveTemplate(input, templateDialog.item)
            if (!error) setTemplateDialog(null)
            return error
          }}
        />
      ) : null}

      {templateDelete ? (
        <ConfirmDialog
          title="Delete area template?"
          message={
            <>
              <b className="text-ink-2">{templateDelete.name}</b> will be removed. Areas linked to it will have no problem
              template until relinked.
            </>
          }
          confirmLabel="Delete template"
          onCancel={() => setTemplateDelete(null)}
          onConfirm={() => {
            update(
              (draft) => {
                draft.problemTemplates = draft.problemTemplates.filter((item) => item.id !== templateDelete.id)
                draft.areaLinks = draft.areaLinks.filter((link) => link.templateId !== templateDelete.id)
              },
              {
                module: 'Master Data',
                entity: `Problem Template — ${templateDelete.name}`,
                action: 'Deactivated',
                detail: 'Template and linked areas removed',
              },
            )
            toast.success('Template removed')
            setTemplateDelete(null)
          }}
        />
      ) : null}

      {linkDialog ? (
        <AreaLinkDialog
          item={linkDialog.item}
          templates={state.problemTemplates}
          onClose={() => setLinkDialog(null)}
          onSave={(input) => {
            const error = saveLink(input, linkDialog.item)
            if (!error) setLinkDialog(null)
            return error
          }}
        />
      ) : null}

      {linkDelete ? (
        <ConfirmDialog
          title="Remove area link?"
          message={
            <>
              <b className="text-ink-2">{linkDelete.area}</b> will no longer show a curated problem template to
              requesters.
            </>
          }
          confirmLabel="Remove link"
          onCancel={() => setLinkDelete(null)}
          onConfirm={() => {
            update(
              (draft) => {
                draft.areaLinks = draft.areaLinks.filter((item) => item.id !== linkDelete.id)
              },
              {
                module: 'Master Data',
                entity: `Area Link — ${linkDelete.area}`,
                action: 'Deactivated',
                detail: 'Area link removed',
              },
            )
            toast.success('Area link removed')
            setLinkDelete(null)
          }}
        />
      ) : null}

      {faultDialog ? (
        <FaultCodeDialog
          item={faultDialog.item}
          onClose={() => setFaultDialog(null)}
          onSave={(input) => {
            const error = saveFault(input, faultDialog.item)
            if (!error) setFaultDialog(null)
            return error
          }}
        />
      ) : null}

      {faultDelete ? (
        <ConfirmDialog
          title="Delete fault code?"
          message={
            <>
              <b className="text-ink-2">{faultDelete.code}</b> — {faultDelete.description} will be removed from fault
              templates.
            </>
          }
          confirmLabel="Delete fault code"
          onCancel={() => setFaultDelete(null)}
          onConfirm={() => {
            update(
              (draft) => {
                draft.faultCodes = draft.faultCodes.filter((item) => item.id !== faultDelete.id)
                draft.faultTemplates = draft.faultTemplates.map((template) => ({
                  ...template,
                  codeIds: template.codeIds.filter((id) => id !== faultDelete.id),
                }))
              },
              {
                module: 'Master Data',
                entity: `Fault Code — ${faultDelete.code}`,
                action: 'Deactivated',
                detail: faultDelete.description,
              },
            )
            toast.success('Fault code removed')
            setFaultDelete(null)
          }}
        />
      ) : null}

      {faultTemplateDialog ? (
        <FaultTemplateDialog
          item={faultTemplateDialog.item}
          codes={state.faultCodes}
          onClose={() => setFaultTemplateDialog(null)}
          onSave={(input) => {
            const error = saveFaultTemplate(input, faultTemplateDialog.item)
            if (!error) setFaultTemplateDialog(null)
            return error
          }}
        />
      ) : null}

      {faultTemplateDelete ? (
        <ConfirmDialog
          title="Delete fault template?"
          message={
            <>
              <b className="text-ink-2">{faultTemplateDelete.name}</b> will be removed. Asset mappings using it become
              unmapped.
            </>
          }
          confirmLabel="Delete template"
          onCancel={() => setFaultTemplateDelete(null)}
          onConfirm={() => {
            update(
              (draft) => {
                draft.faultTemplates = draft.faultTemplates.filter((item) => item.id !== faultTemplateDelete.id)
                draft.assetMappings = draft.assetMappings.filter((item) => item.templateId !== faultTemplateDelete.id)
              },
              {
                module: 'Master Data',
                entity: `Fault Template — ${faultTemplateDelete.name}`,
                action: 'Deactivated',
                detail: 'Template and asset mappings removed',
              },
            )
            toast.success('Fault template removed')
            setFaultTemplateDelete(null)
          }}
        />
      ) : null}

      {mappingDialog ? (
        <AssetMappingDialog
          item={mappingDialog.item}
          templates={state.faultTemplates}
          onClose={() => setMappingDialog(null)}
          onSave={(input) => {
            const error = saveMapping(input, mappingDialog.item)
            if (!error) setMappingDialog(null)
            return error
          }}
        />
      ) : null}

      {mappingDelete ? (
        <ConfirmDialog
          title="Delete asset mapping?"
          message={
            <>
              <b className="text-ink-2">{mappingDelete.assetType}</b> will no longer inherit a fault template on
              registration.
            </>
          }
          confirmLabel="Delete mapping"
          onCancel={() => setMappingDelete(null)}
          onConfirm={() => {
            update(
              (draft) => {
                draft.assetMappings = draft.assetMappings.filter((item) => item.id !== mappingDelete.id)
              },
              {
                module: 'Master Data',
                entity: `Asset Mapping — ${mappingDelete.assetType}`,
                action: 'Deactivated',
                detail: 'Asset mapping removed',
              },
            )
            toast.success('Asset mapping removed')
            setMappingDelete(null)
          }}
        />
      ) : null}

      {historyOpen ? (
        <Drawer
          title="Configuration change history"
          sub="Master data edits in this workspace, newest first."
          onClose={() => setHistoryOpen(false)}
        >
          <ChangeTimeline changes={state.changes.filter((change) => change.module === 'Master Data')} />
        </Drawer>
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ dialogs */

function CoreDialog({
  type,
  label,
  item,
  onClose,
  onSave,
}: {
  type: CoreType
  label: string
  item: CoreItem | null
  onClose: () => void
  onSave: (input: CoreInput) => string | null
}) {
  const [code, setCode] = useState(item?.code ?? '')
  const [name, setName] = useState(item?.name ?? '')
  const [description, setDescription] = useState(item?.description ?? '')
  const [site, setSite] = useState(item?.site ?? siteOptions[0])
  const { locations } = useLocationStore()
  const [kind, setKind] = useState(item?.kind ?? 'Area')
  const [parentLocationId, setParentLocationId] = useState('')
  const validParents = useMemo(
    () =>
      locations.filter(
        (loc) => loc.status === 'Active' && isValidParentForLevel(kind as LocationLevel, loc),
      ),
    [locations, kind],
  )
  const [slaHours, setSlaHours] = useState(item?.slaHours ?? 24)
  const [status, setStatus] = useState<RecordStatus>(item?.status ?? 'active')
  const [error, setError] = useState<string | null>(null)

  return (
    <Modal
      title={item ? `Edit ${label.toLowerCase()}` : `Add ${label.toLowerCase()}`}
      sub="Codes must be unique within this list. Changes are written to the audit trail."
      icon={type === 'location' ? <MapPin className="size-4" /> : <Layers className="size-4" />}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const message = onSave({ code, name, description, site, kind, slaHours, status })
              if (message) setError(message)
            }}
            className="btn btn-primary"
          >
            <Check className="size-4" /> {item ? 'Save changes' : 'Add record'}
          </button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
        <Field label="Code" htmlFor="core-code">
          <input id="core-code" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} className="input font-mono uppercase" placeholder="CODE" maxLength={20} />
        </Field>
        <Field label="Name" htmlFor="core-name">
          <input id="core-name" value={name} onChange={(event) => setName(event.target.value)} className="input" placeholder={`${label} name`} maxLength={80} />
        </Field>
      </div>

      <Field label="Description" className="mt-3" htmlFor="core-description">
        <input id="core-description" value={description} onChange={(event) => setDescription(event.target.value)} className="input" placeholder="Short description" maxLength={160} />
      </Field>

      {type === 'site' || type === 'plant' || type === 'location' ? (
        <Field label="Site" className="mt-3" htmlFor="core-site">
          <select id="core-site" value={site} onChange={(event) => setSite(event.target.value)} className="input">
            {siteOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
      ) : null}

      {type === 'location' ? (
        <>
          <Field label="Location type" className="mt-3" htmlFor="core-kind">
            <select
              id="core-kind"
              value={kind}
              onChange={(event) => {
                setKind(event.target.value)
                setParentLocationId('')
              }}
              className="input"
            >
              {LOCATION_KINDS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Parent location (auto-syncs to Location / Area module)" className="mt-3" htmlFor="core-parent">
            <select
              id="core-parent"
              value={parentLocationId || validParents[0]?.id || ''}
              onChange={(event) => setParentLocationId(event.target.value)}
              className="input"
            >
              {validParents.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.level}] {p.locationCode} · {p.name}
                </option>
              ))}
            </select>
          </Field>
        </>
      ) : null}

      {type === 'priority' ? (
        <Field
          label="SLA target (hours)"
          hint="Emergency 2h · Urgent 24h · Normal 72h · Planned 168h"
          className="mt-3"
          htmlFor="core-sla"
        >
          <input
            id="core-sla"
            type="number"
            min={1}
            max={720}
            value={slaHours}
            onChange={(event) => setSlaHours(Number(event.target.value))}
            className="input"
          />
        </Field>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-[10px] border border-line bg-surface-2 px-3 py-2.5">
        <div>
          <p className="text-[11.5px] font-semibold text-ink">Status</p>
          <p className="text-[10px] text-muted">Inactive records are hidden from new forms.</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Toggle checked={status === 'active'} onChange={(next) => setStatus(next ? 'active' : 'inactive')} label="Active status" />
          <span className="text-[11px] font-semibold text-muted">{status === 'active' ? 'Active' : 'Inactive'}</span>
        </div>
      </div>

      {error ? <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p> : null}
    </Modal>
  )
}

function ProblemDialog({
  item,
  onClose,
  onSave,
}: {
  item: ProblemItem | null
  onClose: () => void
  onSave: (input: Omit<ProblemItem, 'id'>) => string | null
}) {
  const [code, setCode] = useState(item?.code ?? '')
  const [name, setName] = useState(item?.name ?? '')
  const [description, setDescription] = useState(item?.description ?? '')
  const [category, setCategory] = useState(item?.category ?? PROBLEM_CATEGORIES[0])
  const [status, setStatus] = useState<RecordStatus>(item?.status ?? 'active')
  const [error, setError] = useState<string | null>(null)

  return (
    <Modal
      title={item ? 'Edit problem description' : 'Add problem description'}
      sub="This wording appears directly on the requester form."
      icon={<ClipboardList className="size-4" />}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const message = onSave({ code, name, description, category, status })
              if (message) setError(message)
            }}
          >
            <Check className="size-4" /> {item ? 'Save changes' : 'Add problem'}
          </button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
        <Field label="Problem code" htmlFor="problem-code">
          <input id="problem-code" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} className="input font-mono uppercase" placeholder="PRB-015" />
        </Field>
        <Field label="Problem name" htmlFor="problem-name">
          <input id="problem-name" value={name} onChange={(event) => setName(event.target.value)} className="input" placeholder="e.g. Abrasive wear on drive chain" />
        </Field>
      </div>
      <Field label="Description" className="mt-3" htmlFor="problem-description">
        <textarea id="problem-description" value={description} onChange={(event) => setDescription(event.target.value)} className="input h-[76px] resize-none py-2" maxLength={240} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Category" className="mt-3" htmlFor="problem-category">
          <select id="problem-category" value={category} onChange={(event) => setCategory(event.target.value)} className="input">
            {PROBLEM_CATEGORIES.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </Field>
        <Field label="Status" className="mt-3" htmlFor="problem-status">
          <select id="problem-status" value={status} onChange={(event) => setStatus(event.target.value as RecordStatus)} className="input">
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </Field>
      </div>
      {error ? <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p> : null}
    </Modal>
  )
}

function ProblemTemplateDialog({
  item,
  problems,
  onClose,
  onSave,
}: {
  item: ProblemTemplate | null
  problems: ProblemItem[]
  onClose: () => void
  onSave: (input: Omit<ProblemTemplate, 'id'>) => string | null
}) {
  const [name, setName] = useState(item?.name ?? '')
  const [area, setArea] = useState(item?.area ?? '')
  const [selected, setSelected] = useState<string[]>(item?.problemIds ?? [])
  const [status, setStatus] = useState<RecordStatus>(item?.status ?? 'active')
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)

  const filtered = problems.filter(
    (problem) =>
      !search.trim() ||
      problem.name.toLowerCase().includes(search.toLowerCase()) ||
      problem.code.toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <Modal
      title={item ? 'Edit area template' : 'New area template'}
      sub="Pick the problem statements that should appear for this area."
      icon={<ClipboardList className="size-4" />}
      onClose={onClose}
      wide
      footer={
        <>
          <span className="mr-auto text-[10.5px] text-muted">{selected.length} problem(s) selected</span>
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const message = onSave({ name, area, problemIds: selected, status })
              if (message) setError(message)
            }}
          >
            <Check className="size-4" /> {item ? 'Save template' : 'Create template'}
          </button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Template name" htmlFor="template-name">
          <input id="template-name" value={name} onChange={(event) => setName(event.target.value)} className="input" placeholder="e.g. Oven Problem" />
        </Field>
        <Field label="Area" htmlFor="template-area">
          <input id="template-area" value={area} onChange={(event) => setArea(event.target.value)} className="input" placeholder="e.g. Dipping Ovens" />
        </Field>
      </div>
      <div className="mt-3">
        <div className="flex items-center justify-between gap-2">
          <p className="label mb-0">Problem options</p>
          <button type="button" className="text-[10.5px] font-semibold text-brand hover:underline" onClick={() => setSelected(filtered.map((problem) => problem.id))}>
            Select all visible
          </button>
        </div>
        <div className="mt-2 flex gap-2">
          <div className="relative flex-1">
            <Search className="input-icon size-4" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Filter problems…" className="input h-[36px] pl-9" />
          </div>
          <select value={status} onChange={(event) => setStatus(event.target.value as RecordStatus)} className="input h-[36px] w-[120px]">
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <div className="mt-2 grid max-h-[270px] gap-1 overflow-y-auto rounded-[10px] border border-line p-2 sm:grid-cols-2">
          {filtered.map((problem) => {
            const checked = selected.includes(problem.id)
            return (
              <label key={problem.id} className={cn('flex cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-2 transition-colors', checked ? 'border-brand/30 bg-brand-soft/60' : 'border-transparent hover:bg-surface-2')}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => setSelected((current) => (checked ? current.filter((id) => id !== problem.id) : [...current, problem.id]))}
                  className="mt-0.5 size-3.5 accent-[var(--brand)]"
                />
                <span className="min-w-0">
                  <span className="block truncate text-[11.5px] font-semibold text-ink">{problem.name}</span>
                  <span className="block text-[9.5px] text-muted">{problem.code} · {problem.category}</span>
                </span>
              </label>
            )
          })}
        </div>
      </div>
      {error ? <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p> : null}
    </Modal>
  )
}

function AreaLinkDialog({
  item,
  templates,
  onClose,
  onSave,
}: {
  item: AreaLink | null
  templates: ProblemTemplate[]
  onClose: () => void
  onSave: (input: Omit<AreaLink, 'id'>) => string | null
}) {
  const [area, setArea] = useState(item?.area ?? '')
  const [templateId, setTemplateId] = useState(item?.templateId ?? templates[0]?.id ?? '')
  const [status, setStatus] = useState<RecordStatus>(item?.status ?? 'active')
  const [error, setError] = useState<string | null>(null)

  return (
    <Modal
      title={item ? 'Edit area link' : 'Link area to template'}
      sub="Requesters selecting this area will only see the linked template's problems."
      icon={<ArrowRight className="size-4" />}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const message = onSave({ area, templateId, status })
              if (message) setError(message)
            }}
          >
            <Check className="size-4" /> {item ? 'Save link' : 'Create link'}
          </button>
        </>
      }
    >
      <Field label="Area" htmlFor="link-area">
        <input id="link-area" value={area} onChange={(event) => setArea(event.target.value)} className="input" placeholder="e.g. Latex Preparation" />
      </Field>
      <Field label="Problem template" className="mt-3" htmlFor="link-template">
        <select id="link-template" value={templateId} onChange={(event) => setTemplateId(event.target.value)} className="input">
          {templates.map((template) => (
            <option key={template.id} value={template.id}>
              {template.name} · {template.area}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Status" className="mt-3" htmlFor="link-status">
        <select id="link-status" value={status} onChange={(event) => setStatus(event.target.value as RecordStatus)} className="input">
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </Field>
      {error ? <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p> : null}
    </Modal>
  )
}

function FaultCodeDialog({
  item,
  onClose,
  onSave,
}: {
  item: FaultCode | null
  onClose: () => void
  onSave: (input: Omit<FaultCode, 'id'>) => string | null
}) {
  const [code, setCode] = useState(item?.code ?? '')
  const [description, setDescription] = useState(item?.description ?? '')
  const [category, setCategory] = useState(item?.category ?? FAULT_CATEGORIES[0])
  const [status, setStatus] = useState<RecordStatus>(item?.status ?? 'active')
  const [error, setError] = useState<string | null>(null)

  return (
    <Modal
      title={item ? 'Edit fault code' : 'Add fault code'}
      sub="Fault codes are used by technicians during corrective execution."
      icon={<Wrench className="size-4" />}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const message = onSave({ code, description, category, status })
              if (message) setError(message)
            }}
          >
            <Check className="size-4" /> {item ? 'Save changes' : 'Add fault code'}
          </button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
        <Field label="Fault code" htmlFor="fault-code">
          <input id="fault-code" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} className="input font-mono uppercase" placeholder="F-ME-005" />
        </Field>
        <Field label="Category" htmlFor="fault-category">
          <select id="fault-category" value={category} onChange={(event) => setCategory(event.target.value)} className="input">
            {FAULT_CATEGORIES.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Description" className="mt-3" htmlFor="fault-description">
        <input id="fault-description" value={description} onChange={(event) => setDescription(event.target.value)} className="input" placeholder="e.g. Bearing housing resonance" />
      </Field>
      <Field label="Status" className="mt-3" htmlFor="fault-status">
        <select id="fault-status" value={status} onChange={(event) => setStatus(event.target.value as RecordStatus)} className="input">
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </Field>
      {error ? <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p> : null}
    </Modal>
  )
}

function FaultTemplateDialog({
  item,
  codes,
  onClose,
  onSave,
}: {
  item: FaultTemplate | null
  codes: FaultCode[]
  onClose: () => void
  onSave: (input: Omit<FaultTemplate, 'id'>) => string | null
}) {
  const [name, setName] = useState(item?.name ?? '')
  const [equipmentType, setEquipmentType] = useState(item?.equipmentType ?? '')
  const [selected, setSelected] = useState<string[]>(item?.codeIds ?? [])
  const [status, setStatus] = useState<RecordStatus>(item?.status ?? 'active')
  const [error, setError] = useState<string | null>(null)

  const grouped = FAULT_CATEGORIES.map((category) => ({
    category,
    items: codes.filter((code) => code.category === category),
  })).filter((group) => group.items.length > 0)

  return (
    <Modal
      title={item ? 'Edit fault template' : 'New fault template'}
      sub="Group the fault codes that apply to one equipment type."
      icon={<Wrench className="size-4" />}
      onClose={onClose}
      wide
      footer={
        <>
          <span className="mr-auto text-[10.5px] text-muted">{selected.length} fault code(s) selected</span>
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const message = onSave({ name, equipmentType, codeIds: selected, status })
              if (message) setError(message)
            }}
          >
            <Check className="size-4" /> {item ? 'Save template' : 'Create template'}
          </button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Template name" htmlFor="ft-name">
          <input id="ft-name" value={name} onChange={(event) => setName(event.target.value)} className="input" placeholder="e.g. Line Gas Burner" />
        </Field>
        <Field label="Equipment type" htmlFor="ft-type">
          <input id="ft-type" value={equipmentType} onChange={(event) => setEquipmentType(event.target.value)} className="input" placeholder="e.g. Gas Burner" />
        </Field>
        <Field label="Status" htmlFor="ft-status">
          <select id="ft-status" value={status} onChange={(event) => setStatus(event.target.value as RecordStatus)} className="input">
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </Field>
      </div>
      <div className="mt-3">
        <p className="label">Fault codes by category</p>
        <div className="grid max-h-[300px] gap-2 overflow-y-auto rounded-[10px] border border-line p-2 sm:grid-cols-2">
          {grouped.map((group) => (
            <div key={group.category}>
              <p className="px-1 pb-1 pt-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-faint">{group.category}</p>
              {group.items.map((code) => {
                const checked = selected.includes(code.id)
                return (
                  <label key={code.id} className={cn('flex cursor-pointer items-start gap-2 rounded-lg border px-2 py-1.5 transition-colors', checked ? 'border-brand/30 bg-brand-soft/60' : 'border-transparent hover:bg-surface-2')}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => setSelected((current) => (checked ? current.filter((id) => id !== code.id) : [...current, code.id]))}
                      className="mt-0.5 size-3.5 accent-[var(--brand)]"
                    />
                    <span className="min-w-0">
                      <span className="block text-[10px] font-mono font-semibold text-ink">{code.code}</span>
                      <span className="block text-[10px] leading-snug text-muted">{code.description}</span>
                    </span>
                  </label>
                )
              })}
            </div>
          ))}
        </div>
      </div>
      {error ? <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p> : null}
    </Modal>
  )
}

function AssetMappingDialog({
  item,
  templates,
  onClose,
  onSave,
}: {
  item: AssetMapping | null
  templates: FaultTemplate[]
  onClose: () => void
  onSave: (input: Omit<AssetMapping, 'id'>) => string | null
}) {
  const [assetType, setAssetType] = useState(item?.assetType ?? '')
  const [templateId, setTemplateId] = useState(item?.templateId ?? templates[0]?.id ?? '')
  const [flag, setFlag] = useState<'Fixed' | 'Transferable'>(item?.flag ?? 'Fixed')
  const [autoAssign, setAutoAssign] = useState(item?.autoAssign ?? true)
  const [status, setStatus] = useState<RecordStatus>(item?.status ?? 'active')
  const [error, setError] = useState<string | null>(null)

  return (
    <Modal
      title={item ? 'Edit asset mapping' : 'Map asset type to fault template'}
      sub="Choose whether the template is fixed to the asset or transferable with the area."
      icon={<Factory className="size-4" />}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const message = onSave({ assetType, templateId, flag, autoAssign, status })
              if (message) setError(message)
            }}
          >
            <Check className="size-4" /> {item ? 'Save mapping' : 'Add mapping'}
          </button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Asset type" htmlFor="mapping-asset">
          <input id="mapping-asset" value={assetType} onChange={(event) => setAssetType(event.target.value)} className="input" placeholder="e.g. Centrifugal Pump" />
        </Field>
        <Field label="Fault template" htmlFor="mapping-template">
          <select id="mapping-template" value={templateId} onChange={(event) => setTemplateId(event.target.value)} className="input">
            {templates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.name} · {template.equipmentType}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Template flag" className="mt-3" htmlFor="mapping-flag">
          <select id="mapping-flag" value={flag} onChange={(event) => setFlag(event.target.value as 'Fixed' | 'Transferable')} className="input">
            <option value="Fixed">Fixed — stays with asset</option>
            <option value="Transferable">Transferable — follows area</option>
          </select>
        </Field>
        <Field label="Status" className="mt-3" htmlFor="mapping-status">
          <select id="mapping-status" value={status} onChange={(event) => setStatus(event.target.value as RecordStatus)} className="input">
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-[10px] border border-line bg-surface-2 px-3 py-2.5">
        <div>
          <p className="text-[11.5px] font-semibold text-ink">Auto-assign when new asset is registered</p>
          <p className="text-[10px] text-muted">New assets inherit this fault template automatically.</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Toggle checked={autoAssign} onChange={setAutoAssign} label="Auto assign fault template" />
          <span className="text-[11px] font-semibold text-muted">{autoAssign ? 'On' : 'Off'}</span>
        </div>
      </div>
      {error ? <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">{error}</p> : null}
    </Modal>
  )
}

export function ChangeTimeline({
  changes,
}: {
  changes: { id: string; at: string; by: string; module: string; entity: string; action: string; detail: string }[]
}) {
  if (changes.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line px-4 py-10 text-center text-[11.5px] text-faint">
        No changes recorded for this area yet.
      </div>
    )
  }
  return (
    <ol className="relative space-y-3 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-line">
      {changes.map((change) => (
        <li key={change.id} className="relative pl-6">
          <span className="absolute left-0 top-1.5 size-[15px] rounded-full border-2 border-surface bg-brand/70" />
          <div className="rounded-[10px] border border-line bg-surface-2 px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[11.5px] font-semibold text-ink">{change.entity}</p>
              <Pill tone={change.action === 'Created' ? 'success' : change.action === 'Deactivated' ? 'danger' : 'info'}>
                {change.action}
              </Pill>
            </div>
            <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{change.detail}</p>
            <p className="mt-1 text-[9.5px] text-faint">
              {change.by} · {formatDateTime(change.at)}
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}

function AssetStatusDialog({
  item,
  onClose,
  onSave,
}: {
  item: AssetStatusOption | null
  onClose: () => void
  onSave: (name: string) => string | null
}) {
  const [name, setName] = useState(item?.name ?? '')
  const [error, setError] = useState<string | null>(null)

  return (
    <Modal
      title={item ? 'Edit asset status' : 'Add asset status'}
      sub="Statuses are used by asset operations, the asset register and reports."
      icon={<Tags className="size-4" />}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn">
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const message = onSave(name)
              if (message) setError(message)
            }}
          >
            <Check className="size-4" /> {item ? 'Save changes' : 'Add status'}
          </button>
        </>
      }
    >
      <Field label="Status name" htmlFor="asset-status-name">
        <input
          id="asset-status-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="input"
          placeholder="e.g. Awaiting Inspection"
        />
      </Field>
      {error ? (
        <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[11px] font-medium text-danger">
          {error}
        </p>
      ) : null}
    </Modal>
  )
}
