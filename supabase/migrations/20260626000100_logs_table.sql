-- logs table for the log-management microservice.
-- Matches workspaces/server/services/log-management/models/logModel.ts:
--   { id?, user_id, action, target, timestamp? }
-- logService.ts inserts into / selects from public.logs ordered by timestamp.

create table if not exists public.logs (
  id         bigint generated always as identity primary key,
  user_id    uuid        not null,
  action     text        not null,
  target     text        not null,
  timestamp  timestamptz not null default now()
);

create index if not exists logs_timestamp_idx on public.logs (timestamp desc);

-- RLS: the log-management service uses the service_role key (full access by
-- default, RLS bypassed). Add an explicit service_role policy for parity with
-- roles/user_roles, plus anon/authenticated read so a future logs UI on the
-- anon client can display them (local-dev convenience, consistent with
-- 20260626000000_local_dev_rls_policies.sql).
alter table public.logs enable row level security;

drop policy if exists "Allow service role full access" on public.logs;
create policy "Allow service role full access" on public.logs
  for all to service_role using (true) with check (true);

drop policy if exists "local_dev anon read" on public.logs;
create policy "local_dev anon read" on public.logs
  for select to anon, authenticated using (true);

grant select, insert on public.logs to anon, authenticated, service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
