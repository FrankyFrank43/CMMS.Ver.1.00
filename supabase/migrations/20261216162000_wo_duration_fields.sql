-- =========================================================
-- Kossan CMMS — Work Order Estimate & Actual Duration Fields
-- =========================================================

alter table public.work_orders
  add column if not exists estimated_duration_hours numeric(8,2) default 0,
  add column if not exists actual_duration_hours numeric(8,2) default 0;

grant select, insert, update on public.work_orders to authenticated;
grant select, insert on public.work_order_audit_logs to authenticated;
