"use client"

import { Hash, Send, Plus, Smile, Link2 } from "lucide-react"

/**
 * Mobile Kizuna chat screen, sized to sit inside the iPhone frame on the hero.
 * Self-contained — colored-disc avatars, mentions, a link card, a shared photo
 * and a document card, brand-green accents. No external data.
 */

// A message body can be plain text or rich segments (text / @mention / link).
type Seg =
  | { type: "text"; value: string }
  | { type: "mention"; value: string }
  | { type: "link"; value: string }

type Msg = {
  name: string
  color: string
  time: string
  body: Seg[]
  image?: string
  doc?: { name: string; size: string }
  link?: { title: string; url: string }
  me?: boolean
}

const t = (value: string): Seg => ({ type: "text", value })
const at = (value: string): Seg => ({ type: "mention", value })
const url = (value: string): Seg => ({ type: "link", value })

const messages: Msg[] = [
  {
    name: "Elif",
    color: "#3b82f6",
    time: "12:01",
    body: [t("Yeni sürüm yayında, dosya paylaşımı da geldi 🎉")],
  },
  {
    name: "Enes",
    color: "#22c55e",
    time: "12:02",
    body: [at("@moderatör"), t(" toplantı notlarını ekledim:")],
    doc: { name: "toplanti-notlari.pdf", size: "248 KB" },
  },
  {
    name: "Kartal",
    color: "#a855f7",
    time: "12:02",
    body: [t("Dokümana da göz atın 👇 "), url("kizuna.dev/docs")],
    link: { title: "Kizuna · Self-hosted chat", url: "kizuna.dev/docs" },
  },
  {
    name: "Salih",
    color: "#ef4444",
    time: "12:03",
    body: [t("Bu akşamki manzara 🌙")],
    image: "/images/chat-shared-photo.jpg",
  },
  {
    name: "Sen",
    color: "#16a34a",
    time: "12:04",
    body: [at("@herkes"), t(" harika görünüyor, kendi sunucumuz çok hızlı 🚀")],
    me: true,
  },
]

function renderBody(body: Seg[], me?: boolean) {
  return body.map((s, i) => {
    if (s.type === "mention")
      return (
        <span
          key={i}
          className={`rounded px-1 font-medium ${
            me ? "bg-white/25 text-white" : "bg-emerald-500/20 text-emerald-300"
          }`}
        >
          {s.value}
        </span>
      )
    if (s.type === "link")
      return (
        <span key={i} className="text-sky-300 underline underline-offset-2">
          {s.value}
        </span>
      )
    return <span key={i}>{s.value}</span>
  })
}

export function PhoneChat() {
  return (
    <div className="flex h-full w-full flex-col bg-[#0b0f10] text-white">
      {/* channel header */}
      <div className="flex items-center gap-2 border-b border-white/10 px-4 pb-3 pt-10">
        <Hash className="h-4 w-4 text-emerald-400" />
        <span className="text-sm font-semibold">Genel</span>
        <span className="ml-1 text-[10px] text-white/40">· 5 çevrimiçi</span>
        <span className="ml-auto h-2.5 w-2.5 rounded-full bg-emerald-500" />
      </div>

      {/* messages */}
      <div className="flex flex-1 flex-col gap-2.5 overflow-hidden px-3 py-3">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex items-start gap-2 ${m.me ? "flex-row-reverse text-right" : ""}`}
          >
            <div
              className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
              style={{ backgroundColor: m.color }}
            >
              {m.name.charAt(0)}
            </div>
            <div className={`min-w-0 ${m.me ? "items-end" : ""}`}>
              <div className={`flex items-baseline gap-1.5 ${m.me ? "flex-row-reverse" : ""}`}>
                <span className="text-xs font-semibold" style={{ color: m.color }}>
                  {m.name}
                </span>
                <span className="text-[9px] text-white/40">{m.time}</span>
              </div>
              <div
                className={`mt-0.5 inline-block rounded-2xl px-2.5 py-1.5 text-[11px] leading-snug ${
                  m.me ? "bg-emerald-600 text-white" : "bg-white/10 text-white/90"
                }`}
              >
                {renderBody(m.body, m.me)}
              </div>

              {m.link && (
                <div className="mt-1 flex w-44 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-left">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-sky-500/15 text-sky-300">
                    <Link2 className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[10px] font-medium">{m.link.title}</p>
                    <p className="truncate text-[9px] text-sky-300/80">{m.link.url}</p>
                  </div>
                </div>
              )}

              {m.doc && (
                <div className="mt-1 flex w-44 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-left">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500/15 text-[10px] font-bold text-emerald-400">
                    PDF
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[10px] font-medium">{m.doc.name}</p>
                    <p className="text-[9px] text-white/40">{m.doc.size}</p>
                  </div>
                </div>
              )}

              {m.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={m.image}
                  alt="paylaşılan"
                  className="mt-1 h-24 w-40 rounded-lg border border-white/10 object-cover"
                />
              )}
            </div>
          </div>
        ))}
      </div>

      {/* composer */}
      <div className="px-3 pb-7 pt-1">
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2">
          <Plus className="h-4 w-4 text-white/40" />
          <span className="flex-1 text-[11px] text-white/40">Mesaj yaz…</span>
          <Smile className="h-4 w-4 text-white/40" />
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500">
            <Send className="h-3 w-3 text-white" />
          </div>
        </div>
      </div>
    </div>
  )
}
