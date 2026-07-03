"use client";

import { useEffect, useRef } from "react";

/**
 * Visible <video> bound to a peer's shared-screen MediaStream. The screen
 * stream may also carry system/tab audio (getDisplayMedia({audio:true})), so
 * this element is NOT muted for remote screens — it plays that audio. The
 * local self-preview passes `muted` to avoid hearing your own captured audio.
 */
export function RemoteScreen({
  stream,
  muted = false,
}: {
  stream: MediaStream;
  muted?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = stream;
    // Autoplay is allowed because joining voice / starting share was a user
    // gesture; ignore any residual rejection just in case.
    el.play().catch(() => {});
  }, [stream]);

  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted={muted}
      className="h-full w-full bg-black object-contain"
    />
  );
}
