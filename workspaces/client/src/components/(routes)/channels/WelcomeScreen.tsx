"use client";

import { useState } from "react";
import { Server, Plus, Terminal, ArrowRight } from "lucide-react";
import { IpDialog } from "@/components/(routes)/channels/auth/ipDialog";
import LoginDialog from "@/components/(routes)/channels/auth/login/login-dialog";
import { useTranslation } from "@/hooks/useTranslation";

/**
 * Shown on /channels when the user has no server connected yet, so a first-time
 * visitor isn't dropped onto a blank screen. Offers two clear paths:
 *  - Join an existing server (opens the IP/port dialog)
 *  - Host your own server (points to docs / connect to a local instance)
 */
export default function WelcomeScreen() {
  const translation = useTranslation();
  const [ipDialog, setIpDialog] = useState(false);
  const [loginDialog, setLoginDialog] = useState(false);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-10 px-6 text-center">
      <div className="flex flex-col items-center gap-3">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/20">
          <Server className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
          {translation("Welcome to Kizuna")}
        </h1>
        <p className="max-w-md text-sm text-muted-foreground">
          {translation(
            "Join an existing community or host your own private, self-hosted server to get started.",
          )}
        </p>
      </div>

      <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
        {/* Join an existing server */}
        <button
          onClick={() => setIpDialog(true)}
          className="group flex flex-col items-start gap-3 rounded-xl border border-border bg-card/40 p-6 text-left transition-all hover:-translate-y-1 hover:border-primary/40 hover:bg-card"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Plus className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">
              {translation("Join a server")}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {translation(
                "Connect to an existing Kizuna server with its address and port.",
              )}
            </p>
          </div>
          <span className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary">
            {translation("Connect")}
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>

        {/* Host your own server */}
        <a
          href="/docs/setup-&-usage"
          className="group flex flex-col items-start gap-3 rounded-xl border border-border bg-card/40 p-6 text-left transition-all hover:-translate-y-1 hover:border-primary/40 hover:bg-card"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Terminal className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">
              {translation("Host your own")}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {translation(
                "Run your own server in minutes. Your data, your rules — follow the setup guide.",
              )}
            </p>
          </div>
          <span className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary">
            {translation("Setup guide")}
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </a>
      </div>

      <IpDialog
        isOpen={ipDialog}
        onClose={() => setIpDialog(false)}
        isAvailable={() => setLoginDialog(true)}
      />
      <LoginDialog
        isOpen={loginDialog}
        onClose={() => setLoginDialog(false)}
      />
    </div>
  );
}
