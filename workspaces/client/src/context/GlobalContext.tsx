"use client";
import {
  GlobalContextType,
  initialGlobalContext,
  localServer,
  Server,
  userData,
} from "@/lib/types";
import {
  changeChannel,
  changeServer,
  changeUser,
  getCurrentAccountToken,
  reloadServerList,
  sortServersByPort,
} from "@/lib/utils";
import { createSupabaseClient } from "@shared/supabase/createClient";
import { createContext, useContext, useState, useEffect } from "react";

export const GlobalContext =
  createContext<GlobalContextType>(initialGlobalContext);

export const GlobalContextProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [currentServer, setCurrentServer] = useState<Server | null>(null);
  const [currentUser, setCurrentUser] = useState<userData | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [serverList, setServerList] = useState<Server[]>([]);
  const [currentChannel, setCurrentChannel] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  // Message currently being replied to (shared between Messages + composer).
  const [replyingTo, setReplyingTo] = useState<any>(null);
  // Whether the main area shows the issue tracker instead of a chat channel.
  const [showIssues, setShowIssuesRaw] = useState<boolean>(false);
  // Whether the main area shows the voice screen-share stage instead of chat.
  const [showScreenShare, setShowScreenShare] = useState<boolean>(false);
  const supabase = createSupabaseClient();

  useEffect(() => {
    handleReloadServerList();
  }, []);

  sortServersByPort(serverList);

  async function handleGetAccountDetails(): Promise<userData | null> {
    setLoading(true);
    try {
      if (!currentServer) return null;

      const accountId = getCurrentAccountToken(currentServer);
      if (!accountId) return null;

      const { data, error } = await supabase
        .from("user_roles")
        .select(
          `
        id,
        user:users(id, username, email, photo_url),
        role:roles(
          role_name,
          role_color,
          permissions
        )
      `,
        )
        .eq("user_id", accountId)
        .single<userData>();

      if (error) {
        console.error("Error fetching account details:", error);
        return null;
      }

      return data;
    } catch (error) {
      console.error("Error fetching account details:", error);
      return null;
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    async function fetchAccountDetails() {
      const userDetail: userData | null = await handleGetAccountDetails();
      setCurrentUser(userDetail);
    }

    if (currentServer) {
      fetchAccountDetails();
    }
  }, [currentServer]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleChangeUser(token: string) {
    changeUser(token, currentServer);
    handleReloadServerList();
  }

  async function handleChangeServer(server: localServer) {
    await changeServer(
      server,
      setLoading,
      currentServer,
      setCurrentServer,
      setCurrentChannel,
      setServerList,
    );
    handleReloadServerList();
  }

  async function handleReloadServerList() {
    await reloadServerList(setServerList, setCurrentServer, setCurrentChannel);
    setLoading(false);
  }

  const fetchMessages = async () => {
    const { data, error } = await supabase
      .from("messages")
      .select(
        `
        id,
        message,
        files,
        created_at,
        reply_to,
        pinned,
        replyTo:messages!reply_to(
          id,
          message,
          userData:user_roles(user:users(username))
        ),
        userData:user_roles(
          id,
          user:users(id, username, photo_url),
          role:roles(
            role_name,
            role_color,
            permissions
          )
        )
      `,
      )
      .eq("channel_id", currentChannel)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error fetching messages:", error);
      return;
    }

    // PostgREST returns embedded relations (replyTo, its userData/user) as
    // arrays; flatten them to single objects so the UI can read
    // msg.replyTo.userData.user.username directly.
    const first = (v: any) => (Array.isArray(v) ? v[0] : v);
    const normalized = (data || []).map((m: any) => {
      const rt = first(m.replyTo);
      if (rt) {
        const ud = first(rt.userData);
        m.replyTo = {
          ...rt,
          userData: ud ? { ...ud, user: first(ud.user) } : null,
        };
      } else {
        m.replyTo = null;
      }
      return m;
    });

    setMessages(normalized);
  };

  useEffect(() => {
    if (!currentServer) return;

    const rolesSubscription = supabase
      .channel("roles")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "roles" },
        (payload: any) => {
          const updatedRoles = currentServer.roles.map((role) => {
            if (role.id === payload.new.id) {
              return {
                ...role,
                index: payload.new.index,
                role_name: payload.new.role_name,
                role_color: payload.new.role_color,
                permissions: payload.new.permissions,
              };
            }
            return role;
          });
          setCurrentServer({ ...currentServer, roles: updatedRoles });
          fetchMessages();
        },
      )
      .subscribe();

    const channelsSubscription = supabase
      .channel("channels")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "channels" },
        (payload: any) => {
          const updatedChannels = currentServer.channels.map((channel) => {
            if (channel.id === payload.new.id) {
              return {
                ...channel,
                index: payload.new.index,
                channel_name: payload.new.channel_name,
                channel_description: payload.new.channel_description,
                channel_permissions: payload.new.channel_permissions,
              };
            }
            return channel;
          });
          setCurrentServer({ ...currentServer, channels: updatedChannels });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(rolesSubscription);
      supabase.removeChannel(channelsSubscription);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentServer]);

  // Add function to change the currentChannel
  async function handleChangeChannel(
    channel_id: number,
    ipAddress: string,
    port: number,
  ) {
    if (!currentServer) return;

    // Selecting a chat channel leaves the issue tracker / screen-share view.
    setShowIssuesRaw(false);
    setShowScreenShare(false);
    changeChannel(channel_id, ipAddress, port, setCurrentChannel);
  }

  return (
    <GlobalContext.Provider
      value={{
        currentUser,
        currentServer,
        currentChannel,
        messages,
        setMessages,
        fetchMessages,
        changeServer: handleChangeServer,
        changeUser: handleChangeUser,
        reloadServerList: handleReloadServerList,
        serverList,
        loading,
        changeChannel: handleChangeChannel,
        setCurrentChannel,
        setCurrentServer,
        replyingTo,
        setReplyingTo,
        showIssues,
        setShowIssues: setShowIssuesRaw,
        showScreenShare,
        setShowScreenShare,
      }}
    >
      {children}
    </GlobalContext.Provider>
  );
};

export const useGlobalContext = () => useContext(GlobalContext);
