"use client";

import GridPattern from "@/components/ui/grid-pattern";

/**
 * Fixed, full-page decorative background for the landing page.
 * - A faint grid that stays behind everything as you scroll.
 * - Slowly drifting gradient "auroras" in the brand green for moving light.
 * Pointer-events disabled so it never blocks interaction. Pure CSS, no deps.
 */
export default function PageBackground(): JSX.Element {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-50 overflow-hidden"
    >
      {/* faint grid across the whole page */}
      <GridPattern className="absolute inset-0 h-full w-full [mask-image:radial-gradient(ellipse_at_center,white,transparent_85%)] opacity-50" />

      {/* drifting gradient auroras */}
      <div className="kz-aurora kz-aurora--1" />
      <div className="kz-aurora kz-aurora--2" />
      <div className="kz-aurora kz-aurora--3" />
    </div>
  );
}
