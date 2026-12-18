-- =========================================================
-- Kossan CMMS — Work Order Time Cards, Statuses & Master Settings
-- =========================================================

alter type public.wo_status add value if not exists 'In-Progress';
alter type public.wo_status add value if not exists 'Pending Verify';

alter table public.security_policies
  add column if not exists max_working_hours_per_day integer not null default 14,
  add column if not exists auto_stop_timer boolean not null default true,
  add column if not exists reauth_on_wo_cancel boolean not null default true;

grant select, insert, update on public.work_orders to authenticated;
grant select, insert on public.work_order_audit_logs to authenticated;
grant select, update on public.security_policies to authenticated;
