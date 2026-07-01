"use client";

import { Hash, Volume2 } from "lucide-react";

import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Channel } from "@/lib/types";
import { useGlobalContext } from "@/context/GlobalContext";
import { useVoice } from "@/context/voice/VoiceProvider";
import { VoiceParticipants } from "@/components/(routes)/channels/voice/VoiceParticipants";

export function Channels() {
  const { changeChannel, currentServer, currentChannel, setCurrentChannel } =
    useGlobalContext();
  const voice = useVoice();
  const { toggleSidebar, isMobile } = useSidebar();
  function handleChangeChannel(
    channel_id: number,
    ipAddress: string,
    port: number,
  ) {
    if (!currentServer) return;
    changeChannel(channel_id, ipAddress, port, setCurrentChannel);
    if (isMobile) toggleSidebar();
  }

  // Clicking a voice channel joins/leaves voice (separate from text selection).
  function handleChannelClick(channel: Channel) {
    if (channel.channel_type === "voice") {
      voice.join(channel as any);
      return;
    }
    handleChangeChannel(
      channel.id,
      currentServer!.technical_details.ipAddress,
      currentServer!.technical_details.port,
    );
  }

  if (!currentServer) return null;
  return (
    <SidebarGroup>
      <SidebarMenu>
        {currentServer.channels
          .slice()
          .sort((a, b) => a.index - b.index)
          .map((channel: Channel, index: number) => {
            const isActive =
              channel.channel_type === "voice"
                ? voice.connectedChannelId === channel.id
                : channel.id === currentChannel;
            return (
              <div key={index}>
                <SidebarMenuItem
                  data-tutorial={
                    channel.channel_name?.toLowerCase() === "kurallar"
                      ? "add_rule"
                      : undefined
                  }
                  onClick={() => handleChannelClick(channel)}
                  className={`hover:bg-sidebar-accent text-foreground/50 ${isActive && "bg-sidebar-accent text-foreground"} p-2.5 rounded-md hover:cursor-pointer flex gap-2.5 items-center transition-all`}
                >
                  {channel.channel_type === "text" ? (
                    <Hash className="h-5 w-5 shrink-0" />
                  ) : (
                    <Volume2 className="h-5 w-5 shrink-0" />
                  )}
                  <span className="text-base truncate max-w-[210px]">
                    {channel.channel_name}
                  </span>
                </SidebarMenuItem>
                {channel.channel_type === "voice" && (
                  <VoiceParticipants channelId={channel.id} />
                )}
              </div>
            );
          })}
      </SidebarMenu>
    </SidebarGroup>
  );
}
