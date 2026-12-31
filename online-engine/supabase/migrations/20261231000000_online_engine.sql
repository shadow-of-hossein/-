-- Hossein Online Engine: project registry and server-side key/value store.
-- Project secrets are stored as SHA-256 hashes and are never readable through the client API.

create table if not exists public.engine_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  kind text not null default 'game' check (kind in ('game', 'chat', 'app')),
  public_key text not null unique,
  secret_hash text not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index if not exists engine_projects_owner_created_idx
  on public.engine_projects(owner_id, created_at desc);

alter table public.engine_projects enable row level security;
revoke all on table public.engine_projects from anon, authenticated;
grant select (id, owner_id, name, kind, public_key, created_at, revoked_at)
  on table public.engine_projects to authenticated;

drop policy if exists "owners can read their engine projects" on public.engine_projects;
create policy "owners can read their engine projects"
  on public.engine_projects
  for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create table if not exists public.engine_data (
  project_id uuid not null references public.engine_projects(id) on delete cascade,
  namespace text not null default 'default' check (char_length(namespace) between 1 and 80),
  record_key text not null check (char_length(record_key) between 1 and 120),
  value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (project_id, namespace, record_key)
);

create index if not exists engine_data_updated_idx
  on public.engine_data(project_id, updated_at desc);

alter table public.engine_data enable row level security;
revoke all on table public.engine_data from anon, authenticated;

comment on table public.engine_projects is
  'Projects registered in Hossein Online Engine. Admin writes happen only through Edge Functions.';
comment on column public.engine_projects.secret_hash is
  'SHA-256 hash of a one-time-issued server credential. Never expose this column.';
comment on table public.engine_data is
  'Private project key/value storage. Access only through engine-server using a project secret.';
