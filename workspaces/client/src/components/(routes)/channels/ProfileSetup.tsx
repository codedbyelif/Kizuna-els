"use client";

import { useState } from "react";
import { User, ArrowRight } from "lucide-react";
import { useGlobalContext } from "@/context/GlobalContext";
import { getCurrentAccountToken } from "@/lib/utils";
import { apiHandler } from "@/lib/handlers/api";
import { useTranslation } from "@/hooks/useTranslation";

/**
 * Shown after login when the account has no username yet (e.g. OAuth /
 * anonymous sign-in, or an account created without one). The user must pick a
 * username before entering the chat. We also make sure the account has a role
 * (user_roles row) so it shows up correctly in the member list.
 */
export default function ProfileSetup() {
  const translation = useTranslation();
  const { currentServer, reloadServerList } = useGlobalContext();
  const [username, setUsername] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const base = currentServer
    ? `http://${currentServer.technical_details.ipAddress}:${currentServer.technical_details.port}`
    : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = username.trim();
    if (name.length < 2) {
      setError(translation("Username must be at least 2 characters"));
      return;
    }
    if (!currentServer) return;

    const sub = getCurrentAccountToken(currentServer);
    if (!sub) {
      setError(translation("Your session has expired, please log in again."));
      return;
    }

    setSaving(true);
    setError("");
    try {
      // 1) Save the username into the auth user's metadata.
      const body = new FormData();
      body.append("id", sub);
      body.append("username", name);
      const res = await fetch(`${base}/api/user-management/update-user`, {
        method: "PUT",
        body,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to save username");
      }

      // 2) Make sure the account has a role. Pick the lowest-privilege role.
      const roles = await apiHandler(
        `${base}/api/role-management/get-roles`,
        {},
        "GET",
      );
      const list = roles?.data ?? [];
      if (list.length > 0) {
        const defaultRole = list.reduce((lowest: any, r: any) => {
          const p = r.permissions?.power_level ?? Infinity;
          const lp = lowest.permissions?.power_level ?? Infinity;
          return p < lp ? r : lowest;
        });
        await apiHandler(
          `${base}/api/role-management/add-role?role_id=${defaultRole.id}&user_id=${sub}`,
          {},
          "POST",
        );
      }

      // 3) Refresh so the app picks up the new profile + role.
      await reloadServerList();
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-8 px-6 text-center">
      <div className="flex flex-col items-center gap-3">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/20">
          <User className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">
          {translation("Choose a username")}
        </h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          {translation(
            "Pick a username to finish setting up your profile before you start chatting.",
          )}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="w-full max-w-sm">
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder={translation("Username")}
          autoFocus
          className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/50"
        />
        {error && <p className="mt-2 text-left text-xs text-destructive">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="group mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-60"
        >
          {saving ? translation("Saving...") : translation("Continue")}
          {!saving && (
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          )}
        </button>
      </form>
    </div>
  );
}
