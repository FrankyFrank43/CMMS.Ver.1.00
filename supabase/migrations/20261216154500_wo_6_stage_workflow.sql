-- =========================================================
-- Kossan CMMS — 6-Stage Work Order Workflow & Attend Modal
-- =========================================================

alter type public.wo_status add value if not exists 'Completed';

alter table public.work_orders
  add column if not exists estimated_start_at timestamptz,
  add column if not exists estimated_end_at timestamptz;

grant select, insert, update on public.work_orders to authenticated;
grant select, insert on public.work_order_audit_logs to authenticated;
