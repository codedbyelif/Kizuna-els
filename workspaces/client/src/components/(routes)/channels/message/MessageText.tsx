"use client";

import React from "react";
import { useGlobalContext } from "@/context/GlobalContext";

// Splits message text into plain text and @user / #channel tokens.
// Username/channel chars: letters (incl. Turkish), digits, _ and -.
const NAME_CLASS = "A-Za-z0-9çğıöşüÇĞİÖŞÜ_-";
const TOKEN_RE = new RegExp(`(^|\\s)([@#])([${NAME_CLASS}]+)`, "g");

export function mentionsUser(text: string, username?: string): boolean {
  if (!username) return false;
  const esc = username.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Followed by a non-name char or end, so "@elif" doesn't match "@elifkyr".
  const re = new RegExp(`(^|\\s)@${esc}(?![${NAME_CLASS}])`);
  return re.test(text);
}

/**
 * Renders message text with @mentions and #channels highlighted. A #channel
 * that matches a real channel is clickable (jumps to that channel); @mentions
 * are chips, and the current user's own mention is emphasized.
 */
export function MessageText({ text }: { text: string }) {
  const { currentServer, currentUser, changeChannel } = useGlobalContext();

  const myName = currentUser?.user?.username?.toLowerCase();
  const channelByName = new Map(
    (currentServer?.channels || []).map((c) => [
      c.channel_name.toLowerCase(),
      c,
    ]),
  );

  const nodes: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;
  let key = 0;

  while ((m = TOKEN_RE.exec(text)) !== null) {
    const [full, lead, trigger, name] = m;
    const start = m.index + lead.length; // skip leading space
    if (start > last) nodes.push(text.slice(last, start));

    if (trigger === "@") {
      const lower = name.toLowerCase();
      const isEveryone = lower === "everyone" || lower === "herkes";
      const isMe = (myName && lower === myName) || isEveryone;
      nodes.push(
        <span
          key={key++}
          className={
            isMe
              ? "rounded bg-primary/25 px-1 font-medium text-primary"
              : "rounded bg-primary/10 px-1 font-medium text-primary"
          }
        >
          @{name}
        </span>,
      );
    } else {
      const channel = channelByName.get(name.toLowerCase());
      if (channel) {
        nodes.push(
          <button
            key={key++}
            type="button"
            onClick={() => {
              if (!currentServer) return;
              changeChannel(
                channel.id,
                currentServer.technical_details.ipAddress,
                currentServer.technical_details.port,
              );
            }}
            className="rounded bg-primary/10 px-1 font-medium text-primary hover:underline"
          >
            #{name}
          </button>,
        );
      } else {
        // unknown channel — render as plain styled text, not clickable
        nodes.push(
          <span key={key++} className="text-muted-foreground">
            #{name}
          </span>,
        );
      }
    }
    last = m.index + full.length;
  }
  if (last < text.length) nodes.push(text.slice(last));

  return <p className="break-words">{nodes}</p>;
}
