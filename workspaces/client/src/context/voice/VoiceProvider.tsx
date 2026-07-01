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
}

// Connected clients refresh their row on this cadence so the sweep can tell a
// truly-abandoned row (crashed tab) from a live one. The UI does NOT hide by
// heartbeat age — participants only disappear on a real DELETE or when the
// sweep removes a very old (>2 min) abandoned row.
const HEARTBEAT_MS = 5000;

/**
 * Voice channels via postgres_changes (NOT Supabase presence/broadcast, which
 * are unreliable on this self-hosted stack). Membership lives in
 * public.voice_participants and WebRTC signaling in public.voice_signals; both
 * tables are in the realtime publication so every client gets change events.
 */
export function VoiceProvider({ children }: { children: React.ReactNode }) {
  const { currentUser } = useGlobalContext();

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

  const sb = () => supabaseRef.current;

  // ---- rebuild participants state from the known rows + speaking flags ----
  const rebuild = useCallback(() => {
    const list: VoiceParticipant[] = Object.values(rowsRef.current).map(
      (r) => ({
        peerId: r.peer_id,
        userId: r.user_id,
        username: r.username,
        photo_url: r.photo_url || "",
        muted: r.muted,
        speaking: speakingRef.current[r.peer_id] || false,
        isLocal: r.peer_id === peerIdRef.current,
      }),
    );
    setParticipants(list);
  }, []);

  const setSpeaking = useCallback(
    (peerId: string, speaking: boolean) => {
      if (speakingRef.current[peerId] === speaking) return;
      speakingRef.current[peerId] = speaking;
      rebuild();
    },
    [rebuild],
  );

  // ---- WebRTC peer management ----
  const closePeer = useCallback((remoteId: string) => {
    peersRef.current[remoteId]?.close();
    delete peersRef.current[remoteId];
    delete pendingCandidatesRef.current[remoteId];
    detectorsRef.current[remoteId]?.stop();
    delete detectorsRef.current[remoteId];
    delete speakingRef.current[remoteId];
    setRemoteStreams((prev) => {
      const next = { ...prev };
      delete next[remoteId];
      return next;
    });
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

      pc.onicecandidate = (e) => {
        if (e.candidate) sendSignal(remoteId, "ice", e.candidate.toJSON());
      };
      pc.ontrack = (e) => {
        const [stream] = e.streams;
        if (!stream) return;
        setRemoteStreams((prev) => ({ ...prev, [remoteId]: stream }));
        detectorsRef.current[remoteId]?.stop();
        detectorsRef.current[remoteId] = createSpeakingDetector(stream, (sp) =>
          setSpeaking(remoteId, sp),
        );
      };
      pc.onconnectionstatechange = () => {
        if (
          pc.connectionState === "failed" ||
          pc.connectionState === "closed"
        ) {
          closePeer(remoteId);
        }
      };
      return pc;
    },
    [sendSignal, setSpeaking, closePeer],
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
          await pc.setRemoteDescription(row.payload);
          await flushCandidates(from);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendSignal(from, "answer", answer);
        } else if (row.kind === "answer") {
          const pc = peersRef.current[from];
          if (pc) {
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

    const pid = peerIdRef.current;
    const cid = channelIdRef.current;
    if (subRef.current) {
      sb().removeChannel(subRef.current);
      subRef.current = null;
    }
    // DB cleanup: remove ALL of this user's rows (current peer + any ghosts
    // left by earlier tabs/refreshes) so we never appear stuck in a channel.
    const uid = currentUser?.user.id;
    if (uid) {
      sb().from("voice_participants").delete().eq("user_id", uid);
    } else if (pid) {
      sb().from("voice_participants").delete().eq("peer_id", pid);
    }
    if (pid) sb().from("voice_signals").delete().eq("to_peer", pid);

    peerIdRef.current = "";
    channelIdRef.current = null;
    mutedRef.current = false;
    setMuted(false);
    setParticipants([]);
    setRemoteStreams({});
    setConnectedChannelId(null);
    void cid;
  }, [currentUser]);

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

  // Global roster: watch ALL voice_participants so each voice channel's
  // occupants show in the sidebar even for users who haven't joined it.
  useEffect(() => {
    const client = supabaseRef.current;
    const allRows: Record<string, ParticipantRow> = {};

    const publish = () => {
      const grouped: Record<number, VoiceParticipant[]> = {};
      Object.values(allRows).forEach((r) => {
        // Show everyone present. A participant only leaves the list on a real
        // DELETE (they left / closed the tab) or when the sweep removes a very
        // old abandoned row. We intentionally do NOT hide by heartbeat age, so
        // a live but idle/background user is never wrongly dropped.
        (grouped[r.channel_id] ||= []).push({
          peerId: r.peer_id,
          userId: r.user_id,
          username: r.username,
          photo_url: r.photo_url || "",
          muted: r.muted,
          speaking: speakingRef.current[r.peer_id] || false,
          isLocal: r.peer_id === peerIdRef.current,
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

    // Periodic sweep: re-render so stale ghosts fade from OUR UI (STALE_MS),
    // and hard-delete only VERY old rows (>2 min) — far beyond any throttled
    // heartbeat, so we never evict a live participant, but abandoned rows from
    // crashed tabs still self-heal.
    const sweep = setInterval(() => {
      const ancient = new Date(Date.now() - 120000).toISOString();
      client.from("voice_participants").delete().lt("joined_at", ancient);
      publish();
    }, 5000);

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
        sb().from("voice_participants").delete().eq("peer_id", pid);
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
        join,
        leave,
        toggleMute,
      }}
    >
      {children}
      {Object.entries(remoteStreams).map(([peerId, stream]) => (
        <RemoteAudio key={peerId} stream={stream} />
      ))}
    </VoiceContext.Provider>
  );
}
