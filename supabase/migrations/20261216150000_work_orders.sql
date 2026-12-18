-- =========================================================
-- Kossan CMMS — Work Order (WO) Module & Immutable Audit Trail
-- 21 CFR Part 11 / ALCOA+ compliant append-only audit log
-- =========================================================

do $$
begin
  create type public.wo_status as enum (
    'Open',
    'Assigned',
    'In Progress',
    'Completed / Pending Verification',
    'Rework Required',
    'Closed',
    'Cancelled'
  );
exception
  when duplicate_object then null;
end $$;

create table if not exists public.work_orders (
  id                   uuid primary key default gen_random_uuid(),
  wo_number            text not null unique,
  work_request_id      text,
  origin_type          text not null,
  site_code            text not null,
  location_id          text not null,
  location_path        text not null,
  asset_id             text,
  asset_label          text,
  priority             text not null,
  due_at               timestamptz,
  assigned_to          text,
  assigned_team        text,
  status               public.wo_status not null default 'Open',
  findings             text,
  corrective_action    text,
  fault_code           text,
  cause_code           text,
  action_code          text,
  delay_code           text,
  event_start_at       timestamptz,
  event_end_at         timestamptz,
  labor_hours          numeric(8,2) default 0,
  downtime_hours       numeric(8,2) default 0,
  parts_consumed       jsonb not null default '[]'::jsonb,
  attachments          jsonb not null default '[]'::jsonb,
  completed_by         text,
  completed_signature  jsonb,
  verified_by          text,
  closed_signature     jsonb,
  closed_at            timestamptz,
  reopen_reason        text,
  cancellation_reason  text,
  acknowledged_by      text,
  acknowledged_at      timestamptz,
  created_by           uuid references public.profiles(id),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

drop trigger if exists trg_work_orders_updated on public.work_orders;
create trigger trg_work_orders_updated
  before update on public.work_orders
  for each row execute function public.set_updated_at();

create table if not exists public.work_order_audit_logs (
  id             uuid primary key default gen_random_uuid(),
  work_order_id  uuid not null references public.work_orders(id) on delete restrict,
  actor_id       uuid references public.profiles(id),
  actor_name     text not null,
  action         text not null,
  previous_value text,
  new_value      text,
  reason         text,
  created_at     timestamptz not null default now()
);

drop trigger if exists trg_wo_audit_no_update on public.work_order_audit_logs;
create trigger trg_wo_audit_no_update
  before update on public.work_order_audit_logs
  for each row execute function public.prevent_audit_log_mutation();

drop trigger if exists trg_wo_audit_no_delete on public.work_order_audit_logs;
create trigger trg_wo_audit_no_delete
  before delete on public.work_order_audit_logs
  for each row execute function public.prevent_audit_log_mutation();

-- ---------- Grants & RLS ----------
grant select, insert, update on public.work_orders to authenticated;
grant select, insert on public.work_order_audit_logs to authenticated;

alter table public.work_orders enable row level security;
alter table public.work_order_audit_logs enable row level security;

drop policy if exists wo_select on public.work_orders;
create policy wo_select on public.work_orders
  for select to authenticated using (true);

drop policy if exists wo_insert on public.work_orders;
create policy wo_insert on public.work_orders
  for insert to authenticated
  with check (
    public.current_app_role() in ('admin', 'manager', 'planner', 'supervisor', 'technician')
  );

drop policy if exists wo_update on public.work_orders;
create policy wo_update on public.work_orders
  for update to authenticated
  using (
    public.current_app_role() in ('admin', 'manager', 'planner', 'supervisor', 'technician', 'requester')
  );

drop policy if exists wo_audit_select on public.work_order_audit_logs;
create policy wo_audit_select on public.work_order_audit_logs
  for select to authenticated using (true);

drop policy if exists wo_audit_insert on public.work_order_audit_logs;
create policy wo_audit_insert on public.work_order_audit_logs
  for insert to authenticated with check (true);
