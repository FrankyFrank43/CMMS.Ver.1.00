-- =========================================================
-- Kossan CMMS — Clear All Dummy / Seed Data
-- Preserves: sites (Site 1 — Klang, Site 2 — Ipoh),
--            security_policies, and admin@kossan.com
-- =========================================================

-- 1. Temporarily disable user triggers on protected/append-only tables
alter table if exists public.work_request_audit_logs disable trigger user;
alter table if exists public.security_audit_logs disable trigger user;
alter table if exists public.profiles disable trigger user;

-- 2. Purge transactional & dummy records
delete from public.work_request_audit_logs;
delete from public.work_requests;
delete from public.security_audit_logs;
delete from public.user_login_attempts;
delete from public.user_active_sessions;
delete from public.locations;

-- 3. Remove all dummy profiles except admin@kossan.com
delete from public.profiles
where lower(email) <> 'admin@kossan.com';

-- 4. Ensure base sites exist (Site 1 — Klang & Site 2 — Ipoh)
insert into public.sites (code, name, timezone, is_active)
values
  ('SITE1', 'Site 1 — Klang', 'Asia/Kuala_Lumpur', true),
  ('SITE2', 'Site 2 — Ipoh', 'Asia/Kuala_Lumpur', true)
on conflict (code) do update
set name = excluded.name, is_active = true;

-- 5. Ensure admin@kossan.com has a complete linked profile
insert into public.profiles (id, email, full_name, role, is_active, auth_provider, must_change_password)
select
  u.id,
  u.email,
  'Admin (Superuser)',
  'admin'::public.app_role,
  true,
  'local',
  false
from auth.users u
where lower(u.email) = 'admin@kossan.com'
on conflict (id) do update
set
  role = 'admin'::public.app_role,
  is_active = true,
  auth_provider = 'local',
  must_change_password = false;

-- 6. Re-enable user triggers immediately
alter table if exists public.work_request_audit_logs enable trigger user;
alter table if exists public.security_audit_logs enable trigger user;
alter table if exists public.profiles enable trigger user;
