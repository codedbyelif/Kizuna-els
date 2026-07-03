"use client";

import { useEffect } from "react";
import {
  Mic,
  MicOff,
  PhoneOff,
  Volume2,
  Signal,
  ScreenShare,
  ScreenShareOff,
} from "lucide-react";
import { useVoice } from "@/context/voice/VoiceProvider";
import { useGlobalContext } from "@/context/GlobalContext";
import { useTranslation } from "@/hooks/useTranslation";

/**
 * Persistent "connected to voice" bar, pinned in the sidebar footer above the
 * user nav. Shows the connected channel, mute toggle, screen-share toggle and
 * leave button. Renders nothing when not connected.
 */
export function VoiceControlBar() {
  const translation = useTranslation();
  const {
    connectedChannelId,
    muted,
    toggleMute,
    leave,
    isScreenSharing,
    startScreenShare,
    stopScreenShare,
    screenStreams,
  } = useVoice();
  const { currentServer, showScreenShare, setShowScreenShare } =
    useGlobalContext();

  // Auto-open the stage in the main area whenever there's a screen to show
  // (ours or a peer's). Setting GlobalContext state from a consumer keeps the
  // Voice and Global providers decoupled.
  const hasScreens = isScreenSharing || Object.keys(screenStreams).length > 0;
  useEffect(() => {
    if (hasScreens) setShowScreenShare(true);
  }, [hasScreens, setShowScreenShare]);

  if (connectedChannelId === null) return null;

  const channel = currentServer?.channels?.find(
    (c) => c.id === connectedChannelId,
  );

  return (
    <div className="mb-1 rounded-lg border border-green-600/30 bg-green-600/10 px-3 py-3">
      <div className="flex items-center gap-2.5">
        <Signal className="h-5 w-5 shrink-0 text-green-500" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-semibold text-green-500">
            {translation("Voice connected")}
          </p>
          <p className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
            <Volume2 className="h-4 w-4 shrink-0" />
            {channel?.channel_name}
          </p>
        </div>
        <button
          type="button"
          onClick={toggleMute}
          title={muted ? translation("Unmute") : translation("Mute")}
          className={`rounded-md p-2 transition-colors hover:bg-secondary ${
            muted ? "text-destructive" : "text-foreground"
          }`}
        >
          {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </button>
        <button
          type="button"
          onClick={isScreenSharing ? stopScreenShare : startScreenShare}
          title={
            isScreenSharing
              ? translation("Stop sharing")
              : translation("Share screen")
          }
          className={`rounded-md p-2 transition-colors hover:bg-secondary ${
            isScreenSharing ? "text-green-500" : "text-foreground"
          }`}
        >
          {isScreenSharing ? (
            <ScreenShareOff className="h-5 w-5" />
          ) : (
            <ScreenShare className="h-5 w-5" />
          )}
        </button>
        {hasScreens && !showScreenShare && (
          <button
            type="button"
            onClick={() => setShowScreenShare(true)}
            title={translation("View screen share")}
            className="rounded-md p-2 text-green-500 transition-colors hover:bg-secondary"
          >
            <ScreenShare className="h-5 w-5" />
          </button>
        )}
        <button
          type="button"
          onClick={leave}
          title={translation("Leave voice")}
          className="rounded-md p-2 text-destructive transition-colors hover:bg-destructive/10"
        >
          <PhoneOff className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
