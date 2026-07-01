"use client";

import { useState, useEffect } from "react";
import { Server, Globe, Plug, ArrowRight, ArrowLeft, Check } from "lucide-react";
import Aurora from "@/components/ui/Aurora";
import { LoginForm } from "@/components/(routes)/channels/auth/login/login-form";
import { SignupForm } from "@/components/(routes)/channels/auth/login/signup-form";
import ProfileSetup from "@/components/(routes)/channels/ProfileSetup";
import { useGlobalContext } from "@/context/GlobalContext";
import { useTechnicalSettings } from "@/hooks/useTechnicalDetails";
import { getCurrentAccountToken } from "@/lib/utils";
import { apiHandler } from "@/lib/handlers/api";
import { useTranslation } from "@/hooks/useTranslation";

type Step = "server" | "auth" | "username";

const STEPS: { key: Step; label: string }[] = [
  { key: "server", label: "Server" },
  { key: "auth", label: "Sign in" },
  { key: "username", label: "Profile" },
];

export default function Onboarding() {
  const translation = useTranslation();
  const { currentServer, currentUser, changeServer } = useGlobalContext();
  const { settings } = useTechnicalSettings();

  // Decide the current step from real state, so refresh / back behaves sanely.
  const loggedIn = currentServer ? !!getCurrentAccountToken(currentServer) : false;
  const hasUsername = !!currentUser?.user?.username;

  const [authMode, setAuthMode] = useState<"login" | "signup">("login");

  let step: Step = "server";
  if (currentServer && !loggedIn) step = "auth";
  else if (currentServer && loggedIn && !hasUsername) step = "username";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-background">
      {/* Aurora background */}
      <div className="pointer-events-none absolute inset-0 z-0 opacity-80">
        <Aurora
          colorStops={["#2a8a3e", "#1a7d1a", "#0f5c2e"]}
          blend={0.5}
          amplitude={1.0}
          speed={1}
        />
      </div>

      <div className="relative z-10 w-full max-w-md px-6">
        {/* Stepper */}
        <Stepper current={step} />

        <div className="mt-8 rounded-2xl border border-border bg-card/70 p-6 backdrop-blur-sm">
          {step === "server" && (
            <ServerStep onConnect={(a, p) => changeServer({ ipAddress: a, port: p })} />
          )}

          {step === "auth" && settings && (
            <div>
              {authMode === "login" ? (
                <LoginForm
                  authConfig={settings.technical_details.login_methods}
                  onClose={() => {
                    /* login succeeded — step recomputes from state */
                  }}
                  onSwitchToSignup={() => setAuthMode("signup")}
                />
              ) : (
                <SignupForm
                  authConfig={settings.technical_details.login_methods}
                  onClose={() => {}}
                  onSwitchToLogin={() => setAuthMode("login")}
                />
              )}
            </div>
          )}

          {step === "username" && <ProfileSetup />}
        </div>
      </div>
    </div>
  );
}

function Stepper({ current }: { current: Step }) {
  const currentIndex = STEPS.findIndex((s) => s.key === current);
  return (
    <div className="flex items-center justify-center gap-2">
      {STEPS.map((s, i) => {
        const done = i < currentIndex;
        const active = i === currentIndex;
        return (
          <div key={s.key} className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                  done
                    ? "bg-primary text-primary-foreground"
                    : active
                      ? "bg-primary/20 text-primary ring-1 ring-primary/40"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </div>
              <span
                className={`text-xs font-medium ${
                  active ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`h-px w-6 ${done ? "bg-primary" : "bg-border"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function ServerStep({
  onConnect,
}: {
  onConnect: (address: string, port: string) => void;
}) {
  const translation = useTranslation();
  const [address, setAddress] = useState("localhost");
  const [port, setPort] = useState("8001");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  // Prefill the server address. Default to the host that served this page so a
  // teammate opening http://<lan-ip>:8010 connects to <lan-ip> (not their own
  // localhost). A ?join=host:port overrides, but "localhost"/"127.0.0.1" in it
  // is rewritten to the page host for the same reason.
  useEffect(() => {
    const pageHost = window.location.hostname;
    const isLoopback = (h: string) =>
      h === "localhost" || h === "127.0.0.1";

    setAddress(pageHost);

    const join = new URLSearchParams(window.location.search).get("join");
    if (join) {
      const [a, p] = join.split(":");
      if (a) setAddress(isLoopback(a) ? pageHost : a);
      if (p) setPort(p);
    }
  }, []);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const a = address.trim();
    const p = port.trim();
    if (!a || !p) return;
    setChecking(true);
    setError("");
    try {
      const res = await apiHandler(
        `http://${a}:${p}/api/server-management/is-joinable`,
        {},
        "GET",
      );
      if (res?.msg === "Server is joinable") {
        onConnect(a, p);
      } else {
        setError(translation("Server is not joinable"));
      }
    } catch {
      setError(translation("Could not reach that server."));
    } finally {
      setChecking(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-col items-center text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Plug className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">
          {translation("Connect to a server")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {translation("Enter the address and port to get started.")}
        </p>
      </div>

      <form onSubmit={handleConnect} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground">
            {translation("Server Address")}
          </label>
          <div className="relative">
            <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="localhost"
              className="w-full rounded-lg border border-border bg-background px-9 py-2.5 text-sm outline-none focus:border-primary/50"
            />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground">
            Port
          </label>
          <div className="relative">
            <Server className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={port}
              onChange={(e) => setPort(e.target.value)}
              placeholder="8001"
              className="w-full rounded-lg border border-border bg-background px-9 py-2.5 text-sm outline-none focus:border-primary/50"
            />
          </div>
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
        <button
          type="submit"
          disabled={checking}
          className="group flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-60"
        >
          {checking ? translation("Connecting...") : translation("Connect")}
          {!checking && (
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          )}
        </button>
      </form>
    </div>
  );
}
