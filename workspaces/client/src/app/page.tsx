"use client";

import { useEffect } from "react";

// The marketing landing page now lives in the separate "homie" project.
// Visiting the app root redirects there; override the target with
// NEXT_PUBLIC_LANDING_URL if homie is hosted elsewhere.
const LANDING_URL =
  process.env.NEXT_PUBLIC_LANDING_URL || "http://localhost:3100";

export default function Home(): JSX.Element {
  useEffect(() => {
    window.location.replace(LANDING_URL);
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
      <p className="text-sm">Yönlendiriliyor…</p>
    </main>
  );
}
