import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, CircleDashed, Layers, MessageSquarePlus, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import type { ModuleDef } from '@/lib/nav'
import { Card, CardBody, PageTitle, Pill } from '@/components/ui'
import { useAuth } from '@/features/auth/auth-context'

const IMAGES: Record<string, string> = {
  calendar: 'photo-1587293852726-70cdb56c2866',
  'preventive-maintenance': 'photo-1581092160562-40aa08e78837',
  'work-request': 'photo-1621905252507-b35492cc74b4',
  'work-order': 'photo-1621905251189-08b45d6a269e',
  assets: 'photo-1581092335397-9583eb92d232',
  locations: 'photo-1486406146926-c627a92ad1ab',
  spareparts: 'photo-1553413077-190dd305871c',
  meters: 'photo-1581092580497-e0d23cbdf1dc',
  ptw: 'photo-1581093588401-fbb62a02f120',
  projects: 'photo-1454165804606-c3d57bc86b40',
  vendors: 'photo-1521737604893-d14cc237f11d',
  administration: 'photo-1497366216548-37526070297c',
  settings: 'photo-1497215728101-856f4ea42174',
}

export function ModulePlaceholder({ module }: { module: ModuleDef }) {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const photo = IMAGES[module.id] ?? IMAGES.assets

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow={`${module.group} · module`}
        title={module.label}
        description={module.description}
        action={
          <>
            <button type="button" onClick={() => navigate('/')} className="btn">
              <ArrowLeft className="size-4" /> Dashboard
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => toast.info('Requirement workshop', { description: `We will map the ${module.label} screens, data and permissions next.` })}
            >
              <MessageSquarePlus className="size-4" /> Define requirements
            </button>
          </>
        }
      />

      <div className="grid gap-3 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <div className="relative isolate flex min-h-[190px] items-end overflow-hidden bg-[#0b1224] p-5 text-white">
            <img
              src={`https://images.unsplash.com/${photo}?auto=format&fit=crop&w=1000&q=80`}
              alt=""
              className="absolute inset-0 -z-20 h-full w-full object-cover opacity-40"
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0b1224] via-[#0b1224]/80 to-[#0b1224]/30" />
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-indigo-100">
                <CircleDashed className="size-3" /> Requirement gathering
              </span>
              <h2 className="mt-2.5 max-w-md text-[20px] font-bold leading-tight tracking-[-0.03em]">
                The {module.label} workspace is next in line.
              </h2>
              <p className="mt-1.5 max-w-md text-[11.5px] leading-relaxed text-slate-300">
                Your inputs decide the fields, workflow, roles and reports. Tell us how {module.label.toLowerCase()} works
                at the plant today.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Pill tone="brand" className="!bg-white/10 !text-indigo-100">Supabase ready</Pill>
                <Pill tone="success" className="!bg-white/10 !text-emerald-200">RLS enforced</Pill>
                <Pill tone="neutral" className="!bg-white/10 !text-slate-300">PHP API planned</Pill>
              </div>
            </div>
          </div>
          <CardBody>
            <h3 className="flex items-center gap-2 text-[12px] font-bold text-ink">
              <Layers className="size-4 text-brand" /> Planned capabilities
            </h3>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {module.planned.map((feature) => (
                <div key={feature.title} className="flex items-start gap-2.5 rounded-[11px] border border-line bg-surface-2 px-3 py-2.5">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                    <Check className="size-3" />
                  </span>
                  <div>
                    <p className="text-[11.5px] font-semibold text-ink">{feature.title}</p>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{feature.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        <div className="space-y-3 lg:col-span-5">
          <Card>
            <CardBody>
              <h3 className="flex items-center gap-2 text-[12px] font-bold text-ink">
                <Sparkles className="size-4 text-violet-500" /> What happens next
              </h3>
              <ol className="mt-3 space-y-3">
                {[
                  { title: 'Capture requirements', desc: `Walk through the ${module.label} process, exceptions and approvals.` },
                  { title: 'Model the data', desc: 'Tables, relationships, enums and RLS policies in a versioned migration.' },
                  { title: 'Build the screens', desc: 'List, detail, forms and dashboards using the shared design system.' },
                  { title: 'Verify end to end', desc: 'Seed realistic data, test every role and connect the PHP jobs.' },
                ].map((step, index) => (
                  <li key={step.title} className="flex items-start gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full border border-line bg-surface-2 text-[10px] font-bold text-brand">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-[11.5px] font-semibold text-ink">{step.title}</p>
                      <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{step.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>

          <Card className="p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-faint">Connected workspace</p>
            <div className="mt-2.5 grid gap-2 text-[11px]">
              <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-2 px-2.5 py-2">
                <span className="text-muted">Signed in as</span>
                <span className="truncate font-semibold text-ink">{profile?.full_name}</span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-2 px-2.5 py-2">
                <span className="text-muted">Plant</span>
                <span className="font-semibold text-ink">{profile?.plant?.name ?? 'Plant 1 — Klang'}</span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-2 px-2.5 py-2">
                <span className="text-muted">Module state</span>
                <span className="font-semibold text-warning">Awaiting requirements</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
