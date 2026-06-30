"use client";

import { useState, useEffect, useCallback } from "react";
import { apiHandler } from "@/lib/handlers/api";
import { useGlobalContext } from "@/context/GlobalContext";
import { getCurrentAccountToken } from "@/lib/utils";

export interface BanRecord {
  id: number;
  user_id: string;
  reason: string;
  created_at: string;
  expires_at: string | null;
  banned_by: string;
  username: string;
  email: string;
  photo_url: string;
  banned_by_username: string;
}

export interface BannableUser {
  id: string;
  username: string;
  email: string;
  photo_url: string;
}

export interface ChannelBanRecord extends BanRecord {
  channel_id: number;
  channel_name: string;
}

/**
 * Loads the active ban list and exposes ban/unban actions. The acting admin's
 * auth id comes from the current account token (its JWT `sub`).
 */
export function useBanManagement() {
  const { currentServer } = useGlobalContext();
  const [bans, setBans] = useState<BanRecord[]>([]);
  const [channelBans, setChannelBans] = useState<ChannelBanRecord[]>([]);
  const [users, setUsers] = useState<BannableUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const adminId = getCurrentAccountToken(currentServer);
  const channels = currentServer?.channels ?? [];

  const fetchBans = useCallback(async () => {
    const res = await apiHandler("/api/user-management/get-bans", null, "GET");
    setBans(res?.bans || []);
  }, []);

  const fetchChannelBans = useCallback(async () => {
    const res = await apiHandler(
      "/api/channel-management/get-channel-bans",
      null,
      "GET",
    );
    setChannelBans(res?.bans || []);
  }, []);

  const fetchUsers = useCallback(async () => {
    const res = await apiHandler("/api/user-management/get-users", null, "GET");
    setUsers(res?.users || []);
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      await Promise.all([fetchBans(), fetchChannelBans(), fetchUsers()]);
    } finally {
      setIsLoading(false);
    }
  }, [fetchBans, fetchChannelBans, fetchUsers]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const banUser = useCallback(
    async (userId: string, reason: string, expiresAt?: string) => {
      if (!adminId) return { error: "No admin session" };
      const res = await apiHandler(
        "/api/user-management/ban-user",
        {
          user_id: userId,
          banned_by: adminId,
          reason,
          ...(expiresAt ? { expires_at: expiresAt } : {}),
        },
        "POST",
      );
      await fetchBans();
      return res;
    },
    [adminId, fetchBans],
  );

  const unbanUser = useCallback(
    async (userId: string) => {
      if (!adminId) return { error: "No admin session" };
      const res = await apiHandler(
        "/api/user-management/unban-user",
        { user_id: userId, modified_by: adminId },
        "POST",
      );
      await fetchBans();
      return res;
    },
    [adminId, fetchBans],
  );

  const banChannel = useCallback(
    async (
      channelId: number,
      userId: string,
      reason: string,
      expiresAt?: string,
    ) => {
      if (!adminId) return { error: "No admin session" };
      const res = await apiHandler(
        "/api/channel-management/ban-channel",
        {
          channel_id: channelId,
          user_id: userId,
          banned_by: adminId,
          reason,
          ...(expiresAt ? { expires_at: expiresAt } : {}),
        },
        "POST",
      );
      await fetchChannelBans();
      return res;
    },
    [adminId, fetchChannelBans],
  );

  const unbanChannel = useCallback(
    async (channelId: number, userId: string) => {
      if (!adminId) return { error: "No admin session" };
      const res = await apiHandler(
        "/api/channel-management/unban-channel",
        { channel_id: channelId, user_id: userId, modified_by: adminId },
        "POST",
      );
      await fetchChannelBans();
      return res;
    },
    [adminId, fetchChannelBans],
  );

  // Users who aren't already server-banned and aren't the acting admin.
  const bannedIds = new Set(bans.map((b) => b.user_id));
  const bannableUsers = users.filter(
    (u) => !bannedIds.has(u.id) && u.id !== adminId,
  );

  return {
    bans,
    channelBans,
    bannableUsers,
    channels,
    isLoading,
    banUser,
    unbanUser,
    banChannel,
    unbanChannel,
    refresh,
  };
}
