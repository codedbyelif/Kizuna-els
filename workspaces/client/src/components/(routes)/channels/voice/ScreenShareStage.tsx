"use client";

import { X, ScreenShare } from "lucide-react";
import { useVoice } from "@/context/voice/VoiceProvider";
import { useGlobalContext } from "@/context/GlobalContext";
import { useTranslation } from "@/hooks/useTranslation";
import { RemoteScreen } from "./RemoteScreen";

interface Tile {
  key: string;
  stream: MediaStream;
  username: string;
  isLocal: boolean;
}

/**
 * Main-area "stage" that shows every shared screen in the connected voice
 * channel — the local capture (self-preview, muted) plus each remote peer's
 * screen — in a responsive grid. Supports multiple simultaneous sharers.
 */
export function ScreenShareStage() {
  const {
    screenStreams,
    localScreenStream,
    isScreenSharing,
    participants,
  } = useVoice();
  const { setShowScreenShare } = useGlobalContext();
  const translation = useTranslation();

  const nameFor = (peerId: string) =>
    participants.find((p) => p.peerId === peerId)?.username || "Kullanıcı";

  const tiles: Tile[] = [];
  if (isScreenSharing && localScreenStream) {
    tiles.push({
      key: "local",
      stream: localScreenStream,
      username: `${translation("You")}`,
      isLocal: true,
    });
  }
  Object.entries(screenStreams).forEach(([peerId, stream]) => {
    tiles.push({ key: peerId, stream, username: nameFor(peerId), isLocal: false });
  });

  const cols =
    tiles.length <= 1 ? "grid-cols-1" : tiles.length <= 4 ? "grid-cols-2" : "grid-cols-3";

  return (
    <div className="flex h-full w-full flex-col bg-background">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <ScreenShare className="h-4 w-4 text-green-500" />
          {translation("Screen share")}
        </div>
        <button
          type="button"
          onClick={() => setShowScreenShare(false)}
          title={translation("Back to chat")}
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {tiles.length === 0 ? (
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
          {translation("No one is sharing their screen.")}
        </div>
      ) : (
        <div className={`grid flex-1 gap-2 overflow-auto p-2 ${cols}`}>
          {tiles.map((t) => (
            <div
              key={t.key}
              className="relative overflow-hidden rounded-lg border border-border bg-black"
            >
              <RemoteScreen stream={t.stream} muted={t.isLocal} />
              <span className="absolute bottom-2 left-2 rounded-md bg-black/60 px-2 py-0.5 text-xs font-medium text-white">
                {t.username}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
