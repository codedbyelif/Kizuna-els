"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createSupabaseClient } from "@shared/supabase/createClient";
import { Channel } from "@shared/types";
import { useGlobalContext } from "@/context/GlobalContext";
import { toast } from "@/components/ui/use-toast";
import {
  createSpeakingDetector,
  SpeakingDetector,
} from "./useSpeakingDetector";
import { RemoteAudio } from "@/components/(routes)/channels/voice/RemoteAudio";
import { VoiceContextType, VoiceParticipant } from "./types";

const VoiceContext = createContext<VoiceContextType | null>(null);

export const useVoice = () => {
  const ctx = useContext(VoiceContext);
  if (!ctx) throw new Error("useVoice must be used within a VoiceProvider");
  return ctx;
};

const ICE_SERVERS: RTCConfiguration = {
  // STUN only — no TURN, so symmetric-NAT / strict networks may fail to connect.
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

// crypto.randomUUID exists only in secure contexts (HTTPS/localhost). Over
// plain http://<lan-ip> it's undefined, so fall back to a simple random id.
function randomId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    /* fall through */
  }
  return `${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}-${Math.random().toString(36).slice(2, 10)}`;
}

interface ParticipantRow {
  peer_id: string;
  channel_id: number;
  user_id: string;
  username: string;
  photo_url: string | null;
  muted: boolean;
  joined_at?: string;
  sharing?: boolean;
}

// Connected clients refresh their row on this cadence. The UI does NOT hide by
// heartbeat age (background tabs throttle timers, so a live participant's
// heartbeat legitimately falls behind) — participants disappear only on a real
// DELETE: explicit leave, tab close, or a peer connection going failed/closed.
const HEARTBEAT_MS = 5000;

// Last-resort backstop for the periodic sweep: only rows this old are hard-
// deleted. Deliberately large (10 min) so a merely backgrounded-but-connected
// participant is NEVER evicted; real crash cleanup happens via connection
// failure (closePeer), not this timer.
const ABANDONED_MS = 600000;

/**
 * Voice channels via postgres_changes (NOT Supabase presence/broadcast, which
 * are unreliable on this self-hosted stack). Membership lives in
 * public.voice_participants and WebRTC signaling in public.voice_signals; both
 * tables are in the realtime publication so every client gets change events.
 */
