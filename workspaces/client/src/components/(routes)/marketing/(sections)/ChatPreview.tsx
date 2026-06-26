"use client";

import {
  Hash,
  Volume2,
  Plus,
  Send,
  Search,
  Settings,
  Smile,
  Paperclip,
  FileText,
  Download,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

/**
 * Self-contained mock of the Kizuna chat screen used as the hero visual on the
 * landing page. Shows a shared photo (served from /public) and a shared
 * document, so it reads as a real conversation with file sharing. Adapts to
 * light & dark mode via theme tokens.
 */

type MockDoc = { name: string; size: string };

type MockMessage = {
  name: string;
  color: string;
  time: string;
  text: string;
  image?: string;
  doc?: MockDoc;
};

const channels = [
  { name: "Kizuna", icon: Hash, active: true },
  { name: "Genel", icon: Hash },
  { name: "Moderatör", icon: Hash },
  { name: "Sesli Sohbet", icon: Volume2 },
];

const messages: MockMessage[] = [
  {
    name: "Elif",
    color: "#3584e4",
    time: "12:01",
    text: "Yeni sürüm yayında, dosya paylaşımı da geldi 🎉",
  },
  {
    name: "Enes",
    color: "#2ec27e",
    time: "12:02",
    text: "Toplantı notlarını da ekledim:",
    doc: { name: "toplanti-notlari.pdf", size: "248 KB" },
  },
  {
    name: "Salih",
    color: "#e01b24",
    time: "12:03",
    text: "Bu akşamki manzara 🌙",
    image: "/chat-shared-photo.jpg",
  },
  {
    name: "Elif",
    color: "#3584e4",
    time: "12:04",
    text: "Çok güzelmiş! 😍",
  },
  {
    name: "Enes",
    color: "#2ec27e",
    time: "12:05",
    text: "Roller ve kanallar da gerçek zamanlı güncelleniyor, deneyin.",
  },
  {
    name: "Salih",
    color: "#e01b24",
    time: "12:06",
    text: "Kendi sunucumuzu kurmak çok kolaymış, tebrikler 👏",
  },
];

export default function ChatPreview(): JSX.Element {
  const translation = useTranslation();

  return (
    <div className="flex h-full w-full overflow-hidden rounded-xl border bg-background text-left text-foreground shadow-2xl shadow-black/5">
      {/* Server rail */}
      <div className="hidden w-16 shrink-0 flex-col items-center gap-3 border-r bg-secondary/60 py-4 sm:flex">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-base font-bold text-primary-foreground">
          K
        </div>
        <div className="h-px w-7 bg-border" />
        {["A", "B"].map((s) => (
          <div
            key={s}
            className="flex h-11 w-11 items-center justify-center rounded-3xl bg-muted text-sm font-semibold text-muted-foreground transition-all hover:rounded-2xl hover:bg-accent"
          >
            {s}
          </div>
        ))}
        <button
          aria-label="Add server"
          className="flex h-11 w-11 items-center justify-center rounded-3xl border border-dashed border-border text-primary transition-all hover:rounded-2xl hover:bg-accent"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>

      {/* Channel list */}
      <div className="hidden w-52 shrink-0 flex-col border-r bg-secondary/30 md:flex">
        <div className="flex items-center justify-between border-b px-4 py-3.5">
          <span className="truncate text-sm font-semibold">
            {translation("Kizuna Server")}
          </span>
          <Settings className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="flex items-center gap-2 px-3 py-2.5">
          <div className="flex w-full items-center gap-2 rounded-md bg-muted/70 px-2.5 py-1.5">
            <Search className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">
              {translation("Search")}
            </span>
          </div>
        </div>
        <nav className="flex flex-col gap-0.5 px-2">
          {channels.map(({ name, icon: Icon, active }) => (
            <div
              key={name}
              className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                active
                  ? "bg-accent font-medium text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent/50"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{name}</span>
            </div>
          ))}
        </nav>
      </div>

      {/* Conversation */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b px-4 py-3.5">
          <Hash className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-semibold">Kizuna</span>
          <span className="ml-1 hidden truncate text-xs text-muted-foreground sm:inline">
            — {translation("privacy-first")} {translation(" chat begins")}
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-5">
          {messages.map((msg, i) => (
            <div key={i} className="flex items-start gap-3">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
                style={{ backgroundColor: msg.color }}
              >
                {msg.name.charAt(0)}
              </div>
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span
                    className="text-sm font-medium"
                    style={{ color: msg.color }}
                  >
                    {msg.name}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {msg.time}
                  </span>
                </div>
                <p className="break-words text-sm text-foreground/90">
                  {msg.text}
                </p>
                {msg.doc && (
                  <div className="mt-2 flex w-56 max-w-full items-center gap-3 rounded-lg border bg-muted/40 px-3 py-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium">
                        {msg.doc.name}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {msg.doc.size}
                      </p>
                    </div>
                    <Download className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </div>
                )}
                {msg.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={msg.image}
                    alt="Paylaşılan fotoğraf"
                    className="mt-2 h-40 w-56 max-w-full rounded-lg border object-cover"
                  />
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Composer */}
        <div className="px-4 pb-5">
          <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2.5">
            <button
              aria-label="Attach file"
              className="text-muted-foreground transition-colors hover:text-primary"
            >
              <Paperclip className="h-5 w-5" />
            </button>
            <span className="flex-1 truncate text-sm text-muted-foreground">
              {translation("Send a message")}
            </span>
            <Smile className="h-5 w-5 text-muted-foreground" />
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Send className="h-4 w-4" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
