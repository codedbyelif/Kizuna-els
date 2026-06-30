-- Pinned messages: admins (manage_messages) can pin a message in a channel.
-- Pinned messages show in a per-channel "pinned" list. Idempotent.

alter table public.messages
  add column if not exists pinned boolean not null default false;
