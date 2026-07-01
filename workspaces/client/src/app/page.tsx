"use client";

import { useEffect, useState } from "react";

// The marketing landing page lives in the separate "homie" project (port
// 3100). Redirect there using the SAME host that served this page, so it works
// from both http://localhost:8010 and http://<lan-ip>:8010. If homie isn't
// running, the fallback link below lets the user jump straight into the app.
export default function Home(): JSX.Element {
  const [landingUrl, setLandingUrl] = useState<string>("");

  useEffect(() => {
    const host = window.location.hostname;
    const url = `http://${host}:3100`;
    setLandingUrl(url);
    window.location.replace(url);
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
      <p className="text-sm">Yönlendiriliyor…</p>
      {landingUrl && (
        <a
          href="/channels"
          className="text-sm text-primary underline underline-offset-4"
        >
          Uygulamaya git →
        </a>
      )}
    </main>
  );
}
