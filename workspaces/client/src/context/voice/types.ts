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
  /** Last heartbeat (ISO). Used to hide participants whose tab crashed/closed. */
  joinedAt?: string;
  /** True while this participant is sharing their screen (video track present). */
  sharing?: boolean;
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
  /** peerId -> remote SCREEN MediaStream (video), shown in the ScreenShareStage. */
  screenStreams: Record<string, MediaStream>;
  /** Our own screen capture, for the local self-preview tile. */
  localScreenStream: MediaStream | null;
  /** True while WE are sharing our screen. */
  isScreenSharing: boolean;
  join: (channel: Channel) => Promise<void>;
  leave: () => void;
  toggleMute: () => void;
  /** Capture the screen (getDisplayMedia) and push it to every peer. */
  startScreenShare: () => Promise<void>;
  /** Stop sharing: stop capture, remove the track from peers, renegotiate. */
  stopScreenShare: () => void;
}
