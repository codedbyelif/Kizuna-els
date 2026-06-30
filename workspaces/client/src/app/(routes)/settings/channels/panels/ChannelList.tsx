"use client";

import { useEffect, useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { GripVertical, Hash, PlusCircle, Volume2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useGlobalContext } from "@/context/GlobalContext";
import { Channel } from "@shared/types";
import { useTranslation } from "@/hooks/useTranslation";
import {
  useChannelContext,
  useChannelSettingsHook,
} from "@/context/settings/channels";

function ChannelRow({
  channel,
  isActive,
  onSelect,
}: {
  channel: Channel;
  isActive: boolean;
  onSelect: () => void;
}) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={channel}
      dragListener={false}
      dragControls={controls}
      className={`flex items-center justify-between p-3 rounded-lg cursor-pointer border bg-card ${
        isActive ? "border-primary" : "border hover:bg-secondary"
      }`}
      onClick={onSelect}
    >
      <div className="flex relative items-center gap-3">
        <div className="w-4 h-4 rounded-full absolute text-muted-foreground">
          {channel.channel_type === "text" ? (
            <Hash className="h-4 w-4" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
        </div>
        <span className="font-medium pl-6">{channel.channel_name}</span>
      </div>
      {/* Drag handle — only this grabs, so clicking the row still selects it */}
      <button
        type="button"
        aria-label="drag"
        onPointerDown={(e) => {
          e.stopPropagation();
          controls.start(e);
        }}
        onClick={(e) => e.stopPropagation()}
        className="cursor-grab touch-none text-muted-foreground hover:text-foreground active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" />
      </button>
    </Reorder.Item>
  );
}

export function ChannelList({
  handleDialogOpen,
}: {
  handleDialogOpen: (open: boolean) => void;
}) {
  const translation = useTranslation();
  const { currentServer } = useGlobalContext();
  const { activeChannel } = useChannelContext();
  const { changeActiveChannel, reorderChannels } = useChannelSettingsHook();

  // Local ordered copy, kept in sync with the server's channels by index.
  const [items, setItems] = useState<Channel[]>(
    () =>
      (currentServer?.channels || [])
        .slice()
        .sort((a, b) => a.index - b.index) as Channel[],
  );

  useEffect(() => {
    setItems(
      (currentServer?.channels || [])
        .slice()
        .sort((a, b) => a.index - b.index) as Channel[],
    );
    // Re-sync when the channel set changes (create/delete/reorder persisted).
  }, [currentServer?.channels]);

  const persistOrder = () => {
    reorderChannels(items.map((c) => ({ id: c.id })));
  };

  return (
    <Card className="lg:w-1/4 md:min-w-[300px] h-2/3 lg:h-full">
      <ScrollArea className="h-full">
        <CardHeader className="sm:px-4">
          <CardTitle>{translation("Channels")}</CardTitle>
          <CardDescription>
            {translation(
              "Drag to reorder, or select a channel to edit its permissions.",
            )}
          </CardDescription>
          <div className="w-full pt-4">
            <Button
              data-tutorial="create_channel"
              className="gap-2 w-full"
              onClick={() => handleDialogOpen(true)}
            >
              <PlusCircle size={16} />
              {translation("Create Channel")}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="sm:px-4">
          <Reorder.Group
            axis="y"
            values={items}
            onReorder={setItems}
            onPointerUp={persistOrder}
            className="space-y-2"
          >
            {items.map((channel) => (
              <ChannelRow
                key={channel.id}
                channel={channel}
                isActive={!!activeChannel && channel.id === activeChannel.id}
                onSelect={() => changeActiveChannel(channel)}
              />
            ))}
          </Reorder.Group>
        </CardContent>
        <ScrollBar />
      </ScrollArea>
    </Card>
  );
}
