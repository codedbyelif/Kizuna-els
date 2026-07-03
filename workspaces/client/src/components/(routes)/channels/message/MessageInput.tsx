import { useState, useEffect, useCallback, useRef } from "react";
import { Send, Upload, X, Hash, AtSign, Slash } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useMentionAutocomplete } from "@/hooks/useMentionAutocomplete";
import { useTranslation } from "@/hooks/useTranslation";
import Image from "next/image";
import { sendMessage, clearChannel } from "@/lib/messages";
import { useGlobalContext } from "@/context/GlobalContext";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MicOff } from "lucide-react";
import { apiHandler } from "@/lib/handlers/api";
import { getCurrentAccountToken } from "@/lib/utils";
import GifPicker from "./GifPicker";

export default function MessageInput() {
  const {
    currentUser,
    currentChannel,
    currentServer,
    replyingTo,
    setReplyingTo,
    fetchMessages,
  } = useGlobalContext();
  const canManageMessages = !!currentUser?.role?.permissions?.manage_messages;
  const translation = useTranslation();
  const [inputValue, setInputValue] = useState<string>("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [selectedPreview, setSelectedPreview] = useState<string | null>(null); // Açılacak görseli tutacak state
  const [channelBanned, setChannelBanned] = useState(false);

  // @user / #channel autocomplete
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const mention = useMentionAutocomplete();
  const [activeIndex, setActiveIndex] = useState(0);

  // Composer height: grow with content up to MAX_ROWS lines, then scroll.
  const MAX_ROWS = 5;
  const autoResize = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    // Reset first so shrinking works, then grow to content capped at MAX_ROWS.
    el.style.height = "auto";
    const styles = window.getComputedStyle(el);
    const lineHeight = parseFloat(styles.lineHeight) || 20;
    const padding =
      parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
    const maxHeight = lineHeight * MAX_ROWS + padding;
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
    el.style.overflowY = el.scrollHeight > maxHeight ? "auto" : "hidden";
  }, []);

  // Re-fit whenever the value changes (typing, send-clear, suggestion insert).
  useEffect(() => {
    autoResize();
  }, [inputValue, autoResize]);

  // Re-detect a mention token whenever value/caret changes.
  const refreshMention = (value: string) => {
    const caret = inputRef.current?.selectionStart ?? value.length;
    mention.detect(value, caret);
    setActiveIndex(0);
  };

  const pickSuggestion = (index: number) => {
    const s = mention.suggestions[index];
    if (!s) return;
    const { value, caret } = mention.applySuggestion(inputValue, s);
    setInputValue(value);
    // Restore caret just after the inserted mention.
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(caret, caret);
      }
    });
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedFiles([]);
        setPreviewUrls([]);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handlePaste = useCallback((event: ClipboardEvent) => {
    const clipboardItems = event.clipboardData?.items;
    if (!clipboardItems) return;

    const images: File[] = [];
    for (let i = 0; i < clipboardItems.length; i++) {
      const item = clipboardItems[i];
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) images.push(file);
      }
    }

    if (images.length > 0) {
      addFiles(images);
    }
  }, []);

  useEffect(() => {
    document.addEventListener("paste", handlePaste);
    return () => {
      document.removeEventListener("paste", handlePaste);
    };
  }, [handlePaste]);

  // Reflect channel bans in the UI: if the current user is banned from this
  // channel, switch the composer to a read-only notice. (The DB also enforces
  // this via RLS, so this is purely for feedback.)
  useEffect(() => {
    const myId = getCurrentAccountToken(currentServer);
    if (!myId || !currentChannel) {
      setChannelBanned(false);
      return;
    }
    let active = true;
    apiHandler("/api/channel-management/get-channel-bans", null, "GET")
      .then((res) => {
        if (!active) return;
        const now = Date.now();
        const banned = (res?.bans || []).some(
          (b: { user_id: string; channel_id: number; expires_at: string | null }) =>
            b.user_id === myId &&
            b.channel_id === currentChannel &&
            (!b.expires_at || new Date(b.expires_at).getTime() > now),
        );
        setChannelBanned(banned);
      })
      .catch(() => active && setChannelBanned(false));
    return () => {
      active = false;
    };
  }, [currentServer, currentChannel]);

  if (!currentUser || !currentChannel) {
    return null;
  }

  // When the user is in the "kurallar" channel, expose this input as the
  // tutorial target so the onboarding spotlight points at where to type a rule.
  const onRulesChannel =
    currentServer?.channels?.find((c: any) => c.id === currentChannel)
      ?.channel_name?.toLowerCase() === "kurallar";

  async function handleSubmit() {
    if (!currentUser) {
      throw new Error(translation("User not found"));
    }

    const trimmedInput = inputValue.trim();

    if (trimmedInput === "" && selectedFiles.length === 0) {
      return;
    }

    // /clear command — wipe the channel (manage_messages only).
    if (trimmedInput === "/clear" && canManageMessages) {
      setInputValue("");
      await clearChannel(
        currentChannel,
        currentUser.id,
        currentUser.user.username,
      );
      await fetchMessages();
      return;
    }

    await sendMessage(
      trimmedInput,
      selectedFiles,
      currentUser.id,
      currentChannel,
      [],
      replyingTo?.id ?? null
    );

    setInputValue("");
    setSelectedFiles([]);
    setPreviewUrls([]);
    setReplyingTo(null);
  }

  async function handleSendGif(url: string) {
    if (!currentUser || !currentChannel) return;
    // GIFs are already-hosted URLs — send immediately, no upload, no text.
    await sendMessage("", [], currentUser.id, currentChannel, [url]);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    if (event.target.files) {
      const files = Array.from(event.target.files);
      addFiles(files);
    }
  }

  function addFiles(files: File[]) {
    setSelectedFiles(prevSelectedFiles => [...prevSelectedFiles, ...files]);
    setPreviewUrls(prevUrls => [
      ...prevUrls,
      ...files.map(file => URL.createObjectURL(file)),
    ]);
  }

  function removeFile(index: number) {
    setSelectedFiles(prevFiles => prevFiles.filter((_, i) => i !== index));
    setPreviewUrls(prevUrls => prevUrls.filter((_, i) => i !== index));
  }

  if (channelBanned) {
    return (
      <div className="w-full absolute bottom-0 bg-background p-4">
        <div className="flex items-center justify-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-600 dark:text-amber-400">
          <MicOff size={16} />
          {translation("You are banned from sending messages in this channel.")}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full absolute bottom-0 bg-background p-2 pb-6 flex flex-col gap-2">
      {replyingTo && (
        <div className="flex items-center justify-between gap-2 rounded-md border-l-2 border-primary bg-secondary/60 px-3 py-1.5 text-sm">
          <span className="truncate text-muted-foreground">
            {translation("Replying to")}{" "}
            <span className="font-medium text-foreground">
              {replyingTo.userData?.user?.username}
            </span>
            {replyingTo.message ? `: ${replyingTo.message}` : ""}
          </span>
          <button
            type="button"
            onClick={() => setReplyingTo(null)}
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            <X size={14} />
          </button>
        </div>
      )}
      {selectedFiles.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {selectedFiles.map((file, index) => (
            <div key={index} className="relative group">
              {file.type.startsWith("image/") ? (
                <div className="relative">
                  <Dialog>
                    <DialogTrigger asChild>
                      <button
                        onClick={() => setSelectedPreview(previewUrls[index])}
                      >
                        <Image
                          src={previewUrls[index]}
                          alt={file.name}
                          width={80}
                          height={80}
                          className="w-20 h-20 object-cover rounded-lg border cursor-pointer"
                        />
                      </button>
                    </DialogTrigger>

                    <DialogContent className="p-0 max-w-3xl">
                      <div className="relative w-full h-full">
                        <Image
                          src={selectedPreview || ""}
                          alt="Preview"
                          layout="responsive"
                          width={500}
                          height={500}
                          className="w-full h-auto rounded-lg"
                        />
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              ) : (
                <div className="w-20 h-20 flex items-center justify-center bg-gray-200 rounded-lg border">
                  <p className="text-xs text-gray-600">{file.name}</p>
                </div>
              )}

              <button
                onClick={() => removeFile(index)}
                className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 sm:opacity-0 sm:group-hover:opacity-100 opacity-100 hover:bg-primary transition"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
      <div
        className="relative flex items-end gap-1.5 w-full rounded-2xl border border-border bg-secondary/40 pl-2 pr-6 py-1.5 shadow-sm transition-colors focus-within:border-primary/60 focus-within:bg-secondary/60"
        data-tutorial={onRulesChannel ? "rule_input" : undefined}
      >
        <input
          id="file-upload"
          type="file"
          className="hidden"
          multiple
          onChange={handleFileChange}
        />
        <Button
          variant="ghost"
          size="icon"
          className="size-9 shrink-0 rounded-full text-muted-foreground hover:text-foreground"
          onClick={() => document.getElementById("file-upload")?.click()}
        >
          <Upload className="size-5" />
        </Button>

        <GifPicker onSelect={handleSendGif} />

        {/* Mention / channel autocomplete dropdown */}
        {mention.active && (
          <div className="absolute bottom-full left-16 z-50 mb-2 flex max-h-[40vh] w-72 max-w-[calc(100%-5rem)] flex-col overflow-hidden rounded-lg border bg-popover shadow-lg">
            <div className="flex shrink-0 items-center gap-1.5 border-b px-3 py-1.5 text-xs text-muted-foreground">
              {mention.trigger === "@" ? (
                <>
                  <AtSign size={12} /> {translation("Members")}
                </>
              ) : mention.trigger === "#" ? (
                <>
                  <Hash size={12} /> {translation("Channels")}
                </>
              ) : (
                <>
                  <Slash size={12} /> {translation("Commands")}
                </>
              )}
            </div>
            <ul className="flex-1 overflow-y-auto py-1">
              {mention.suggestions.map((s, i) => (
                <li key={`${s.type}-${s.value}`}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      pickSuggestion(i);
                    }}
                    onMouseEnter={() => setActiveIndex(i)}
                    className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm ${
                      i === activeIndex ? "bg-secondary" : "hover:bg-secondary/60"
                    }`}
                  >
                    {s.type === "user" ? (
                      <Avatar className="size-6">
                        <AvatarImage src={s.photo_url} alt={s.label} />
                        <AvatarFallback className="text-[10px]">
                          {s.label.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                    ) : s.type === "command" ? (
                      <Slash size={16} className="shrink-0 text-primary" />
                    ) : (
                      <Hash size={16} className="text-muted-foreground" />
                    )}
                    <span className="truncate font-medium">{s.label}</span>
                    {s.description && (
                      <span className="ml-auto truncate text-xs text-muted-foreground">
                        {translation(s.description)}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <textarea
          ref={inputRef}
          value={inputValue}
          rows={1}
          onChange={e => {
            setInputValue(e.target.value);
            refreshMention(e.target.value);
          }}
          onKeyUp={e => {
            // Keep detection in sync when moving the caret with arrows/clicks.
            if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
              refreshMention((e.target as HTMLTextAreaElement).value);
            }
          }}
          onKeyDown={e => {
            if (mention.active) {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex(i => (i + 1) % mention.suggestions.length);
                return;
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex(
                  i =>
                    (i - 1 + mention.suggestions.length) %
                    mention.suggestions.length,
                );
                return;
              }
              if (e.key === "Enter" || e.key === "Tab") {
                e.preventDefault();
                pickSuggestion(activeIndex);
                return;
              }
              if (e.key === "Escape") {
                e.preventDefault();
                mention.reset();
                return;
              }
            }
            // Enter sends; Shift+Enter inserts a newline (default textarea behavior).
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          className="min-h-[2.75rem] flex-1 resize-none border-0 bg-transparent px-2 py-2.5 text-base leading-5 shadow-none outline-none placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
          placeholder={translation("Send a message")}
        />

        <Button
          size="icon"
          onClick={handleSubmit}
          disabled={uploading}
          className="size-9 shrink-0 rounded-full"
        >
          {uploading ? (
            <span className="text-xs">…</span>
          ) : (
            <Send className="size-4" />
          )}
        </Button>
      </div>
    </div>
  );
}
