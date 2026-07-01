import { useGlobalContext } from "@/context/GlobalContext";
import { createSupabaseClient } from "@shared/supabase/createClient";
import { useEffect, useRef, useState } from "react";
import { useFormattedDate } from "@/lib/translation";
import {
  ChevronDown,
  MessagesSquare,
  OctagonAlert,
  Reply,
  CornerUpRight,
  Pencil,
  Trash2,
  Check,
  X as XIcon,
  Pin,
  PinOff,
} from "lucide-react";
import { deleteMessage, editMessage, pinMessage } from "@/lib/messages";
import { useTranslation } from "@/hooks/useTranslation";
import { ImagePreview } from "@/lib/handlers/imagePreview";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageText, mentionsUser } from "./MessageText";

const Messages = () => {
  const {
    currentUser,
    currentChannel,
    messages,
    setMessages,
    fetchMessages,
    setReplyingTo,
  } = useGlobalContext();
  const canManageMessages = !!currentUser?.role?.permissions?.manage_messages;
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");

  const isOwn = (msg: any) => msg.userData?.id === currentUser?.id;

  const handleDelete = async (msg: any) => {
    if (!currentUser) return;
    const res = await deleteMessage(msg.id, currentUser.id, canManageMessages);
    if (!res?.error) {
      setMessages((prev: any[]) => prev.filter((m) => m.id !== msg.id));
    }
  };

  const handlePin = async (msg: any) => {
    const res = await pinMessage(msg.id, !msg.pinned);
    if (!res?.error) {
      setMessages((prev: any[]) =>
        prev.map((m) => (m.id === msg.id ? { ...m, pinned: !msg.pinned } : m)),
      );
    }
  };

  const startEdit = (msg: any) => {
    setEditingId(msg.id);
    setEditText(msg.message || "");
  };

  const saveEdit = async (msg: any) => {
    if (!currentUser) return;
    const text = editText.trim();
    if (text && text !== msg.message) {
      const res = await editMessage(msg.id, currentUser.id, text);
      if (!res?.error) {
        setMessages((prev: any[]) =>
          prev.map((m) => (m.id === msg.id ? { ...m, message: text } : m)),
        );
      }
    }
    setEditingId(null);
    setEditText("");
  };
  const supabase = createSupabaseClient();
  const formattedDate = useFormattedDate();
  const translation = useTranslation();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const scrollTimeout = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      const container = messagesEndRef.current.parentElement;
      if (container && container.scrollHeight <= container.clientHeight) {
        setIsAtBottom(true);
      }
    }
  }, [messages]);

  useEffect(() => {
    if (messagesEndRef.current && isAtBottom) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isAtBottom]);

  useEffect(() => {
    if (!currentChannel) return;
    console.log(currentChannel);
    fetchMessages();

    const subscription = supabase
      .channel("messages")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `channel_id=eq.${currentChannel}`,
        },
        async payload => {
          const { data: userData, error: userError } = await supabase
            .from("user_roles")
            .select(
              `
              id,
              user:users(id, username, photo_url),
              role:roles(
                role_name,
                role_color,
                permissions
              )
            `
            )
            .eq("id", payload.new.user_role_id)
            .single();

          if (userError) {
            console.error("Error fetching user:", userError);
            return;
          }

          // If this message is a reply, fetch the quoted parent for rendering.
          let replyTo = null;
          if (payload.new.reply_to) {
            const { data: parent } = await supabase
              .from("messages")
              .select(
                `id, message, userData:user_roles(user:users(username))`,
              )
              .eq("id", payload.new.reply_to)
              .single();
            // Flatten PostgREST array-shaped embeds to single objects.
            const first = (v: any) => (Array.isArray(v) ? v[0] : v);
            if (parent) {
              const ud = first((parent as any).userData);
              replyTo = {
                ...parent,
                userData: ud ? { ...ud, user: first(ud.user) } : null,
              };
            }
          }

          const newMessage = {
            channel_id: payload.new.channel_id,
            created_at: payload.new.created_at,
            files: payload.new.files,
            id: payload.new.id,
            message: payload.new.message,
            reply_to: payload.new.reply_to,
            replyTo,
            userData,
          };

          setMessages((prevMessages: any) => [...prevMessages, newMessage]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentChannel]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;

    if (scrollHeight <= clientHeight) {
      setIsAtBottom(true);
    } else {
      if (scrollTimeout.current) clearTimeout(scrollTimeout.current);

      scrollTimeout.current = setTimeout(() => {
        setIsAtBottom(scrollHeight - scrollTop <= clientHeight + 50);
      }, 100);
    }
  };

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  if (!currentUser) {
    if (!currentChannel) return null;
    return (
      <div className="w-full h-full flex flex-col gap-5 items-center justify-center">
        <OctagonAlert
          width={100}
          height={100}
          className="text-primary -mt-24"
        />
        <h1 className="text-foreground sm:text-lg text-md">
          {translation("You need to be logged in to see messages.")}
        </h1>
      </div>
    );
  }

  return (
    <div
      className="p-4 h-full mb-24 my-16 overflow-auto"
      onScroll={handleScroll}
      style={{ maxHeight: "100vh" }}
    >
      <div className="space-y-2 p-4 h-full w-full">
        {messages.length === 0 ? (
          <div className="flex flex-col gap-5 h-[calc(100vh-200px)] items-center justify-center">
            <MessagesSquare width={100} height={100} className="text-primary" />

            <h1 className="text-foreground text-lg">
              {translation("No messages yet.")}
            </h1>
          </div>
        ) : (
          messages.map(msg => {
            const text = msg.message || "";
            const mentionsMe =
              mentionsUser(text, currentUser?.user?.username) ||
              /(^|\s)@(everyone|herkes)(?![A-Za-z])/i.test(text);
            return (
            <div
              key={msg.id}
              className={`group relative flex gap-5 justify-start items-start p-4 pt-2 rounded-md text-foreground ${
                mentionsMe
                  ? "bg-primary/10 shadow-[inset_3px_0_0_0_hsl(var(--primary))] ring-1 ring-primary/30"
                  : "hover:bg-accent"
              }`}
            >
              <div className="absolute right-3 top-2 hidden gap-1 rounded-md border bg-background p-1 shadow-sm group-hover:flex">
                {canManageMessages && (
                  <button
                    type="button"
                    onClick={() => setReplyingTo(msg)}
                    title={translation("Reply")}
                    className="rounded p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    <Reply size={15} />
                  </button>
                )}
                {canManageMessages && (
                  <button
                    type="button"
                    onClick={() => handlePin(msg)}
                    title={msg.pinned ? translation("Unpin") : translation("Pin")}
                    className={`rounded p-1 transition-colors hover:bg-secondary ${
                      msg.pinned
                        ? "text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {msg.pinned ? <PinOff size={15} /> : <Pin size={15} />}
                  </button>
                )}
                {isOwn(msg) && (
                  <>
                    <button
                      type="button"
                      onClick={() => startEdit(msg)}
                      title={translation("Edit")}
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(msg)}
                      title={translation("Delete")}
                      className="rounded p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
              <Avatar className="h-10 w-10 mt-2">
                <AvatarImage src={msg.userData.user.photo_url} />

                <AvatarFallback className="text-2xl">
                  {msg.userData.user.username.charAt(0)}
                </AvatarFallback>
              </Avatar>

              <div className="flex flex-col min-w-0">
                {msg.pinned && (
                  <div className="mb-1 flex items-center gap-1 text-[11px] text-primary">
                    <Pin size={11} /> {translation("Pinned")}
                  </div>
                )}
                {/* Quoted parent when this message is a reply */}
                {msg.replyTo && (
                  <div className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CornerUpRight size={12} className="shrink-0" />
                    <span className="font-medium">
                      {msg.replyTo.userData?.user?.username || "?"}
                    </span>
                    <span className="truncate max-w-[320px] opacity-80">
                      {msg.replyTo.message || translation("(attachment)")}
                    </span>
                  </div>
                )}
                <div className="flex gap-2 items-center">
                  <h3
                    className="font-medium truncate max-w-[300px]"
                    style={{ color: msg.userData.role.role_color }}
                  >
                    {msg.userData.user.username}
                  </h3>

                  <h4 className="text-xs text-gray-500">
                    {formattedDate(msg.created_at)}
                  </h4>
                </div>

                <div>
                  {editingId === msg.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        autoFocus
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveEdit(msg);
                          if (e.key === "Escape") {
                            setEditingId(null);
                            setEditText("");
                          }
                        }}
                        className="w-full rounded-md border bg-background px-2 py-1 text-sm outline-none focus:ring-1 focus:ring-primary"
                      />
                      <button
                        type="button"
                        onClick={() => saveEdit(msg)}
                        className="rounded p-1 text-primary hover:bg-secondary"
                        title={translation("Save")}
                      >
                        <Check size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditText("");
                        }}
                        className="rounded p-1 text-muted-foreground hover:bg-secondary"
                        title={translation("Cancel")}
                      >
                        <XIcon size={16} />
                      </button>
                    </div>
                  ) : (
                    msg.message && <MessageText text={msg.message} />
                  )}

                  {msg.files.length > 0 && <ImagePreview images={msg.files} />}
                </div>
              </div>
            </div>
            );
          })
        )}

        <div ref={messagesEndRef} />
        {!isAtBottom && (
          <button
            onClick={scrollToBottom}
            className="fixed bottom-32 right-6 p-3 bg-primary  transition-all rounded-md shadow-lg"
          >
            <ChevronDown />
          </button>
        )}
      </div>
    </div>
  );
};

export default Messages;