export function VoiceProvider({ children }: { children: React.ReactNode }) {
  const { currentUser } = useGlobalContext();
  // Always-current handle to currentUser, so leave()'s DB cleanup never runs
  // against a stale closure (which previously left orphaned rows on leave).
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;

  const [connectedChannelId, setConnectedChannelId] = useState<number | null>(
    null,
  );
  const [muted, setMuted] = useState(false);
  const [participants, setParticipants] = useState<VoiceParticipant[]>([]);
  // Everyone in every voice channel (for the sidebar, even before you join).
  const [roomParticipants, setRoomParticipants] = useState<
    Record<number, VoiceParticipant[]>
  >({});
  const [remoteStreams, setRemoteStreams] = useState<
    Record<string, MediaStream>
  >({});
  // Screen sharing: remote screens (peerId -> screen MediaStream) shown in the
  // stage, our own capture for the self-preview, and whether we're sharing.
  const [screenStreams, setScreenStreams] = useState<
    Record<string, MediaStream>
  >({});
  const [localScreenStream, setLocalScreenStream] =
    useState<MediaStream | null>(null);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  const supabaseRef = useRef(createSupabaseClient());
  const subRef = useRef<RealtimeChannel | null>(null);
  const peerIdRef = useRef<string>("");
  const channelIdRef = useRef<number | null>(null);
  const peersRef = useRef<Record<string, RTCPeerConnection>>({});
  const pendingCandidatesRef = useRef<Record<string, RTCIceCandidateInit[]>>(
    {},
  );
  const localStreamRef = useRef<MediaStream | null>(null);
  const detectorsRef = useRef<Record<string, SpeakingDetector>>({});
  const speakingRef = useRef<Record<string, boolean>>({});
  const mutedRef = useRef(false);
  const rowsRef = useRef<Record<string, ParticipantRow>>({});
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Stable handle to the latest rebuild(), so callbacks created before rebuild
  // (e.g. the screen ontrack handler) can refresh the participant list.
  const rebuildRef = useRef<() => void>(() => {});

  // ---- screen-sharing refs ----
  // Our captured getDisplayMedia stream (video [+ audio]); kept as its OWN
  // MediaStream, NEVER merged into localStreamRef (the mic), so the receiver
  // sees it as a distinct e.streams[0] and mic/screen never collide.
  const screenStreamRef = useRef<MediaStream | null>(null);
  // peerId -> the RTCRtpSender for our screen track, so we can removeTrack.
  const screenSenderRef = useRef<Record<string, RTCRtpSender>>({});
  // peerId -> is that peer currently sharing (for the roster/list badge).
  const sharingRef = useRef<Record<string, boolean>>({});
  // Perfect-negotiation bookkeeping for renegotiation glare handling.
  const makingOfferRef = useRef<Record<string, boolean>>({});

  const sb = () => supabaseRef.current;

  // ---- rebuild participants state from the known rows + speaking flags ----
  // Show every known row. We do NOT hide by heartbeat age: browsers throttle
  // background-tab timers (down to ~1/min or suspended), so a live-but-idle
  // participant's heartbeat legitimately falls behind. A participant leaves the
  // list only on a real DELETE — explicit leave, tab close (pagehide), or a
  // WebRTC connection that goes failed/closed (crash), which removes their row.
  const rebuild = useCallback(() => {
    const list: VoiceParticipant[] = Object.values(rowsRef.current).map((r) => ({
      peerId: r.peer_id,
      userId: r.user_id,
      username: r.username,
      photo_url: r.photo_url || "",
      muted: r.muted,
      speaking: speakingRef.current[r.peer_id] || false,
      isLocal: r.peer_id === peerIdRef.current,
      joinedAt: r.joined_at,
      sharing: sharingRef.current[r.peer_id] || false,
    }));
    setParticipants(list);
  }, []);
  rebuildRef.current = rebuild;

  const setSpeaking = useCallback(
    (peerId: string, speaking: boolean) => {
      if (speakingRef.current[peerId] === speaking) return;
      speakingRef.current[peerId] = speaking;
      rebuild();
    },
    [rebuild],
  );

  // ---- WebRTC peer management ----
  // purgeRow=true means this peer's connection genuinely FAILED (crash / network
  // drop), so we also delete their DB row — the reliable crash detector that
  // replaces heartbeat-age eviction. On our own normal teardown (leave/close),
  // purgeRow stays false so we don't delete a peer who is still alive.
  const closePeer = useCallback((remoteId: string, purgeRow = false) => {
    peersRef.current[remoteId]?.close();
    delete peersRef.current[remoteId];
    delete pendingCandidatesRef.current[remoteId];
    detectorsRef.current[remoteId]?.stop();
    delete detectorsRef.current[remoteId];
    delete speakingRef.current[remoteId];
    delete screenSenderRef.current[remoteId];
    delete sharingRef.current[remoteId];
    delete makingOfferRef.current[remoteId];
    if (purgeRow) {
      // Idempotent; if several surviving peers detect the failure they all try,
      // and the resulting DELETE event propagates the removal to everyone.
      // .then() fires the request (Supabase builders are lazy thenables).
      void sb()
        .from("voice_participants")
        .delete()
        .eq("peer_id", remoteId)
        .then(() => {});
    }
    setRemoteStreams((prev) => {
      const next = { ...prev };
      delete next[remoteId];
      return next;
    });
    setScreenStreams((prev) => {
      const next = { ...prev };
      delete next[remoteId];
      return next;
    });
  }, []);

  // A remote peer stopped sharing (their video track ended/muted, or we tore
  // the peer down): drop their screen tile.
  const clearRemoteScreen = useCallback((remoteId: string) => {
    delete sharingRef.current[remoteId];
    setScreenStreams((prev) => {
      const next = { ...prev };
      delete next[remoteId];
      return next;
    });
    rebuildRef.current();
  }, []);

  const sendSignal = useCallback(
    async (toPeer: string, kind: "offer" | "answer" | "ice", payload: any) => {
      const channelId = channelIdRef.current;
      if (channelId == null) return;
      await sb()
        .from("voice_signals")
        .insert({
          channel_id: channelId,
          from_peer: peerIdRef.current,
          to_peer: toPeer,
          kind,
          payload,
        });
    },
    [],
  );

  const createPeerConnection = useCallback(
    (remoteId: string) => {
      if (peersRef.current[remoteId]) return peersRef.current[remoteId];
      const pc = new RTCPeerConnection(ICE_SERVERS);
      peersRef.current[remoteId] = pc;

      localStreamRef.current
        ?.getTracks()
        .forEach((t) => pc.addTrack(t, localStreamRef.current!));

      // If we're ALREADY sharing when this peer connects (they joined mid-share),
      // include our screen track in the initial offer — no separate
      // renegotiation needed for late joiners.
      if (screenStreamRef.current) {
        const [vtrack] = screenStreamRef.current.getVideoTracks();
        if (vtrack) {
          screenSenderRef.current[remoteId] = pc.addTrack(
            vtrack,
            screenStreamRef.current,
          );
        }
      }

      pc.onicecandidate = (e) => {
        if (e.candidate) sendSignal(remoteId, "ice", e.candidate.toJSON());
      };
      pc.ontrack = (e) => {
        const [stream] = e.streams;
        if (!stream) return;
        // Route by track kind: mic is always audio-only, so a VIDEO track on a
        // peer connection is that peer's screen share. Keep it on its own
        // screenStreams slot (distinct MediaStream object) so it never collides
        // with the mic stream in remoteStreams.
        if (e.track.kind === "video") {
          setScreenStreams((prev) => ({ ...prev, [remoteId]: stream }));
          sharingRef.current[remoteId] = true;
          rebuildRef.current();
          // Teardown triggers differ across browsers — handle both.
          e.track.onended = () => clearRemoteScreen(remoteId);
          e.track.onmute = () => clearRemoteScreen(remoteId);
          return;
        }
        setRemoteStreams((prev) => ({ ...prev, [remoteId]: stream }));
        detectorsRef.current[remoteId]?.stop();
        detectorsRef.current[remoteId] = createSpeakingDetector(stream, (sp) =>
          setSpeaking(remoteId, sp),
        );
      };
      pc.onconnectionstatechange = () => {
        // "failed" = genuine loss (peer crashed/dropped): tear down AND delete
        // their row so everyone's roster clears. "closed" = local teardown, no
        // row purge. "disconnected" is often transient — let ICE try to recover.
        if (pc.connectionState === "failed") {
          closePeer(remoteId, true);
        } else if (pc.connectionState === "closed") {
          closePeer(remoteId);
        }
      };
      return pc;
    },
    [sendSignal, setSpeaking, closePeer, clearRemoteScreen],
  );

  const flushCandidates = useCallback(async (remoteId: string) => {
    const pc = peersRef.current[remoteId];
    const pending = pendingCandidatesRef.current[remoteId];
    if (!pc || !pending) return;
    for (const c of pending) {
      try {
        await pc.addIceCandidate(c);
      } catch {
        /* ignore */
      }
    }
    delete pendingCandidatesRef.current[remoteId];
  }, []);

  // Offer to a peer if we're the deterministic initiator (greater peerId).
  const maybeOffer = useCallback(
    async (remoteId: string) => {
      if (peersRef.current[remoteId]) return;
      if (peerIdRef.current > remoteId) {
        const pc = createPeerConnection(remoteId);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        sendSignal(remoteId, "offer", offer);
      } else {
        createPeerConnection(remoteId);
      }
    },
    [createPeerConnection, sendSignal],
  );

  // Re-negotiate an ALREADY-connected peer after adding/removing the screen
  // track. Unlike maybeOffer (create-once at connect), this fires a fresh
  // offer on a live connection. Glare (both sides re-offering at once) is
  // resolved by the perfect-negotiation logic in handleSignal's offer branch,
  // using the same greater-peerId = impolite ordering as maybeOffer.
  const renegotiate = useCallback(
    async (remoteId: string) => {
      const pc = peersRef.current[remoteId];
      if (!pc) return;
      try {
        makingOfferRef.current[remoteId] = true;
        const offer = await pc.createOffer();
        // State may have changed while awaiting; only offer from stable.
        if (pc.signalingState !== "stable") return;
        await pc.setLocalDescription(offer);
        sendSignal(remoteId, "offer", pc.localDescription);
      } catch {
        /* ignore */
      } finally {
        makingOfferRef.current[remoteId] = false;
      }
    },
    [sendSignal],
  );

  // ---- handle an incoming signal addressed to us ----
  const handleSignal = useCallback(
    async (row: {
      id: number;
      from_peer: string;
      to_peer: string;
      kind: string;
      payload: any;
    }) => {
      if (row.to_peer !== peerIdRef.current) return;
      const from = row.from_peer;
      try {
        if (row.kind === "offer") {
          const pc = createPeerConnection(from);
          // Perfect negotiation: the lesser-peerId side is "polite" and yields
          // on a collision; the greater-peerId side is "impolite" and its own
          // offer wins. This matches maybeOffer's initiator rule, so exactly
          // one side rolls back when both re-offer (screen add/remove glare).
          const polite = peerIdRef.current < from;
          const collision =
            makingOfferRef.current[from] || pc.signalingState !== "stable";
          if (collision && !polite) {
            // Impolite: ignore the incoming offer, keep ours. Drop the row.
          } else {
            if (collision && polite) {
              // Polite: roll our offer back, then accept theirs.
              await Promise.all([
                pc.setLocalDescription({ type: "rollback" } as any),
                pc.setRemoteDescription(row.payload),
              ]);
            } else {
              await pc.setRemoteDescription(row.payload);
            }
            await flushCandidates(from);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            sendSignal(from, "answer", answer);
          }
        } else if (row.kind === "answer") {
          const pc = peersRef.current[from];
          // Only apply an answer if we're actually awaiting one; after a glare
          // rollback we may no longer be in have-local-offer.
          if (pc && pc.signalingState === "have-local-offer") {
            await pc.setRemoteDescription(row.payload);
            await flushCandidates(from);
          }
        } else if (row.kind === "ice") {
          const pc = peersRef.current[from];
          if (pc && pc.remoteDescription) {
            await pc.addIceCandidate(row.payload);
          } else {
            (pendingCandidatesRef.current[from] ||= []).push(row.payload);
          }
        }
      } catch {
        /* ignore malformed signal */
      }
      // Consume the signal so it isn't reprocessed and the table stays small.
      await sb().from("voice_signals").delete().eq("id", row.id);
    },
    [createPeerConnection, flushCandidates, sendSignal],
  );

  // ---- reconcile participant rows -> peers ----
  const reconcilePeers = useCallback(() => {
    const remoteIds = Object.keys(rowsRef.current).filter(
      (id) => id !== peerIdRef.current,
    );
    // New peers: establish a connection.
    remoteIds.forEach((id) => {
      if (!peersRef.current[id]) maybeOffer(id);
    });
    // Gone peers: tear down.
    Object.keys(peersRef.current).forEach((id) => {
      if (!rowsRef.current[id]) closePeer(id);
    });
  }, [maybeOffer, closePeer]);

  const leave = useCallback(() => {
    // Capture identifiers BEFORE clearing refs — leave() may run more than once
    // (toggle + unmount, StrictMode), and a second run with cleared refs must
    // not skip the DB cleanup. peerId embeds the userId as `${userId}::${uuid}`.
    const pid = peerIdRef.current;
    const uid =
      currentUserRef.current?.user.id || (pid ? pid.split("::")[0] : "");

    // Stop screen capture first so the OS "sharing" indicator clears at once.
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    screenSenderRef.current = {};
    sharingRef.current = {};
    makingOfferRef.current = {};

    Object.values(detectorsRef.current).forEach((d) => d.stop());
    detectorsRef.current = {};
    Object.values(peersRef.current).forEach((pc) => pc.close());
    peersRef.current = {};
    pendingCandidatesRef.current = {};
    speakingRef.current = {};
    rowsRef.current = {};
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;

    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }

    const cid = channelIdRef.current;
    if (subRef.current) {
      sb().removeChannel(subRef.current);
      subRef.current = null;
    }
    // DB cleanup: remove ALL of this user's rows (current peer + any ghosts
    // left by earlier tabs/refreshes) so we never appear stuck in a channel.
    // Delete by user_id (catches every peer of this user) AND by peer_id as a
    // guaranteed fallback if user_id couldn't be resolved.
    //
    // IMPORTANT: Supabase query builders are LAZY (thenables) — the HTTP request
    // only fires when the builder is awaited or .then()'d. leave() is sync, so
    // we MUST attach .then() or the DELETE never leaves the browser (this was
    // the "I leave but still appear in the channel" bug).
    if (uid) {
      void sb()
        .from("voice_participants")
        .delete()
        .eq("user_id", uid)
        .then(() => {});
    }
    if (pid) {
      void sb()
        .from("voice_participants")
        .delete()
        .eq("peer_id", pid)
        .then(() => {});
      void sb()
        .from("voice_signals")
        .delete()
        .eq("to_peer", pid)
        .then(() => {});
    }

    peerIdRef.current = "";
    channelIdRef.current = null;
    mutedRef.current = false;
    setMuted(false);
    setParticipants([]);
    setRemoteStreams({});
    setScreenStreams({});
    setLocalScreenStream(null);
    setIsScreenSharing(false);
    setConnectedChannelId(null);
    void cid;
    // Stable identity: reads currentUser via ref, so leave() never needs to be
    // re-created and can't capture a stale user.
  }, []);

  const join = useCallback(
    async (channel: Channel) => {
      if (!currentUser) return;

      const perms = channel.channel_permissions as
        | { join_vc?: boolean }
        | undefined;
      if (perms && perms.join_vc === false) {
        toast({ title: "Bu sesli kanala katılma iznin yok.", variant: "destructive" });
        return;
      }

      if (connectedChannelId === channel.id) {
        leave();
        return;
      }
      if (subRef.current) leave();

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        toast({
          title: "Mikrofon kullanılamıyor",
          description:
            "Tarayıcı mikrofona yalnızca HTTPS veya localhost üzerinden izin verir.",
          variant: "destructive",
        });
        return;
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: false,
        });
      } catch (err) {
        const name = (err as DOMException)?.name;
        toast({
          title:
            name === "NotAllowedError"
              ? "Mikrofon izni reddedildi."
              : "Mikrofona erişilemedi.",
          variant: "destructive",
        });
        return;
      }

      const peerId = `${currentUser.user.id}::${randomId()}`;
      peerIdRef.current = peerId;
      channelIdRef.current = channel.id;
      localStreamRef.current = stream;
      mutedRef.current = false;

      detectorsRef.current[peerId] = createSpeakingDetector(stream, (sp) =>
        setSpeaking(peerId, mutedRef.current ? false : sp),
      );

      // Insert our participant row.
      const myRow: ParticipantRow = {
        peer_id: peerId,
        channel_id: channel.id,
        user_id: currentUser.user.id,
        username: currentUser.user.username,
        photo_url: currentUser.user.photo_url,
        muted: false,
        joined_at: new Date().toISOString(),
      };
      rowsRef.current[peerId] = myRow;
      rebuild();
      setConnectedChannelId(channel.id);

      // Remove any rows this user left behind (previous tabs / refreshes that
      // didn't clean up) so a user shows up exactly once per channel, then add
      // our fresh row.
      await sb()
        .from("voice_participants")
        .delete()
        .eq("user_id", currentUser.user.id);
      await sb().from("voice_participants").insert(myRow);

      // Heartbeat: keep our row fresh so other clients know we're still here.
      heartbeatRef.current = setInterval(() => {
        sb()
          .from("voice_participants")
          .update({ joined_at: new Date().toISOString() })
          .eq("peer_id", peerId);
      }, HEARTBEAT_MS);

      // Load everyone already in the channel.
      const { data: existing } = await sb()
        .from("voice_participants")
        .select("*")
        .eq("channel_id", channel.id);
      (existing as ParticipantRow[] | null)?.forEach((r) => {
        rowsRef.current[r.peer_id] = r;
      });
      rebuild();
      reconcilePeers();

      // Subscribe to participant + signal changes for this channel via
      // postgres_changes (reliable here, unlike presence).
      const sub = sb()
        .channel(`voiceroom:${channel.id}:${peerId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "voice_participants",
            filter: `channel_id=eq.${channel.id}`,
          },
          (payload: any) => {
            if (payload.eventType === "DELETE") {
              const gone = payload.old?.peer_id;
              if (gone) {
                delete rowsRef.current[gone];
                closePeer(gone);
                rebuild();
              }
              return;
            }
            const r = payload.new as ParticipantRow;
            rowsRef.current[r.peer_id] = r;
            rebuild();
            reconcilePeers();
          },
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "voice_signals",
            filter: `to_peer=eq.${peerId}`,
          },
          (payload: any) => handleSignal(payload.new),
        )
        .subscribe();
      subRef.current = sub;
    },
    [
      currentUser,
      connectedChannelId,
      leave,
      rebuild,
      reconcilePeers,
      closePeer,
      handleSignal,
      setSpeaking,
    ],
  );

  const toggleMute = useCallback(async () => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    localStreamRef.current?.getAudioTracks().forEach((t) => (t.enabled = !next));
    if (next) setSpeaking(peerIdRef.current, false);
    const pid = peerIdRef.current;
    if (pid) {
      if (rowsRef.current[pid]) rowsRef.current[pid].muted = next;
      rebuild();
      await sb()
        .from("voice_participants")
        .update({ muted: next })
        .eq("peer_id", pid);
    }
  }, [rebuild, setSpeaking]);

  // ---- screen sharing ----
  const stopScreenShare = useCallback(() => {
    const stream = screenStreamRef.current;
    if (!stream) return;
    stream.getTracks().forEach((t) => t.stop()); // release the OS capture
    screenStreamRef.current = null;
    setLocalScreenStream(null);
    setIsScreenSharing(false);
    delete sharingRef.current[peerIdRef.current];
    rebuild();

    // Remove our screen track from every peer and renegotiate so the remote
    // m-line goes inactive and their screen tile clears.
    Object.entries(peersRef.current).forEach(([remoteId, pc]) => {
      const sender = screenSenderRef.current[remoteId];
      if (sender) {
        try {
          pc.removeTrack(sender);
        } catch {
          /* ignore */
        }
        delete screenSenderRef.current[remoteId];
        renegotiate(remoteId);
      }
    });

    const pid = peerIdRef.current;
    if (pid) {
      void sb()
        .from("voice_participants")
        .update({ sharing: false })
        .eq("peer_id", pid)
        .then(() => {});
    }
  }, [rebuild, renegotiate]);

  const startScreenShare = useCallback(async () => {
    if (channelIdRef.current == null) return; // must be in a call
    if (screenStreamRef.current) return; // already sharing
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getDisplayMedia
    ) {
      toast({
        title: "Ekran paylaşımı kullanılamıyor",
        description:
          "Tarayıcı ekran paylaşımına yalnızca HTTPS veya localhost üzerinden izin verir.",
        variant: "destructive",
      });
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true, // capture system/tab audio when the browser allows it
      });
    } catch (err) {
      const name = (err as DOMException)?.name;
      // Cancelling the picker throws NotAllowedError — stay silent for that.
      if (name !== "NotAllowedError") {
        toast({ title: "Ekran paylaşılamadı.", variant: "destructive" });
      }
      return;
    }

    screenStreamRef.current = stream;
    setLocalScreenStream(stream);
    setIsScreenSharing(true);
    sharingRef.current[peerIdRef.current] = true;
    rebuild();

    const [vtrack] = stream.getVideoTracks();
    // Native browser "Stop sharing" button ends the track — sync our state.
    if (vtrack) vtrack.onended = () => stopScreenShare();

    // Push the screen track to every existing peer + renegotiate.
    if (vtrack) {
      Object.entries(peersRef.current).forEach(([remoteId, pc]) => {
        screenSenderRef.current[remoteId] = pc.addTrack(vtrack, stream);
        renegotiate(remoteId);
      });
    }

    const pid = peerIdRef.current;
    if (pid) {
      await sb()
        .from("voice_participants")
        .update({ sharing: true })
        .eq("peer_id", pid);
    }
  }, [rebuild, renegotiate, stopScreenShare]);

  // Global roster: watch ALL voice_participants so each voice channel's
  // occupants show in the sidebar even for users who haven't joined it.
  useEffect(() => {
    const client = supabaseRef.current;
    const allRows: Record<string, ParticipantRow> = {};

    const publish = () => {
      const grouped: Record<number, VoiceParticipant[]> = {};
      // Show every present row. We do NOT hide by heartbeat age — background-tab
      // timer throttling makes a live participant's heartbeat fall behind, so
      // age is not a liveness signal. Rows leave only on a real DELETE.
      Object.values(allRows).forEach((r) => {
        const isLocal = r.peer_id === peerIdRef.current;
        (grouped[r.channel_id] ||= []).push({
          peerId: r.peer_id,
          userId: r.user_id,
          username: r.username,
          photo_url: r.photo_url || "",
          muted: r.muted,
          speaking: speakingRef.current[r.peer_id] || false,
          isLocal,
          joinedAt: r.joined_at,
          sharing: r.sharing || false,
        });
      });
      setRoomParticipants(grouped);
    };

    const load = async () => {
      const { data } = await client.from("voice_participants").select("*");
      (data as ParticipantRow[] | null)?.forEach((r) => {
        allRows[r.peer_id] = r;
      });
      publish();
    };
    load();

    const sub = client
      .channel("voice-roster")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "voice_participants" },
        (payload: any) => {
          if (payload.eventType === "DELETE") {
            const gone = payload.old?.peer_id;
            if (gone) delete allRows[gone];
          } else {
            const r = payload.new as ParticipantRow;
            allRows[r.peer_id] = r;
          }
          publish();
        },
      )
      .subscribe();

    // Last-resort backstop only: hard-delete rows older than ABANDONED_MS.
    // Crash cleanup is normally driven by WebRTC connection failure (closePeer
    // deletes the row), NOT by heartbeat age — because background-tab timer
    // throttling makes a LIVE participant's heartbeat fall behind by a minute
    // or more. ABANDONED_MS is deliberately huge so this never evicts a merely
    // backgrounded-but-connected participant; it only reaps rows no client is
    // refreshing at all (e.g. everyone who could detect the crash also left).
    const sweep = setInterval(() => {
      const ancient = new Date(Date.now() - ABANDONED_MS).toISOString();
      // .then() fires the request — Supabase builders are lazy.
      void client
        .from("voice_participants")
        .delete()
        .lt("joined_at", ancient)
        .then(() => {});
    }, 30000);

    return () => {
      clearInterval(sweep);
      client.removeChannel(sub);
    };
  }, []);

  // Cleanup on unmount + best-effort on tab close.
  useEffect(() => {
    const onUnload = () => {
      const pid = peerIdRef.current;
      if (pid) {
        // Fire-and-forget; navigator.sendBeacon isn't available for supabase,
        // so a normal delete is best-effort (row also clears on next join).
        // .then() fires the request — Supabase builders are lazy thenables.
        void sb()
          .from("voice_participants")
          .delete()
          .eq("peer_id", pid)
          .then(() => {});
      }
    };
    window.addEventListener("pagehide", onUnload);
    return () => {
      window.removeEventListener("pagehide", onUnload);
      leave();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <VoiceContext.Provider
      value={{
        connectedChannelId,
        muted,
        participants,
        roomParticipants,
        remoteStreams,
        screenStreams,
        localScreenStream,
        isScreenSharing,
        join,
        leave,
        toggleMute,
        startScreenShare,
        stopScreenShare,
      }}
    >
      {children}
      {Object.entries(remoteStreams).map(([peerId, stream]) => (
        <RemoteAudio key={peerId} stream={stream} />
      ))}
    </VoiceContext.Provider>
  );
}
