"use client";

import { useMemo, useState } from "react";
import { useGlobalContext } from "@/context/GlobalContext";

export interface MentionSuggestion {
  type: "user" | "channel" | "command";
  /** text inserted after the trigger, e.g. "elif" or "kurallar" or "clear" */
  value: string;
  label: string;
  photo_url?: string;
  /** short description shown for slash commands */
  description?: string;
}

// Slash commands offered when the message starts with "/".
const COMMANDS: { value: string; description: string }[] = [
  { value: "clear", description: "Clear all messages in this channel" },
];

/**
 * Detects a trailing @ or # token at the caret and produces matching
 * member/channel suggestions, plus a helper to insert the chosen mention.
 *
 * Works on a plain controlled <input>: pass the value and caret position; it
 * returns suggestions and an `applySuggestion` that yields the new value +
 * caret to set.
 */
export function useMentionAutocomplete() {
  const { currentServer } = useGlobalContext();
  const [query, setQuery] = useState<{
    trigger: "@" | "#" | "/";
    text: string;
    start: number; // index of the trigger char
    end: number; // caret index
  } | null>(null);

  const members = useMemo(() => {
    const seen = new Set<string>();
    const out: { username: string; photo_url?: string }[] = [];
    (currentServer?.roles || []).forEach((r) =>
      (r.users || []).forEach((u) => {
        if (u.username && !seen.has(u.username)) {
          seen.add(u.username);
          out.push({ username: u.username, photo_url: u.photo_url });
        }
      }),
    );
    return out;
  }, [currentServer]);

  const channels = useMemo(
    () => (currentServer?.channels || []).map((c) => c.channel_name),
    [currentServer],
  );

  // Call on every change with the current value + caret to refresh detection.
  const detect = (value: string, caret: number) => {
    const upto = value.slice(0, caret);

    // Slash command: only when "/" is the very first character of the message.
    const slash = /^\/([a-z0-9-]*)$/i.exec(upto);
    if (slash) {
      setQuery({ trigger: "/", text: slash[1], start: 0, end: caret });
      return;
    }

    // @user / #channel: a trigger not interrupted by a space, before the caret.
    // Username/channel chars: letters (incl. Turkish), digits, _ and -.
    const match = /(^|\s)([@#])([A-Za-z0-9çğıöşüÇĞİÖŞÜ_-]*)$/.exec(upto);
    if (!match) {
      setQuery(null);
      return;
    }
    const trigger = match[2] as "@" | "#";
    const text = match[3];
    const start = caret - text.length - 1; // position of trigger char
    setQuery({ trigger, text, start, end: caret });
  };

  const suggestions: MentionSuggestion[] = useMemo(() => {
    if (!query) return [];
    const q = query.text.toLowerCase();
    if (query.trigger === "/") {
      return COMMANDS.filter((c) => c.value.startsWith(q)).map((c) => ({
        type: "command" as const,
        value: c.value,
        label: `/${c.value}`,
        description: c.description,
      }));
    }
    if (query.trigger === "@") {
      const list: MentionSuggestion[] = [];
      // Offer @everyone (notifies the whole channel) when it matches the query.
      if ("everyone".includes(q) || "herkes".includes(q)) {
        list.push({
          type: "user",
          value: "everyone",
          label: "everyone",
        });
      }
      list.push(
        ...members
          .filter((m) => m.username.toLowerCase().includes(q))
          .slice(0, 8)
          .map((m) => ({
            type: "user" as const,
            value: m.username,
            label: m.username,
            photo_url: m.photo_url,
          })),
      );
      return list;
    }
    return channels
      .filter((c) => c.toLowerCase().includes(q))
      .slice(0, 8)
      .map((c) => ({ type: "channel" as const, value: c, label: c }));
  }, [query, members, channels]);

  // Returns the new input value + caret after inserting the chosen mention.
  const applySuggestion = (
    value: string,
    s: MentionSuggestion,
  ): { value: string; caret: number } => {
    if (!query) return { value, caret: value.length };
    const trigger = query.trigger;
    const before = value.slice(0, query.start);
    const after = value.slice(query.end);
    const inserted = `${trigger}${s.value} `;
    const newValue = before + inserted + after;
    const caret = (before + inserted).length;
    setQuery(null);
    return { value: newValue, caret };
  };

  const reset = () => setQuery(null);

  return {
    active: !!query && suggestions.length > 0,
    trigger: query?.trigger ?? null,
    suggestions,
    detect,
    applySuggestion,
    reset,
  };
}
