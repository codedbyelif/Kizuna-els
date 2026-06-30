"use client";

import { Bell, AtSign, Users as UsersIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useNotifications } from "@/hooks/useNotifications";
import { useGlobalContext } from "@/context/GlobalContext";
import { useTranslation } from "@/hooks/useTranslation";
import { useFormattedDate } from "@/lib/translation";

export default function NotificationBell() {
  const translation = useTranslation();
  const formattedDate = useFormattedDate();
  const { currentServer, changeChannel } = useGlobalContext();
  const { items, unreadCount, markAllRead, clearAll } = useNotifications();

  const goTo = (channelId: number) => {
    if (!currentServer) return;
    changeChannel(
      channelId,
      currentServer.technical_details.ipAddress,
      currentServer.technical_details.port,
    );
  };

  return (
    <DropdownMenu onOpenChange={(open) => open && markAllRead()}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
          <span className="sr-only">{translation("Notifications")}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-sm font-semibold">
            {translation("Notifications")}
          </span>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              {translation("Clear all")}
            </button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {items.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              {translation("No notifications.")}
            </p>
          ) : (
            <ul className="divide-y">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => goTo(n.channel_id)}
                    className={`flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-secondary ${
                      n.read ? "" : "bg-primary/5"
                    }`}
                  >
                    <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                      {n.type === "everyone" ? (
                        <UsersIcon size={14} />
                      ) : (
                        <AtSign size={14} />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm">
                        {n.type === "everyone"
                          ? translation("Mentioned everyone in")
                          : translation("Mentioned you in")}{" "}
                        <span className="font-medium">#{n.channel_name}</span>
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {n.message}
                      </span>
                      <span className="block text-[10px] text-muted-foreground/70">
                        {formattedDate(n.created_at as unknown as Date)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
