-- Screen sharing (ekran yansıtma) over the existing voice mesh. The screen
-- video track rides the existing per-peer RTCPeerConnections (renegotiation),
-- so no new tables or signaling kinds are needed — the receiver discriminates
-- the screen from the mic by track.kind === 'video' (mic is audio-only).
--
-- This column is only a UI hint so the sidebar roster can show a "sharing"
-- badge for participants even before their first video frame arrives. The
-- authoritative screen state on each client still comes from the WebRTC
-- ontrack / track-ended events.
--
-- NOTE: voice_signals.kind keeps its CHECK (offer/answer/ice) — screen sharing
-- reuses those kinds for renegotiation and adds no new kind.
--
-- Idempotent.

alter table public.voice_participants
  add column if not exists sharing boolean not null default false;
