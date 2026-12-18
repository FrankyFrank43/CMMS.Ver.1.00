-- =========================================================
-- Kossan CMMS — Preventive Maintenance (PM) Module
-- 21 CFR Part 11, ISO 13485, ALCOA+ compliant
-- =========================================================

-- ---------- pm_task_lists ----------
create table if not exists public.pm_task_lists (
  id                     uuid primary key default gen_random_uuid(),
  code                   text not null unique,
  title                  text not null,
  work_group             text not null,
  category               text not null,
  estimated_duration_hrs numeric(6,2) not null default 1.0,
  safety_loto_notes      text,
  revision               text not null default 'Rev 1.0',
  status                 text not null default 'active' check (status in ('active', 'draft', 'inactive')),
  created_by             uuid references public.profiles(id),
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

drop trigger if exists trg_pm_task_lists_updated on public.pm_task_lists;
create trigger trg_pm_task_lists_updated
  before update on public.pm_task_lists
  for each row execute function public.set_updated_at();

-- ---------- pm_task_list_steps ----------
create table if not exists public.pm_task_list_steps (
  id               uuid primary key default gen_random_uuid(),
  task_list_id     uuid not null references public.pm_task_lists(id) on delete cascade,
  step_order       integer not null,
  instruction      text not null,
  input_type       text not null check (input_type in ('Pass / Fail', 'Yes / No', 'Numeric Reading', 'Text / Observation')),
  min_limit        numeric(12,4),
  max_limit        numeric(12,4),
  is_required      boolean not null default true,
  photo_required   boolean not null default false
);

-- ---------- pm_schedules ----------
create table if not exists public.pm_schedules (
  id               uuid primary key default gen_random_uuid(),
  schedule_code    text not null unique,
  title            text not null,
  site_code        text not null,
  location_id      text not null,
  location_path    text not null,
  asset_id         text,
  asset_label      text,
  task_list_id     uuid references public.pm_task_lists(id),
  frequency        text not null,
  custom_interval  integer,
  custom_unit      text,
  meter_threshold  numeric(12,2),
  start_date       date not null,
  next_due_date    date not null,
  lead_time_days   integer not null default 7,
  priority         text not null default 'P3 — Normal',
  work_group       text not null,
  assigned_to      jsonb not null default '[]'::jsonb,
  scheduling_mode  text not null default 'fixed' check (scheduling_mode in ('fixed', 'floating')),
  status           text not null default 'active' check (status in ('active', 'draft', 'suspended', 'inactive')),
  suspend_reason   text,
  created_by       uuid references public.profiles(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

drop trigger if exists trg_pm_schedules_updated on public.pm_schedules;
create trigger trg_pm_schedules_updated
  before update on public.pm_schedules
  for each row execute function public.set_updated_at();

-- ---------- work_orders PM foreign keys ----------
alter table public.work_orders
  add column if not exists pm_schedule_id uuid references public.pm_schedules(id),
  add column if not exists pm_task_list_id uuid references public.pm_task_lists(id);

-- ---------- pm_generation_logs ----------
create table if not exists public.pm_generation_logs (
  id              uuid primary key default gen_random_uuid(),
  pm_schedule_id  uuid not null references public.pm_schedules(id) on delete restrict,
  work_order_id   uuid references public.work_orders(id) on delete set null,
  wo_number       text not null,
  due_date_cycle  date not null,
  generated_by    text not null,
  generated_at    timestamptz not null default now(),
  unique (pm_schedule_id, due_date_cycle)
);

-- ---------- pm_audit_logs (immutable, append-only) ----------
create table if not exists public.pm_audit_logs (
  id             uuid primary key default gen_random_uuid(),
  entity_type    text not null check (entity_type in ('schedule', 'task_list', 'generation')),
  entity_id      uuid not null,
  actor_id       uuid references public.profiles(id),
  actor_name     text not null,
  action         text not null,
  previous_value text,
  new_value      text,
  reason         text,
  created_at     timestamptz not null default now()
);

drop trigger if exists trg_pm_audit_no_update on public.pm_audit_logs;
create trigger trg_pm_audit_no_update
  before update on public.pm_audit_logs
  for each row execute function public.prevent_audit_log_mutation();

drop trigger if exists trg_pm_audit_no_delete on public.pm_audit_logs;
create trigger trg_pm_audit_no_delete
  before delete on public.pm_audit_logs
  for each row execute function public.prevent_audit_log_mutation();

-- ---------- Grants & RLS ----------
grant select, insert, update on public.pm_task_lists to authenticated;
grant select, insert, update, delete on public.pm_task_list_steps to authenticated;
grant select, insert, update on public.pm_schedules to authenticated;
grant select, insert on public.pm_generation_logs to authenticated;
grant select, insert on public.pm_audit_logs to authenticated;

alter table public.pm_task_lists enable row level security;
alter table public.pm_task_list_steps enable row level security;
alter table public.pm_schedules enable row level security;
alter table public.pm_generation_logs enable row level security;
alter table public.pm_audit_logs enable row level security;

drop policy if exists pm_tl_select on public.pm_task_lists;
create policy pm_tl_select on public.pm_task_lists for select to authenticated using (true);
drop policy if exists pm_tl_write on public.pm_task_lists;
create policy pm_tl_write on public.pm_task_lists for all to authenticated using (true) with check (true);

drop policy if exists pm_steps_select on public.pm_task_list_steps;
create policy pm_steps_select on public.pm_task_list_steps for select to authenticated using (true);
drop policy if exists pm_steps_write on public.pm_task_list_steps;
create policy pm_steps_write on public.pm_task_list_steps for all to authenticated using (true) with check (true);

drop policy if exists pm_sched_select on public.pm_schedules;
create policy pm_sched_select on public.pm_schedules for select to authenticated using (true);
drop policy if exists pm_sched_write on public.pm_schedules;
create policy pm_sched_write on public.pm_schedules for all to authenticated using (true) with check (true);

drop policy if exists pm_gen_select on public.pm_generation_logs;
create policy pm_gen_select on public.pm_generation_logs for select to authenticated using (true);
drop policy if exists pm_gen_insert on public.pm_generation_logs;
create policy pm_gen_insert on public.pm_generation_logs for insert to authenticated with check (true);

drop policy if exists pm_audit_select on public.pm_audit_logs;
create policy pm_audit_select on public.pm_audit_logs for select to authenticated using (true);
drop policy if exists pm_audit_insert on public.pm_audit_logs;
create policy pm_audit_insert on public.pm_audit_logs for insert to authenticated with check (true);
