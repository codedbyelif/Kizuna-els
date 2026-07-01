/**
 * Speaking detector: watches a MediaStream's audio level via the Web Audio API
 * and reports a debounced boolean "speaking" state. Used once for the local
 * stream and once per remote stream by the VoiceProvider.
 *
 * Not a React hook (despite the filename) — it's an imperative controller so
 * the provider can create/destroy detectors per peer alongside the mesh refs.
 */

const RMS_THRESHOLD = 0.025; // tuneable; ~quiet room baseline is well below this
const RELEASE_MS = 250; // grace before flipping back to "not speaking"

export interface SpeakingDetector {
  stop: () => void;
}

export function createSpeakingDetector(
  stream: MediaStream,
  onChange: (speaking: boolean) => void,
): SpeakingDetector {
  let raf = 0;
  let releaseTimer: ReturnType<typeof setTimeout> | null = null;
  let speaking = false;
  let stopped = false;

  // Some browsers prefix AudioContext.
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  const audioCtx = new Ctx();
  const source = audioCtx.createMediaStreamSource(stream);
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 512;
  source.connect(analyser);
  const data = new Uint8Array(analyser.fftSize);

  const setSpeaking = (next: boolean) => {
    if (next === speaking) return;
    speaking = next;
    onChange(next);
  };

  const tick = () => {
    if (stopped) return;
    analyser.getByteTimeDomainData(data);
    // RMS of the centered waveform (128 = silence midpoint).
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      const v = (data[i] - 128) / 128;
      sum += v * v;
    }
    const rms = Math.sqrt(sum / data.length);

    if (rms > RMS_THRESHOLD) {
      if (releaseTimer) {
        clearTimeout(releaseTimer);
        releaseTimer = null;
      }
      setSpeaking(true);
    } else if (speaking && !releaseTimer) {
      releaseTimer = setTimeout(() => {
        releaseTimer = null;
        setSpeaking(false);
      }, RELEASE_MS);
    }

    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return {
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
      if (releaseTimer) clearTimeout(releaseTimer);
      try {
        source.disconnect();
        analyser.disconnect();
      } catch {
        /* already disconnected */
      }
      // Close async; ignore errors if already closed.
      audioCtx.close().catch(() => {});
    },
  };
}
