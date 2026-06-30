"use client";

import { useEffect, useState, useCallback } from "react";
import { createSupabaseClient } from "@shared/supabase/createClient";
import { useGlobalContext } from "@/context/GlobalContext";

export interface Notification {
  id: number; // message id
  channel_id: number;
  channel_name: string;
  author: string;
  message: string;
  created_at: string;
  type: "mention" | "everyone";
  read: boolean;
}

const NAME_CLASS = "A-Za-z0-9çğıöşüÇĞİÖŞÜ_-";

function mentionsName(text: string, username?: string): boolean {
  if (!username) return false;
  const esc = username.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|\\s)@${esc}(?![${NAME_CLASS}])`).test(text);
}

function mentionsEveryone(text: string): boolean {
  return /(^|\s)@(everyone|herkes)(?![A-Za-z])/i.test(text);
}

/**
 * Subscribes to all new messages server-wide and raises an in-app notification
 * when the current user is @mentioned or @everyone/@herkes is used (and the
 * author isn't the current user). Unread state is persisted per server.
 */
export function useNotifications() {
  const { currentServer, currentUser } = useGlobalContext();
  const [items, setItems] = useState<Notification[]>([]);

  const storageKey = currentServer
    ? `kizuna_notifs_${currentServer.technical_details.ipAddress}_${currentServer.technical_details.port}`
    : null;

  // Load persisted notifications for this server.
  useEffect(() => {
    if (!storageKey) return;
    try {
      const raw = localStorage.getItem(storageKey);
      setItems(raw ? JSON.parse(raw) : []);
    } catch {
      setItems([]);
    }
  }, [storageKey]);

  const persist = useCallback(
    (next: Notification[]) => {
      setItems(next);
      if (storageKey) localStorage.setItem(storageKey, JSON.stringify(next));
    },
    [storageKey],
  );

  useEffect(() => {
    if (!currentServer || !currentUser) return;
    const supabase = createSupabaseClient();
    const myName = currentUser.user.username;
    const myRoleId = currentUser.id;

    const channelNameById = new Map(
      currentServer.channels.map((c) => [c.id, c.channel_name]),
    );

    const sub = supabase
      .channel("notifications")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload: any) => {
          const m = payload.new;
          if (!m?.message) return;
          if (m.user_role_id === myRoleId) return; // don't notify own messages

          const everyone = mentionsEveryone(m.message);
          const mention = mentionsName(m.message, myName);
          if (!everyone && !mention) return;

          const notif: Notification = {
            id: m.id,
            channel_id: m.channel_id,
            channel_name: channelNameById.get(m.channel_id) || "?",
            author: "",
            message: m.message,
            created_at: m.created_at,
            type: everyone ? "everyone" : "mention",
            read: false,
          };

          setItems((prev) => {
            if (prev.some((n) => n.id === notif.id)) return prev;
            const next = [notif, ...prev].slice(0, 50);
            if (storageKey)
              localStorage.setItem(storageKey, JSON.stringify(next));
            return next;
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(sub);
    };
  }, [currentServer, currentUser, storageKey]);

  const unreadCount = items.filter((n) => !n.read).length;

  const markAllRead = useCallback(() => {
    persist(items.map((n) => ({ ...n, read: true })));
  }, [items, persist]);

  const clearAll = useCallback(() => persist([]), [persist]);

  return { items, unreadCount, markAllRead, clearAll };
}
