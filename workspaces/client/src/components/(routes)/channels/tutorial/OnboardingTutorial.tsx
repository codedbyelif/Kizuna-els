"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PartyPopper, Sparkles, Trophy, X } from "lucide-react";
import { useTutorial } from "@/hooks/useTutorial";
import { useTranslation } from "@/hooks/useTranslation";

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/**
 * Gamified first-time setup tutorial for the first admin of a fresh server.
 * Presents a spotlight coachmark: the screen dims, the UI element relevant to
 * the current step is highlighted through a "hole" in the overlay, and a
 * balloon explains what to do. Walking through all steps (or skipping) hides
 * the tutorial permanently via server_details.onboarding_completed.
 */
export default function OnboardingTutorial() {
  const router = useRouter();
  const translation = useTranslation();
  const {
    active,
    steps,
    completedCount,
    totalCount,
    allDone,
    earnedPoints,
    totalPoints,
    markStep,
    finish,
  } = useTutorial();

  // The step currently being coached is the first one not yet done.
  const currentStep = steps.find((s) => !s.done) ?? null;

  const [rect, setRect] = useState<Rect | null>(null);
  // Which of the step's targets is currently on screen (null = none yet).
  const [matchedTarget, setMatchedTarget] = useState<string | null>(null);
  // The DOM element currently carrying the highlight class, so we can clear it.
  const highlightedRef = useRef<HTMLElement | null>(null);

  // Measure the spotlight target whenever the active step changes, and keep it
  // in sync on resize/scroll. The target may not exist yet right after a route
  // change (the settings page mounts async), so we poll briefly until it shows.
  useEffect(() => {
    if (!active || !currentStep) return;

    const findTarget = (): { el: HTMLElement; name: string } | null => {
      for (const name of currentStep.target) {
        const el = document.querySelector<HTMLElement>(
          `[data-tutorial="${name}"]`,
        );
        if (el) return { el, name };
      }
      return null;
    };

    const setHighlight = (el: HTMLElement | null) => {
      if (highlightedRef.current === el) return;
      highlightedRef.current?.classList.remove("kz-tutorial-target");
      el?.classList.add("kz-tutorial-target");
      highlightedRef.current = el;
    };

    const measure = () => {
      const found = findTarget();
      if (!found) {
        setHighlight(null);
        setRect((prev) => (prev === null ? prev : null));
        setMatchedTarget((prev) => (prev === null ? prev : null));
        return;
      }
      const { el, name } = found;
      setHighlight(el);
      setMatchedTarget((prev) => (prev === name ? prev : name));
      const r = el.getBoundingClientRect();
      const pad = 6;
      const next: Rect = {
        top: r.top - pad,
        left: r.left - pad,
        width: r.width + pad * 2,
        height: r.height + pad * 2,
      };
      // Only update when the rect actually moved, so the per-frame loop doesn't
      // re-render every frame when nothing changes.
      setRect((prev) =>
        prev &&
        prev.top === next.top &&
        prev.left === next.left &&
        prev.width === next.width &&
        prev.height === next.height
          ? prev
          : next,
      );
    };

    measure();

    // Track the target every animation frame so the spotlight follows it
    // smoothly while a dialog opens/animates in (no visible jump or delay).
    let raf = 0;
    const tick = () => {
      measure();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    // Detect targets that mount after a route change / dialog open instantly.
    const observer = new MutationObserver(measure);
    observer.observe(document.body, { childList: true, subtree: true });

    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
      // Always clear the highlight when the step changes or the tutorial ends.
      highlightedRef.current?.classList.remove("kz-tutorial-target");
      highlightedRef.current = null;
    };
  }, [active, currentStep]);

  if (!active) return null;

  const progress = Math.round((completedCount / totalCount) * 100);

  // ---- Celebration when everything is done ----
  if (allDone) {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="w-[360px] max-w-[calc(100vw-2rem)] rounded-2xl border border-primary/30 bg-card p-6 text-center shadow-2xl">
          <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-full bg-primary/15 text-primary">
            <PartyPopper size={28} />
          </div>
          <h2 className="text-lg font-bold">
            {translation("Your server is ready!")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {translation(
              "You earned all the points. Great job setting things up.",
            )}{" "}
            ✨
          </p>
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-sm font-semibold text-primary">
            <Trophy size={14} /> {totalPoints} XP
          </div>
          <button
            type="button"
            onClick={() => finish()}
            className="mt-5 w-full rounded-lg bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            {translation("Finish")}
          </button>
        </div>
      </div>
    );
  }

  if (!currentStep) return null;

  // Three display modes:
  //  - no target on this page (rect null)  → navigate the admin to the page.
  //  - the completing control is highlighted → let them act, offer "I've done it".
  //  - an intermediate element is highlighted (e.g. the rules channel in the
  //    sidebar) → just nudge them to click it; doing so reveals the real control.
  const onCompleteTarget =
    matchedTarget === currentStep.completeTarget ||
    !!matchedTarget?.endsWith("_dialog");
  const hasTarget = rect !== null;

  const handleNavigate = () => {
    if (currentStep.path) router.push(currentStep.path);
  };

  // Balloon placement: pick whichever side has room so it never covers the
  // highlighted target — beside a large target (dialog), otherwise below if
  // there's room, else above, else beside. Falls back to center when no target
  // is on screen yet.
  const BALLOON_W = 380;
  const BALLOON_H = 250; // approximate height for collision checks
  const GAP = 16;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const clampLeft = (l: number) =>
    Math.min(Math.max(l, 12), vw - BALLOON_W - 12);
  const clampTop = (t: number) => Math.min(Math.max(t, 12), vh - BALLOON_H - 12);

  let balloonStyle: React.CSSProperties;
  if (!rect) {
    balloonStyle = {
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
    };
  } else {
    const spaceBelow = vh - (rect.top + rect.height);
    const spaceAbove = rect.top;
    const spaceRight = vw - (rect.left + rect.width);
    const isLarge = rect.height > 220 || rect.width > 360; // dialog-sized

    if (isLarge && spaceRight > BALLOON_W + GAP) {
      balloonStyle = { top: clampTop(rect.top), left: rect.left + rect.width + GAP };
    } else if (isLarge && rect.left > BALLOON_W + GAP) {
      balloonStyle = { top: clampTop(rect.top), left: rect.left - BALLOON_W - GAP };
    } else if (spaceBelow > BALLOON_H + GAP) {
      // Below the target.
      balloonStyle = {
        top: rect.top + rect.height + GAP,
        left: clampLeft(rect.left),
      };
    } else if (spaceAbove > BALLOON_H + GAP) {
      // Above the target (e.g. bottom-left nav-user button).
      balloonStyle = {
        top: rect.top - BALLOON_H - GAP,
        left: clampLeft(rect.left),
      };
    } else if (spaceRight > BALLOON_W + GAP) {
      // Beside the target.
      balloonStyle = {
        top: clampTop(rect.top),
        left: rect.left + rect.width + GAP,
      };
    } else {
      balloonStyle = {
        top: clampTop(rect.top),
        left: clampLeft(rect.left),
      };
    }
  }

  // The wrapper is pointer-events-none; click-blocking is done by explicit
  // panels so ONLY the spotlight hole stays interactive. Everything else is
  // captured (and swallowed) so background buttons can't be clicked.
  const swallow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-[60]">
      {/* Dimmed overlay with a spotlight hole over the target */}
      {rect ? (
        <>
          <div
            className="pointer-events-none absolute rounded-xl ring-2 ring-primary transition-all duration-300"
            style={{
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
              boxShadow: "0 0 0 9999px rgba(0,0,0,0.65)",
            }}
          />
          {/* Click-blocking panels around the hole — only the hole is clickable */}
          <div
            className="pointer-events-auto absolute inset-x-0 top-0"
            style={{ height: Math.max(0, rect.top) }}
            onClickCapture={swallow}
          />
          <div
            className="pointer-events-auto absolute inset-x-0 bottom-0"
            style={{ top: rect.top + rect.height }}
            onClickCapture={swallow}
          />
          <div
            className="pointer-events-auto absolute left-0"
            style={{ top: rect.top, height: rect.height, width: Math.max(0, rect.left) }}
            onClickCapture={swallow}
          />
          <div
            className="pointer-events-auto absolute right-0"
            style={{ top: rect.top, height: rect.height, left: rect.left + rect.width }}
            onClickCapture={swallow}
          />
        </>
      ) : (
        <div
          className="pointer-events-auto absolute inset-0 bg-black/65"
          onClickCapture={swallow}
        />
      )}

      {/* Coachmark balloon */}
      <div
        key={matchedTarget ?? "center"}
        className="pointer-events-auto absolute w-[380px] max-w-[calc(100vw-1.5rem)] animate-in fade-in zoom-in-95 rounded-2xl border border-primary/30 bg-card p-5 shadow-2xl transition-all duration-300 ease-out"
        style={balloonStyle}
      >
        <div className="mb-2.5 flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-full bg-primary/15 text-primary">
            <Sparkles size={17} />
          </span>
          <span className="text-sm font-medium text-muted-foreground">
            {translation("Welcome to Kizuna!")} · {completedCount}/{totalCount}{" "}
            · {earnedPoints}/{totalPoints} XP
          </span>
        </div>

        {/* progress bar */}
        <div className="mb-3.5 h-2 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full bg-primary transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>

        <h3 className="flex items-center gap-2 text-lg font-semibold">
          {translation(currentStep.title)}
          <span className="rounded-full bg-primary/15 px-2 py-0.5 text-sm font-semibold text-primary">
            +{currentStep.points}
          </span>
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {translation(
            hasTarget && onCompleteTarget
              ? currentStep.completeHint
              : currentStep.hint,
          )}
        </p>

        {!hasTarget ? (
          // The relevant control isn't on this page — send them to it.
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={handleNavigate}
              className="flex-1 rounded-lg bg-primary px-3 py-2.5 text-base font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              {translation(currentStep.cta)}
            </button>
            <button
              type="button"
              onClick={() => markStep(currentStep.key)}
              className="rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-secondary"
            >
              {translation("Skip step")}
            </button>
          </div>
        ) : (
          // Something is spotlighted — the user should interact with IT. We only
          // show a quiet "I've done it" link once the *completing* control is
          // highlighted; for an intermediate element we just point at it.
          <>
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm text-primary">
              <span className="relative flex size-2.5 shrink-0">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60" />
                <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
              </span>
              {translation(
                onCompleteTarget
                  ? "Use the highlighted area to continue."
                  : "Click the highlighted item to continue.",
              )}
            </div>
            <div className="mt-3 flex items-center justify-between">
              {onCompleteTarget ? (
                <button
                  type="button"
                  onClick={() => markStep(currentStep.key)}
                  className="text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                >
                  {translation("I've done it →")}
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => markStep(currentStep.key)}
                className="text-sm text-muted-foreground/70 transition-colors hover:text-foreground"
              >
                {translation("Skip step")}
              </button>
            </div>
          </>
        )}

        <button
          type="button"
          onClick={() => finish()}
          className="mt-3 flex w-full items-center justify-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <X size={13} />
          {translation("Skip tutorial")}
        </button>
      </div>
    </div>
  );
}
