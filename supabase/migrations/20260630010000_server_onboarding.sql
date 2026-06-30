-- Gamified first-time setup tutorial for freshly created servers.
--
-- Adds two columns to server_details that track whether the new-server
-- onboarding tutorial has been completed and which individual steps the
-- admin has finished. The client shows a coachmark/checklist tutorial to the
-- first admin while onboarding_completed is false, then hides it permanently.
--
-- Idempotent: safe to run on an already-populated database.

alter table public.server_details
  add column if not exists onboarding_completed boolean not null default false;

alter table public.server_details
  add column if not exists onboarding_steps jsonb not null default '{}'::jsonb;
