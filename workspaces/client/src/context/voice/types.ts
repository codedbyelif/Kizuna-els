import { Channel } from "@shared/types";

export interface VoiceParticipant {
  /** unique per browser connection: `${userId}::${uuid}` */
  peerId: string;
  userId: string;
  username: string;
  photo_url: string;
  muted: boolean;
  speaking: boolean;
  isLocal: boolean;
}

/** Presence payload tracked on the voice room channel (key = peerId). */
export interface VoicePresence {
  peerId: string;
  userId: string;
  username: string;
  photo_url: string;
  muted: boolean;
}

/** Signaling messages carried over Supabase Realtime broadcast. */
export type VoiceSignal =
  | { from: string; to: string; sdp: RTCSessionDescriptionInit; kind: "offer" }
  | { from: string; to: string; sdp: RTCSessionDescriptionInit; kind: "answer" }
  | { from: string; to: string; candidate: RTCIceCandidateInit; kind: "ice" };

export interface VoiceContextType {
  connectedChannelId: number | null;
  muted: boolean;
  participants: VoiceParticipant[];
  /**
   * Everyone in every voice channel, keyed by channel id — so a channel's
   * occupants are visible in the sidebar even before you join it.
   */
  roomParticipants: Record<number, VoiceParticipant[]>;
  /** peerId -> remote MediaStream, consumed by RemoteAudio */
  remoteStreams: Record<string, MediaStream>;
  join: (channel: Channel) => Promise<void>;
  leave: () => void;
  toggleMute: () => void;
}
