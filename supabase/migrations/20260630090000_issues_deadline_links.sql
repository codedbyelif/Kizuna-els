-- Extend issues with a deadline date and a list of attachment links (URLs).
-- Idempotent.

alter table public.issues
  add column if not exists deadline date;

alter table public.issues
  add column if not exists links text[] not null default '{}'::text[];
