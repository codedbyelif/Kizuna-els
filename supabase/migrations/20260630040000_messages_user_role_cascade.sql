-- Removing a user from the server failed when they had sent messages: the
-- messages.user_role_id FK was ON DELETE NO ACTION, so cascade-deleting the
-- user's user_roles row was blocked by their existing messages.
--
-- Fix: ON DELETE CASCADE — removing a user also removes their messages, which
-- matches the "remove from server" intent.
--
-- Idempotent.

alter table public.messages drop constraint if exists messages_user_role_id_fkey;
alter table public.messages add constraint messages_user_role_id_fkey
  foreign key (user_role_id) references public.user_roles(id) on delete cascade;
