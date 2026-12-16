-- =========================================================
-- Kossan CMMS — Work Request (WR) Module & Immutable Audit Trail
-- 21 CFR Part 11 / ALCOA+ compliant append-only audit log
-- =========================================================

-- ---------- enums ----------
do $$
begin
  create type public.wr_status as enum (
    'Submitted',
    'Approved / Converted to WO',
    'Rejected',
    'Completed / Pending Acknowledgement',
    'Acknowledged / Closed',
    'Cancelled'
  );
exception
  when duplicate_object then null;
end $$;

-- ---------- work_requests ----------
create table if not exists public.work_requests (
  id                     uuid primary key default gen_random_uuid(),
  wr_number              text not null unique,
  site_id                uuid references public.sites(id),
  site_code              text not null,
  location_id            text not null,
  location_path          text not null,
  asset_id               text,
  asset_label            text,
  requester_id           uuid references public.profiles(id),
  requester_name         text not null,
  requester_department   text not null,
  event_date             timestamptz not null,
  submitted_at           timestamptz not null default now(),
  work_type              text not null,
  work_group             text not null,
  priority               text not null,
  problem_description    text not null,
  attachments            jsonb not null default '[]'::jsonb,
  status                 public.wr_status not null default 'Submitted',
  work_order_id          text,
  rejection_reason       text,
  cancellation_reason    text,
  acknowledged_by        text,
  acknowledged_at        timestamptz,
  acknowledgement_remark text,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

drop trigger if exists trg_work_requests_updated on public.work_requests;
create trigger trg_work_requests_updated
  before update on public.work_requests
  for each row execute function public.set_updated_at();

-- ---------- work_request_audit_logs (immutable, append-only) ----------
create table if not exists public.work_request_audit_logs (
  id              uuid primary key default gen_random_uuid(),
  work_request_id uuid not null references public.work_requests(id) on delete restrict,
  actor_id        uuid references public.profiles(id),
  actor_name      text not null,
  action          text not null,
  previous_value  text,
  new_value       text,
  reason          text,
  created_at      timestamptz not null default now()
);

-- Enforce immutability at database level (no UPDATE or DELETE allowed for any role)
create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Audit trail entries are immutable and cannot be modified or deleted.';
end;
$$;

drop trigger if exists trg_wr_audit_no_update on public.work_request_audit_logs;
create trigger trg_wr_audit_no_update
  before update on public.work_request_audit_logs
  for each row execute function public.prevent_audit_log_mutation();

drop trigger if exists trg_wr_audit_no_delete on public.work_request_audit_logs;
create trigger trg_wr_audit_no_delete
  before delete on public.work_request_audit_logs
  for each row execute function public.prevent_audit_log_mutation();

-- ---------- RLS ----------
alter table public.work_requests enable row level security;
alter table public.work_request_audit_logs enable row level security;

-- Requestors see only their own WRs; PEM & QA/Compliance see all
drop policy if exists wr_select on public.work_requests;
create policy wr_select on public.work_requests
  for select to authenticated
  using (
    requester_id = auth.uid()
    or public.current_app_role() in ('admin', 'manager', 'planner', 'supervisor', 'technician', 'viewer')
  );

-- Authenticated users can raise a WR
drop policy if exists wr_insert on public.work_requests;
create policy wr_insert on public.work_requests
  for insert to authenticated
  with check (
    requester_id = auth.uid()
    or public.is_admin()
  );

-- PEM Supervisors / Engineers / Managers / Admins can update WRs; Requestors can only acknowledge their own closed WR
drop policy if exists wr_update on public.work_requests;
create policy wr_update on public.work_requests
  for update to authenticated
  using (
    public.current_app_role() in ('admin', 'manager', 'planner', 'supervisor')
    or (requester_id = auth.uid() and status = 'Completed / Pending Acknowledgement')
  )
  with check (
    public.current_app_role() in ('admin', 'manager', 'planner', 'supervisor')
    or (requester_id = auth.uid() and status = 'Acknowledged / Closed')
  );

-- Audit logs: append-only (SELECT + INSERT only; UPDATE/DELETE blocked by both RLS and triggers)
drop policy if exists wr_audit_select on public.work_request_audit_logs;
create policy wr_audit_select on public.work_request_audit_logs
  for select to authenticated
  using (
    exists (
      select 1 from public.work_requests wr
      where wr.id = work_request_id
        and (
          wr.requester_id = auth.uid()
          or public.current_app_role() in ('admin', 'manager', 'planner', 'supervisor', 'viewer')
        )
    )
  );

drop policy if exists wr_audit_insert on public.work_request_audit_logs;
create policy wr_audit_insert on public.work_request_audit_logs
  for insert to authenticated
  with check (true);
