-- FIX: the earlier prune trigger (120s) was deleting LIVE participants.
--
-- Root cause: browsers throttle background-tab timers (setInterval drops to
-- ~1/min or is suspended), so a live-but-idle participant's heartbeat legitimately
-- falls behind. The 120s trigger then deleted them on the next write from anyone
-- — users vanished from voice mid-conversation.
--
-- Crash cleanup is now driven client-side by WebRTC connection failure (a peer
-- whose RTCPeerConnection goes "failed" has its row deleted by the surviving
-- peers). This trigger is demoted to a pure last-resort backstop with a large
-- threshold (10 min) so it can NEVER evict a merely backgrounded-but-connected
-- participant, while still reaping rows that no client is refreshing at all.
--
-- Idempotent.

create or replace function public.prune_stale_voice_participants()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- 600s == client ABANDONED_MS. Far beyond any throttled background heartbeat,
  -- so a live participant is never evicted by age.
  delete from public.voice_participants
  where joined_at < now() - interval '600 seconds';
  return null;
end;
$$;
