-- =========================================================
-- Kossan CMMS — Work Order Extended Detail Fields
-- =========================================================

alter table public.work_orders
  add column if not exists section text,
  add column if not exists category text,
  add column if not exists work_group text,
  add column if not exists breakdown_mode text,
  add column if not exists reported_by text,
  add column if not exists reported_at timestamptz,
  add column if not exists attended_by text,
  add column if not exists attended_at timestamptz,
  add column if not exists consumable text,
  add column if not exists remarks text,
  add column if not exists working_time_logs jsonb not null default '[]'::jsonb,
  add column if not exists pictures jsonb not null default '{}'::jsonb,
  add column if not exists updates jsonb not null default '[]'::jsonb;

grant select, insert, update on public.work_orders to authenticated;
grant select, insert on public.work_order_audit_logs to authenticated;
