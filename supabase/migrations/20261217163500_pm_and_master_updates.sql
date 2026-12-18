-- =========================================================
-- Kossan CMMS — PM Schedule, PM Task & Master Settings Updates
-- =========================================================

alter table public.pm_schedules
  add column if not exists generate_type text not null default 'generated' check (generate_type in ('one-time', 'generated')),
  add column if not exists auto_generate_preset text default '3 Days',
  add column if not exists spare_parts jsonb not null default '[]'::jsonb,
  add column if not exists consumables text,
  add column if not exists vendor_id text;

alter table public.pm_task_list_steps
  add column if not exists step_type text not null default 'Inspection'
    check (step_type in ('Inspection', 'Service', 'Swap', 'Transfer'));

create table if not exists public.master_pm_frequencies (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  sort_order integer not null default 0,
  is_active  boolean not null default true
);

create table if not exists public.master_pm_auto_gen_presets (
  id         uuid primary key default gen_random_uuid(),
  label      text not null unique,
  days       integer not null default 3,
  is_active  boolean not null default true
);

grant select, insert, update on public.master_pm_frequencies to authenticated;
grant select, insert, update on public.master_pm_auto_gen_presets to authenticated;

alter table public.master_pm_frequencies enable row level security;
alter table public.master_pm_auto_gen_presets enable row level security;

drop policy if exists master_pm_freq_read on public.master_pm_frequencies;
create policy master_pm_freq_read on public.master_pm_frequencies for select to authenticated using (true);
drop policy if exists master_pm_freq_write on public.master_pm_frequencies;
create policy master_pm_freq_write on public.master_pm_frequencies for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists master_pm_autogen_read on public.master_pm_auto_gen_presets;
create policy master_pm_autogen_read on public.master_pm_auto_gen_presets for select to authenticated using (true);
drop policy if exists master_pm_autogen_write on public.master_pm_auto_gen_presets;
create policy master_pm_autogen_write on public.master_pm_auto_gen_presets for all to authenticated using (public.is_admin()) with check (public.is_admin());
