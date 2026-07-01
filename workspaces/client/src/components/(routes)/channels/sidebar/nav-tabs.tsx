"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SidebarGroup } from "@/components/ui/sidebar";
import { Tabs, TabsContent, TabsTrigger, TabsList } from "@/components/ui/tabs";
import { Channels } from "./nav-main/channels";
import { Users } from "./nav-main/users";
import { useTranslation } from "@/hooks/useTranslation";
import { useGlobalContext } from "@/context/GlobalContext";
import LoadingTabs from "./nav-main/loadingTabs";

// Order of tabs, so we can animate the slide direction based on movement.
const TAB_ORDER = ["channels", "users", "issues"];

export function NavTabs() {
  const { currentServer, loading, currentUser, setShowIssues } =
    useGlobalContext();
  const translation = useTranslation();

  const [tab, setTab] = useState("channels");
  const [prevTab, setPrevTab] = useState("channels");

  if (loading || !currentServer) {
    return <LoadingTabs />;
  }

  const dir =
    TAB_ORDER.indexOf(tab) >= TAB_ORDER.indexOf(prevTab) ? 1 : -1;

  const handleChange = (v: string) => {
    setPrevTab(tab);
    setTab(v);
    setShowIssues(v === "issues");
  };

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      {currentUser && (
        <Tabs value={tab} onValueChange={handleChange} className="w-full">
          <TabsList className="grid h-auto w-full grid-cols-3 gap-1.5 rounded-full p-1.5">
            <TabsTrigger value="channels" className="rounded-full py-2 text-sm">
              {translation("Channels")}
            </TabsTrigger>
            <TabsTrigger
              value="users"
              className="rounded-full py-2 text-sm text-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              {translation("Users")}
            </TabsTrigger>
            <TabsTrigger
              value="issues"
              className="rounded-full py-2 text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              {translation("Issues")}
            </TabsTrigger>
          </TabsList>

          {/* Animate the active panel in/out when switching tabs */}
          <div className="relative mt-4 overflow-hidden">
            <AnimatePresence mode="wait" initial={false} custom={dir}>
              <motion.div
                key={tab}
                custom={dir}
                initial={{ opacity: 0, x: dir * 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: dir * -24 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
              >
                {tab === "channels" && (
                  <TabsContent value="channels" forceMount>
                    <Channels />
                  </TabsContent>
                )}
                {tab === "users" && (
                  <TabsContent value="users" forceMount>
                    <Users roles={currentServer.roles} />
                  </TabsContent>
                )}
                {tab === "issues" && (
                  <TabsContent value="issues" forceMount>
                    <p className="px-2 text-sm text-muted-foreground">
                      {translation("The issue board is shown on the right.")}
                    </p>
                  </TabsContent>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </Tabs>
      )}
    </SidebarGroup>
  );
}
