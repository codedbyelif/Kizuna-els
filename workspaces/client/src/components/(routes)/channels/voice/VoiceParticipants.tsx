"use client";

import { Mic, MicOff, ScreenShare } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useVoice } from "@/context/voice/VoiceProvider";

/**
 * Inline list of participants in a voice channel, shown under that channel's
 * row in the sidebar (Discord style). Avatars get a green ring while speaking.
 */
export function VoiceParticipants({ channelId }: { channelId: number }) {
  const { connectedChannelId, participants, roomParticipants } = useVoice();

  // Prefer our own live participant list for the channel we're connected to
  // (it carries speaking state); otherwise show the roster from the global
  // watcher so occupants are visible before joining.
  const list =
    connectedChannelId === channelId
      ? participants
      : roomParticipants[channelId] || [];

  if (list.length === 0) return null;

  return (
    <ul className="ml-7 mt-0.5 space-y-0.5">
      {list.map((p) => (
        <li
          key={p.peerId}
          className="flex items-center gap-2 rounded-md px-2 py-1 text-sm"
        >
          <Avatar
            className={`h-6 w-6 transition-shadow ${
              p.muted
                ? "opacity-50"
                : p.speaking
                  ? "ring-2 ring-green-500 ring-offset-1 ring-offset-sidebar"
                  : ""
            }`}
          >
            <AvatarImage src={p.photo_url} alt={p.username} />
            <AvatarFallback className="text-[10px]">
              {p.username.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <span
            className={`flex-1 truncate ${
              p.muted
                ? "text-muted-foreground/60"
                : p.isLocal
                  ? "font-medium"
                  : "text-foreground/80"
            }`}
          >
            {p.username}
          </span>
          {p.sharing && (
            <ScreenShare className="h-4 w-4 shrink-0 text-green-500" />
          )}
          {p.muted ? (
            <MicOff className="h-4 w-4 shrink-0 text-red-500" />
          ) : (
            <Mic className="h-4 w-4 shrink-0 text-muted-foreground/50" />
          )}
        </li>
      ))}
    </ul>
  );
}
