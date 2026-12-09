-- ApplyFlow application tracking table.
-- Safe to rerun: the table and indexes are conditional, and existing policies
-- are replaced with the definitions below.

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  company text not null,
  job_title text not null,
  location text,
  salary text,
  status text not null default 'Applied',
  job_url text,
  job_description text,
  notes text,
  applied_at date not null default current_date,
  created_at timestamp with time zone not null default now()
);

create index if not exists applications_user_id_idx
  on public.applications (user_id);

create index if not exists applications_status_idx
  on public.applications (status);

alter table public.applications enable row level security;

-- Table privileges are required in addition to RLS policies.
grant select, insert, update, delete on public.applications to authenticated;

drop policy if exists "Users can read their own applications"
  on public.applications;
create policy "Users can read their own applications"
  on public.applications
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own applications"
  on public.applications;
create policy "Users can insert their own applications"
  on public.applications
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own applications"
  on public.applications;
create policy "Users can update their own applications"
  on public.applications
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own applications"
  on public.applications;
create policy "Users can delete their own applications"
  on public.applications
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
