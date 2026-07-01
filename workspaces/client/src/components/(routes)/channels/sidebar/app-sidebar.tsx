"use client";

import { NavTabs } from "./nav-tabs";
import { NavUser } from "./nav-user";
import { VoiceControlBar } from "@/components/(routes)/channels/voice/VoiceControlBar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";
import { ServerSwitcher } from "./server-switcher";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <ServerSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <NavTabs />
      </SidebarContent>
      <SidebarFooter className="pb-10">
        <VoiceControlBar />
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
