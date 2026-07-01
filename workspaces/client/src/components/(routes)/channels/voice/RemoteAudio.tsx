"use client";

import { useEffect, useRef } from "react";

/**
 * Hidden autoplay <audio> element bound to a peer's remote MediaStream.
 * One per remote peer; never rendered for the local peer (you don't play your
 * own mic). Kept in a React component so its lifecycle is managed cleanly.
 */
export function RemoteAudio({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = stream;
    // Autoplay is allowed because joining voice was a user gesture; ignore any
    // residual rejection just in case.
    el.play().catch(() => {});
  }, [stream]);

  return <audio ref={ref} autoPlay playsInline className="hidden" />;
}
