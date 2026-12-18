-- =========================================================
-- Kossan CMMS — Dual Authentication & Security Policy Schema
-- UC-DI-04, UC-SY-01, 21 CFR Part 11 / ALCOA+ compliant
-- =========================================================

-- ---------- profiles dual-auth columns ----------
alter table public.profiles
  add column if not exists auth_provider text not null default 'local'
    check (auth_provider in ('active_directory', 'local')),
  add column if not exists ad_upn text,
  add column if not exists must_change_password boolean not null default false,
  add column if not exists password_updated_at timestamptz,
  add column if not exists last_login_at timestamptz;

-- ---------- security_policies (singleton/per-site config) ----------
create table if not exists public.security_policies (
  id                     uuid primary key default gen_random_uuid(),
  policy_key             text not null unique default 'default',
  password_policy        jsonb not null default '{}'::jsonb,
  brute_force_policy     jsonb not null default '{}'::jsonb,
  session_policy         jsonb not null default '{}'::jsonb,
  concurrent_seat_policy jsonb not null default '{}'::jsonb,
  inactive_user_policy   jsonb not null default '{}'::jsonb,
  updated_by             uuid references public.profiles(id),
  updated_at             timestamptz not null default now()
);

drop trigger if exists trg_security_policies_updated on public.security_policies;
create trigger trg_security_policies_updated
  before update on public.security_policies
  for each row execute function public.set_updated_at();

-- ---------- user_login_attempts ----------
create table if not exists public.user_login_attempts (
  id            uuid primary key default gen_random_uuid(),
  username      text not null,
  auth_mode     text not null check (auth_mode in ('active_directory', 'local')),
  ip_address    text,
  success       boolean not null default false,
  reason        text,
  locked_until  timestamptz,
  created_at    timestamptz not null default now()
);

-- ---------- user_active_sessions ----------
create table if not exists public.user_active_sessions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references public.profiles(id) on delete cascade,
  username      text not null,
  auth_mode     text not null check (auth_mode in ('active_directory', 'local')),
  device_label  text,
  ip_address    text,
  started_at    timestamptz not null default now(),
  last_seen_at  timestamptz not null default now(),
  revoked_at    timestamptz
);

-- ---------- security_audit_logs (immutable, append-only) ----------
create table if not exists public.security_audit_logs (
  id              uuid primary key default gen_random_uuid(),
  actor_id        uuid references public.profiles(id),
  actor_name      text not null,
  action          text not null,
  target_entity   text not null,
  previous_value  text,
  new_value       text,
  created_at      timestamptz not null default now()
);

drop trigger if exists trg_sec_audit_no_update on public.security_audit_logs;
create trigger trg_sec_audit_no_update
  before update on public.security_audit_logs
  for each row execute function public.prevent_audit_log_mutation();

drop trigger if exists trg_sec_audit_no_delete on public.security_audit_logs;
create trigger trg_sec_audit_no_delete
  before delete on public.security_audit_logs
  for each row execute function public.prevent_audit_log_mutation();

-- ---------- RLS ----------
alter table public.security_policies enable row level security;
alter table public.user_login_attempts enable row level security;
alter table public.user_active_sessions enable row level security;
alter table public.security_audit_logs enable row level security;

drop policy if exists sec_policies_read on public.security_policies;
create policy sec_policies_read on public.security_policies
  for select to authenticated using (true);

drop policy if exists sec_policies_admin_write on public.security_policies;
create policy sec_policies_admin_write on public.security_policies
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists login_attempts_admin_read on public.user_login_attempts;
create policy login_attempts_admin_read on public.user_login_attempts
  for select to authenticated
  using (public.current_app_role() in ('admin', 'manager', 'viewer'));

drop policy if exists active_sessions_read on public.user_active_sessions;
create policy active_sessions_read on public.user_active_sessions
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists sec_audit_read on public.security_audit_logs;
create policy sec_audit_read on public.security_audit_logs
  for select to authenticated
  using (public.current_app_role() in ('admin', 'manager', 'viewer'));

drop policy if exists sec_audit_insert on public.security_audit_logs;
create policy sec_audit_insert on public.security_audit_logs
  for insert to authenticated
  with check (true);
