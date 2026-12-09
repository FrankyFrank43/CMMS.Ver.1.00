-- =========================================================
-- Kossan CMMS — foundation schema
-- profiles / sites / locations, roles, RLS, storage
-- =========================================================

create extension if not exists pgcrypto;

-- ---------- enums ----------
do $$
begin
  create type public.app_role as enum (
    'admin', 'manager', 'planner', 'supervisor',
    'technician', 'requester', 'viewer'
  );
exception
  when duplicate_object then null;
end $$;

-- ---------- updated_at helper ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- sites ----------
create table if not exists public.sites (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  name        text not null,
  address     text,
  timezone    text not null default 'Asia/Kuala_Lumpur',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

drop trigger if exists trg_sites_updated on public.sites;
create trigger trg_sites_updated
  before update on public.sites
  for each row execute function public.set_updated_at();

-- ---------- locations / areas ----------
create table if not exists public.locations (
  id          uuid primary key default gen_random_uuid(),
  site_id     uuid not null references public.sites(id) on delete cascade,
  parent_id   uuid references public.locations(id) on delete cascade,
  code        text not null,
  name        text not null,
  kind        text not null default 'area',   -- site | building | area | room
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (site_id, code)
);

create index if not exists idx_locations_site on public.locations(site_id);
create index if not exists idx_locations_parent on public.locations(parent_id);

drop trigger if exists trg_locations_updated on public.locations;
create trigger trg_locations_updated
  before update on public.locations
  for each row execute function public.set_updated_at();

-- ---------- profiles ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null unique,
  full_name   text not null,
  avatar_url  text,
  phone       text,
  role        public.app_role not null default 'technician',
  site_id     uuid references public.sites(id) on delete set null,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists idx_profiles_site on public.profiles(site_id);

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------- auth user -> profile ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- role helpers (security definer avoids RLS recursion) ----------
create or replace function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

revoke all on function public.current_app_role() from public;
revoke all on function public.is_admin() from public;
grant execute on function public.current_app_role() to authenticated;
grant execute on function public.is_admin() to authenticated;

-- ---------- privilege guard on profiles ----------
create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Only administrators can change a profile role';
  end if;
  if new.site_id is distinct from old.site_id and not public.is_admin() then
    raise exception 'Only administrators can move a profile between sites';
  end if;
  if new.is_active is distinct from old.is_active and not public.is_admin() then
    raise exception 'Only administrators can activate or deactivate a profile';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_privileges on public.profiles;
create trigger trg_guard_profile_privileges
  before update on public.profiles
  for each row execute function public.guard_profile_privileges();

-- ---------- RLS ----------
alter table public.sites     enable row level security;
alter table public.locations enable row level security;
alter table public.profiles  enable row level security;

drop policy if exists sites_read on public.sites;
create policy sites_read on public.sites
  for select to authenticated using (true);

drop policy if exists sites_admin_write on public.sites;
create policy sites_admin_write on public.sites
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists locations_read on public.locations;
create policy locations_read on public.locations
  for select to authenticated using (true);

drop policy if exists locations_manage on public.locations;
create policy locations_manage on public.locations
  for all to authenticated
  using (public.current_app_role() in ('admin', 'manager'))
  with check (public.current_app_role() in ('admin', 'manager'));

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or public.current_app_role() in ('admin', 'manager', 'planner', 'supervisor')
  );

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update on public.profiles
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- grants ----------
grant usage on schema public to authenticated;
grant select on public.sites, public.locations to authenticated;
grant insert, update, delete on public.sites, public.locations to authenticated;
grant select on public.profiles to authenticated;
grant update on public.profiles to authenticated;

-- ---------- storage: asset photos ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'asset-photos',
  'asset-photos',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "asset photos read" on storage.objects;
create policy "asset photos read" on storage.objects
  for select to authenticated
  using (bucket_id = 'asset-photos');

drop policy if exists "asset photos write" on storage.objects;
create policy "asset photos write" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'asset-photos'
    and public.current_app_role() in ('admin', 'manager', 'planner', 'supervisor', 'technician')
  );

-- ---------- seed: Site 1 ----------
insert into public.sites (id, code, name, address)
values (
  '11111111-1111-4111-8111-111111111111',
  'SITE1',
  'Site 1 — Klang',
  'Klang, Selangor, Malaysia'
)
on conflict (code) do nothing;

insert into public.locations (site_id, code, name, kind)
select p.id, v.code, v.name, v.kind
from public.sites p
cross join (values
  ('LATEX',   'Latex preparation', 'area'),
  ('DIPPING', 'Dipping lines',     'area'),
  ('PACKING', 'Packing',           'area'),
  ('UTILITY', 'Utilities',         'area'),
  ('STORE',   'Spare part store',  'area'),
  ('QC',      'Quality lab',       'area')
) as v(code, name, kind)
where p.code = 'SITE1'
on conflict (site_id, code) do nothing;
