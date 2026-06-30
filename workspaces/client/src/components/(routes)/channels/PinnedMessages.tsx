"use client";

import { Pin } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useGlobalContext } from "@/context/GlobalContext";
import { useTranslation } from "@/hooks/useTranslation";

/**
 * Shows the pinned messages of the current channel in a dropdown next to the
 * channel header.
 */
export default function PinnedMessages() {
  const translation = useTranslation();
  const { messages } = useGlobalContext();

  const pinned = (messages || []).filter((m: any) => m.pinned);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Pin className="h-4 w-4" />
          {pinned.length > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
              {pinned.length}
            </span>
          )}
          <span className="sr-only">{translation("Pinned messages")}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="border-b px-3 py-2 text-sm font-semibold">
          {translation("Pinned messages")}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {pinned.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              {translation("No pinned messages.")}
            </p>
          ) : (
            <ul className="divide-y">
              {pinned.map((m: any) => (
                <li key={m.id} className="px-3 py-2.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {m.userData?.user?.username}
                  </p>
                  <p className="break-words text-sm">{m.message}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
