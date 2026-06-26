-- LOCAL DEV ONLY. Relaxes RLS so the anon-key client can read server data and
-- send messages. DO NOT ship to a hardened deployment as-is: it grants public
-- read on all server/channel/role/message data and public message INSERT.
--
-- Background: the Next.js client talks to Supabase directly with the anon key
-- for messages / user_roles / realtime / storage. The DB (restored from a
-- cluster .backup) has RLS enabled on every public table but no anon policies,
-- so the client receives empty result sets and the app appears broken.

-- 1) Public-read SELECT policies (anon + authenticated) on the base tables.
--    Table-level GRANTs for anon/authenticated already exist; only policies
--    are missing. Idempotent via drop-if-exists.
do $$
declare
  t text;
begin
  foreach t in array array['channels','roles','user_roles','server_details',
                           'technical_details','role_permissions','messages']
  loop
    execute format('drop policy if exists "local_dev anon read" on public.%I', t);
    execute format('create policy "local_dev anon read" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

-- 2) messages INSERT. PostgREST does an implicit post-insert SELECT
--    (return=representation), so the SELECT policy above is also required.
drop policy if exists "local_dev anon insert" on public.messages;
create policy "local_dev anon insert" on public.messages
  for insert to anon, authenticated with check (true);

-- 3) public.users view: switch to security_invoker = off so it runs as the
--    view owner (postgres) and bypasses auth.users RLS. With the default
--    (security_invoker = on) the anon role hits auth.users RLS and gets
--    "permission denied", which blanks out message authors and the own
--    profile. Column list is identical to the current view definition --
--    no schema/shape change.
create or replace view public.users with (security_invoker = off) as
  select id,
         email,
         role,
         created_at,
         raw_user_meta_data ->> 'username'  as username,
         raw_user_meta_data ->> 'photo_url' as photo_url
  from auth.users;
grant select on public.users to anon, authenticated;

-- 4) Storage: allow uploads + reads on the existing public buckets
--    (message attachments -> files, avatars -> avatars / default fallback).
drop policy if exists "local_dev storage read"   on storage.objects;
drop policy if exists "local_dev storage insert" on storage.objects;
create policy "local_dev storage read" on storage.objects
  for select to anon, authenticated
  using (bucket_id in ('files', 'avatars', 'default'));
create policy "local_dev storage insert" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id in ('files', 'avatars', 'default'));

-- 5) Realtime: public.messages is ALREADY in the supabase_realtime publication.
--    No ALTER PUBLICATION needed (confirmed via pg_publication_tables).
