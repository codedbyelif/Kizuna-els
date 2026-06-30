"use client";

import { useState } from "react";
import { Ban, UserX, ShieldOff, Loader2, Clock, Hash, MicOff } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SettingsCardHeader } from "@/components/(routes)/settings/SettingsCardHeader";
import { useBanManagement } from "@/hooks/useBanManagement";
import { useTranslation } from "@/hooks/useTranslation";
import { LoadingSpinner } from "@/components/(routes)/settings/LoadingSpinner";

const DURATIONS = [
  { value: "permanent", labelKey: "Permanent" },
  { value: "1", labelKey: "1 day" },
  { value: "7", labelKey: "7 days" },
  { value: "30", labelKey: "30 days" },
];

// Converts a duration choice into an ISO expiry, or undefined for permanent.
function durationToExpiry(duration: string): string | undefined {
  if (duration === "permanent") return undefined;
  const d = new Date();
  d.setDate(d.getDate() + parseInt(duration, 10));
  return d.toISOString();
}

export default function BansManagement() {
  const translation = useTranslation();
  const {
    bans,
    channelBans,
    bannableUsers,
    channels,
    isLoading,
    banUser,
    unbanUser,
    banChannel,
    unbanChannel,
  } = useBanManagement();

  const [selectedUser, setSelectedUser] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [duration, setDuration] = useState<string>("permanent");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Channel-ban form state.
  const [cbUser, setCbUser] = useState<string>("");
  const [cbChannel, setCbChannel] = useState<string>("");
  const [cbReason, setCbReason] = useState<string>("");
  const [cbDuration, setCbDuration] = useState<string>("permanent");
  const [cbSubmitting, setCbSubmitting] = useState(false);
  const [cbError, setCbError] = useState<string | null>(null);

  const handleChannelBan = async () => {
    if (!cbUser || !cbChannel || !cbReason.trim()) {
      setCbError(translation("Select a user, a channel and provide a reason."));
      return;
    }
    setCbError(null);
    setCbSubmitting(true);
    try {
      const res = await banChannel(
        Number(cbChannel),
        cbUser,
        cbReason.trim(),
        durationToExpiry(cbDuration),
      );
      if (res?.error) {
        setCbError(res.error);
      } else {
        setCbUser("");
        setCbChannel("");
        setCbReason("");
        setCbDuration("permanent");
      }
    } finally {
      setCbSubmitting(false);
    }
  };

  const handleBan = async () => {
    if (!selectedUser || !reason.trim()) {
      setError(translation("Select a user and provide a reason."));
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await banUser(
        selectedUser,
        reason.trim(),
        durationToExpiry(duration),
      );
      if (res?.error) {
        setError(res.error);
      } else {
        setSelectedUser("");
        setReason("");
        setDuration("permanent");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner message={translation("Loading...")} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 border-b pb-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-destructive/15 text-destructive ring-1 ring-destructive/20">
          <Ban size={22} />
        </span>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {translation("Ban System")}
          </h1>
          <p className="text-muted-foreground">
            {translation("Ban users from your server and manage active bans")}
          </p>
        </div>
      </div>

      {/* Ban a user */}
      <Card className="border-l-4 border-l-destructive/60">
        <SettingsCardHeader
          icon={<UserX size={20} />}
          title={translation("Ban a User")}
          description={translation(
            "Choose a member, give a reason, and set how long the ban lasts",
          )}
        />
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {translation("User")}
              </label>
              <Select value={selectedUser} onValueChange={setSelectedUser}>
                <SelectTrigger>
                  <SelectValue placeholder={translation("Select a user")} />
                </SelectTrigger>
                <SelectContent>
                  {bannableUsers.length === 0 ? (
                    <div className="px-2 py-3 text-center text-sm text-muted-foreground">
                      {translation("No users to ban.")}
                    </div>
                  ) : (
                    bannableUsers.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.username || u.email}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {translation("Duration")}
              </label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DURATIONS.map((d) => (
                    <SelectItem key={d.value} value={d.value}>
                      {translation(d.labelKey)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">
              {translation("Reason")}
            </label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={translation("Why is this user being banned?")}
              rows={3}
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end">
            <Button
              variant="destructive"
              onClick={handleBan}
              disabled={submitting}
            >
              {submitting ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <Ban className="mr-2 size-4" />
              )}
              {translation("Ban User")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Active bans */}
      <Card>
        <SettingsCardHeader
          icon={<ShieldOff size={20} />}
          title={translation("Banned Users")}
          description={translation("Users currently banned from your server")}
        />
        <CardContent>
          {bans.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {translation("No banned users.")}
            </p>
          ) : (
            <ul className="divide-y">
              {bans.map((b) => (
                <li
                  key={b.id}
                  className="flex items-center gap-3 py-3"
                >
                  <Avatar className="size-9">
                    <AvatarImage src={b.photo_url} alt={b.username} />
                    <AvatarFallback className="bg-destructive/15 text-destructive">
                      {b.username?.charAt(0) || "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{b.username}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {b.reason}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock size={11} />
                      {b.expires_at
                        ? `${translation("Expires")}: ${new Date(
                            b.expires_at,
                          ).toLocaleDateString()}`
                        : translation("Permanent")}
                      {" · "}
                      {translation("by")} {b.banned_by_username}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => unbanUser(b.user_id)}
                  >
                    {translation("Unban")}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* ---- Channel bans (read-only: user keeps access but can't post) ---- */}
      <Card className="border-l-4 border-l-amber-500/60">
        <SettingsCardHeader
          icon={<MicOff size={20} />}
          title={translation("Ban from a Channel")}
          description={translation(
            "The user keeps access to the channel but cannot send messages there",
          )}
        />
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {translation("User")}
              </label>
              <Select value={cbUser} onValueChange={setCbUser}>
                <SelectTrigger>
                  <SelectValue placeholder={translation("Select a user")} />
                </SelectTrigger>
                <SelectContent>
                  {bannableUsers.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.username || u.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {translation("Channel")}
              </label>
              <Select value={cbChannel} onValueChange={setCbChannel}>
                <SelectTrigger>
                  <SelectValue placeholder={translation("Select a channel")} />
                </SelectTrigger>
                <SelectContent>
                  {channels.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      #{c.channel_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {translation("Duration")}
              </label>
              <Select value={cbDuration} onValueChange={setCbDuration}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DURATIONS.map((d) => (
                    <SelectItem key={d.value} value={d.value}>
                      {translation(d.labelKey)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">
              {translation("Reason")}
            </label>
            <Textarea
              value={cbReason}
              onChange={(e) => setCbReason(e.target.value)}
              placeholder={translation(
                "Why is this user being muted in this channel?",
              )}
              rows={2}
            />
          </div>
          {cbError && <p className="text-sm text-destructive">{cbError}</p>}
          <div className="flex justify-end">
            <Button onClick={handleChannelBan} disabled={cbSubmitting}>
              {cbSubmitting ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <MicOff className="mr-2 size-4" />
              )}
              {translation("Ban from Channel")}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <SettingsCardHeader
          icon={<Hash size={20} />}
          title={translation("Channel Bans")}
          description={translation("Users muted in specific channels")}
        />
        <CardContent>
          {channelBans.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {translation("No channel bans.")}
            </p>
          ) : (
            <ul className="divide-y">
              {channelBans.map((b) => (
                <li key={b.id} className="flex items-center gap-3 py-3">
                  <Avatar className="size-9">
                    <AvatarImage src={b.photo_url} alt={b.username} />
                    <AvatarFallback className="bg-amber-500/15 text-amber-600">
                      {b.username?.charAt(0) || "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {b.username}{" "}
                      <span className="font-normal text-muted-foreground">
                        — #{b.channel_name}
                      </span>
                    </p>
                    <p className="truncate text-sm text-muted-foreground">
                      {b.reason}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock size={11} />
                      {b.expires_at
                        ? `${translation("Expires")}: ${new Date(
                            b.expires_at,
                          ).toLocaleDateString()}`
                        : translation("Permanent")}
                      {" · "}
                      {translation("by")} {b.banned_by_username}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => unbanChannel(b.channel_id, b.user_id)}
                  >
                    {translation("Unban")}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
