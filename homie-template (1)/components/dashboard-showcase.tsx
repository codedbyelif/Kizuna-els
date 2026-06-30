"use client"

import { motion } from "framer-motion"
import { ShieldCheck, KeyRound, Gavel, Check } from "lucide-react"

type Shot = {
  icon: typeof ShieldCheck
  badge: string
  title: string
  description: string
  bullets: string[]
  image: string
}

const shots: Shot[] = [
  {
    icon: ShieldCheck,
    badge: "Roles & Permissions",
    title: "Granular role management",
    description:
      "Create unlimited roles, color them, and dial in exactly what each member can do — from managing channels to banning users.",
    bullets: ["Per-role permission matrix", "Color-coded members", "Power-level hierarchy"],
    image: "/images/dash-roles.png",
  },
  {
    icon: KeyRound,
    badge: "Authentication",
    title: "Log in your way",
    description:
      "Password, OAuth (Google, GitHub, Apple) or fully anonymous — flip a switch and your server decides how people get in.",
    bullets: ["Password & anonymous sign-in", "Google · GitHub · Apple OAuth", "Open or invite-only registration"],
    image: "/images/dash-technical.png",
  },
  {
    icon: Gavel,
    badge: "AutoMod",
    title: "Moderation on autopilot",
    description:
      "Define word filters, regex rules and spam prevention, then pick the action — delete, warn, timeout, kick or ban — automatically.",
    bullets: ["Custom word & regex filters", "Spam prevention", "Delete · Warn · Timeout · Kick · Ban"],
    image: "/images/dash-automod.png",
  },
]

export function DashboardShowcase() {
  return (
    <section id="dashboard" className="px-6 py-32">
      <div className="mx-auto max-w-6xl">
        <div className="mb-20 flex flex-col items-center text-center">
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="font-serif text-4xl font-normal text-balance md:text-5xl">
            One dashboard to run it all
          </h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">
            Roles, authentication, auto-moderation and more — manage your entire
            community from a single, self-hosted control panel.
          </p>
        </div>

        <div className="flex flex-col gap-28">
          {shots.map((s, i) => {
            const flipped = i % 2 === 1
            const Icon = s.icon
            return (
              <motion.div
                key={s.badge}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className={`flex flex-col gap-8 lg:items-center lg:gap-14 ${
                  flipped ? "lg:flex-row-reverse" : "lg:flex-row"
                }`}
              >
                {/* copy */}
                <div className="flex-1 lg:max-w-md">
                  <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium uppercase tracking-widest text-primary">
                    <Icon className="h-3.5 w-3.5" />
                    {s.badge}
                  </span>
                  <h3 className="mt-4 font-serif text-3xl font-normal tracking-tight sm:text-4xl">
                    {s.title}
                  </h3>
                  <p className="mt-3 leading-relaxed text-muted-foreground">{s.description}</p>
                  <ul className="mt-6 space-y-3">
                    {s.bullets.map((b) => (
                      <li key={b} className="flex items-center gap-3 text-sm">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                          <Check className="h-3 w-3" />
                        </span>
                        <span className="text-foreground/85">{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* screenshot */}
                <div className="group relative flex-1 overflow-hidden rounded-2xl border border-border bg-card/40 shadow-2xl shadow-black/30 transition-transform duration-500 hover:scale-[1.02]">
                  <div className="pointer-events-none absolute -inset-px rounded-2xl ring-1 ring-inset ring-primary/10" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={s.image}
                    alt={s.title}
                    className="h-auto w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
