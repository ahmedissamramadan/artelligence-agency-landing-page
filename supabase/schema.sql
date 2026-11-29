-- Artelligence Briefs & Team Access Schema (owlglaqltdniywcprzab)
-- Run this once in Supabase SQL Editor.

create table if not exists public.artelligence_team_access (
  email text primary key,
  role text not null default 'member' check (role in ('owner', 'member')),
  added_by text,
  created_at timestamptz not null default now()
);

insert into public.artelligence_team_access (email, role, added_by)
values
  ('ahmedissam.personal@gmail.com', 'owner', 'system'),
  ('ahmedissam.work@gmail.com', 'owner', 'system')
on conflict (email) do nothing;

alter table public.artelligence_team_access enable row level security;

create or replace function public.is_artelligence_team()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.artelligence_team_access
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create or replace function public.is_artelligence_owner()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.artelligence_team_access
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and role = 'owner'
  );
$$;

drop policy if exists "Team can view access list" on public.artelligence_team_access;
create policy "Team can view access list"
  on public.artelligence_team_access
  for select
  to authenticated
  using (public.is_artelligence_team());

drop policy if exists "Owners can insert team access" on public.artelligence_team_access;
create policy "Owners can insert team access"
  on public.artelligence_team_access
  for insert
  to authenticated
  with check (public.is_artelligence_owner());

drop policy if exists "Owners can update team access" on public.artelligence_team_access;
create policy "Owners can update team access"
  on public.artelligence_team_access
  for update
  to authenticated
  using (public.is_artelligence_owner())
  with check (public.is_artelligence_owner());

drop policy if exists "Owners can delete team access" on public.artelligence_team_access;
create policy "Owners can delete team access"
  on public.artelligence_team_access
  for delete
  to authenticated
  using (public.is_artelligence_owner());

create table if not exists public.artelligence_client_briefs (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  company text not null,
  role text,
  email text not null,
  phone text,
  country text,
  sector text,
  company_size text,
  ai_maturity text,
  goals text[] default '{}',
  budget text,
  timeline text,
  notes text not null,
  status text not null default 'new' check (status in ('new', 'reviewing', 'contacted', 'qualified', 'archived')),
  internal_notes text default '',
  source_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.artelligence_client_briefs enable row level security;

drop policy if exists "Anyone can submit brief" on public.artelligence_client_briefs;
create policy "Anyone can submit brief"
  on public.artelligence_client_briefs
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Team can read briefs" on public.artelligence_client_briefs;
create policy "Team can read briefs"
  on public.artelligence_client_briefs
  for select
  to authenticated
  using (public.is_artelligence_team());

drop policy if exists "Team can update briefs" on public.artelligence_client_briefs;
create policy "Team can update briefs"
  on public.artelligence_client_briefs
  for update
  to authenticated
  using (public.is_artelligence_team())
  with check (public.is_artelligence_team());

drop policy if exists "Team can delete briefs" on public.artelligence_client_briefs;
create policy "Team can delete briefs"
  on public.artelligence_client_briefs
  for delete
  to authenticated
  using (public.is_artelligence_team());

alter publication supabase_realtime add table public.artelligence_client_briefs;
