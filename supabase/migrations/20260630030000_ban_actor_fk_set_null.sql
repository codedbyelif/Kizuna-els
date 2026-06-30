-- Deleting a user (removing them from the server) failed when that user had
-- acted as an admin in ban records: the banned_by / modified_by foreign keys
-- on bans / channel_bans / *_history were ON DELETE NO ACTION, which blocked
-- the delete with an FK violation (surfaced to the client as a generic error).
--
-- Fix: make the "actor" references ON DELETE SET NULL so deleting an admin
-- keeps the ban itself intact (the banned user stays banned) but clears who
-- performed it. NOT NULL actor columns are made nullable first.
--
-- Idempotent: re-running re-creates the same constraints.

-- Allow null actors (the user who acted may later be deleted).
alter table public.bans            alter column banned_by  drop not null;
alter table public.channel_bans    alter column banned_by  drop not null;
alter table public.ban_history     alter column modified_by drop not null;
alter table public.channel_ban_history alter column modified_by drop not null;

-- bans
alter table public.bans drop constraint if exists bans_banned_by_fkey;
alter table public.bans add constraint bans_banned_by_fkey
  foreign key (banned_by) references auth.users(id) on delete set null;
alter table public.bans drop constraint if exists bans_modified_by_fkey;
alter table public.bans add constraint bans_modified_by_fkey
  foreign key (modified_by) references auth.users(id) on delete set null;

-- channel_bans
alter table public.channel_bans drop constraint if exists channel_bans_banned_by_fkey;
alter table public.channel_bans add constraint channel_bans_banned_by_fkey
  foreign key (banned_by) references auth.users(id) on delete set null;
alter table public.channel_bans drop constraint if exists channel_bans_modified_by_fkey;
alter table public.channel_bans add constraint channel_bans_modified_by_fkey
  foreign key (modified_by) references auth.users(id) on delete set null;

-- ban_history
alter table public.ban_history drop constraint if exists ban_history_modified_by_fkey;
alter table public.ban_history add constraint ban_history_modified_by_fkey
  foreign key (modified_by) references auth.users(id) on delete set null;

-- channel_ban_history
alter table public.channel_ban_history drop constraint if exists channel_ban_history_modified_by_fkey;
alter table public.channel_ban_history add constraint channel_ban_history_modified_by_fkey
  foreign key (modified_by) references auth.users(id) on delete set null;
