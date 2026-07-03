-- Ghost voice participants: a row can be left behind when a tab crashes or
-- closes without firing `pagehide` (sleep, network drop, force-quit). The
-- client-side sweep only runs while SOMEONE has the app open, so an abandoned
-- row could linger indefinitely (observed: a row stuck for >1.5 days), making
-- that user appear stuck in a voice channel.
--
-- This trigger prunes rows whose heartbeat (`joined_at`, refreshed every ~5s by
-- connected clients) is older than the abandoned threshold, on EVERY write to
-- the table. Because every join/heartbeat is a write, the table self-heals the
-- moment anyone interacts with voice — no open browser tab required.
--
-- Idempotent.

create or replace function public.prune_stale_voice_participants()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- 120s == client ABANDONED_MS: ~24 missed 5s heartbeats. Far beyond any
  -- throttled/backgrounded heartbeat, so a live participant is never evicted.
  delete from public.voice_participants
  where joined_at < now() - interval '120 seconds';
  return null; -- AFTER trigger; return value ignored.
end;
$$;

drop trigger if exists trg_prune_stale_voice_participants
  on public.voice_participants;

-- STATEMENT-level (not per-row) so a heartbeat burst prunes at most once per
-- statement, and AFTER so it can't interfere with the triggering write.
create trigger trg_prune_stale_voice_participants
  after insert or update on public.voice_participants
  for each statement
  execute function public.prune_stale_voice_participants();
