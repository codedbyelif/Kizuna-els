"use client"

import {
  Terminal,
  GitBranch,
  Package,
  Rocket,
  ShieldCheck,
  ServerCog,
  Settings2,
  ArrowRight,
  ArrowLeft,
  Check,
} from "lucide-react"
import Aurora from "@/components/Aurora"

const steps = [
  {
    icon: GitBranch,
    title: "Clone the repository",
    desc: "Grab the source code from GitHub.",
    cmd: "git clone https://github.com/meduware/kizuna.git kizuna",
  },
  {
    icon: Terminal,
    title: "Enter the project",
    desc: "Move into the project directory.",
    cmd: "cd kizuna",
  },
  {
    icon: Package,
    title: "Install dependencies",
    desc: "Install everything with a single command.",
    cmd: "npm install",
  },
  {
    icon: Rocket,
    title: "Start your server",
    desc: "Spin up the dev server — your Kizuna is live.",
    cmd: "npm run dev",
  },
]

const perks = [
  {
    icon: ShieldCheck,
    title: "Your data, your rules",
    desc: "Everything runs on your own infrastructure. No third party, no tracking, no ads.",
  },
  {
    icon: ServerCog,
    title: "Full control",
    desc: "Tune roles, channels, auth methods and auto-moderation from one config file.",
  },
  {
    icon: Settings2,
    title: "Open source",
    desc: "MIT-licensed and community-driven. Fork it, extend it, make it yours.",
  },
]

export default function HostPage() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      {/* Aurora WebGL background */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-80">
        <Aurora
          colorStops={["#2a8a3e", "#1a7d1a", "#0f5c2e"]}
          blend={0.5}
          amplitude={1.0}
          speed={1}
        />
      </div>

      {/* Back to landing */}
      <div className="relative z-10 mx-auto max-w-5xl px-6 pt-8">
        <a
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </a>
      </div>

      {/* Hero */}
      <section className="relative z-10 px-6 pt-16 pb-20">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
            <ServerCog className="h-8 w-8" />
          </div>
          <h1 className="font-serif text-4xl font-normal leading-tight text-balance text-foreground sm:text-6xl">
            Host your own Kizuna server
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
            Self-host a private, secure chat platform in minutes. Four commands
            and you&apos;re running your own community — fully under your control.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="https://github.com/meduware"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-1.5 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90"
            >
              View on GitHub
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </a>
            <a
              href="http://localhost:8110/channels"
              className="rounded-full border border-border px-6 py-2.5 text-sm font-medium text-foreground/80 transition-colors hover:border-foreground/30 hover:text-foreground"
            >
              Join a server instead
            </a>
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="relative z-10 px-6 py-12">
        <div className="mx-auto max-w-3xl">
          <div className="mb-10 text-center">
            <span className="text-xs font-medium uppercase tracking-widest text-primary">
              Setup guide
            </span>
            <h2 className="mt-3 font-serif text-3xl font-normal text-foreground sm:text-4xl">
              Up and running in 4 steps
            </h2>
          </div>

          <ol className="space-y-4">
            {steps.map((s, i) => {
              const Icon = s.icon
              return (
                <li
                  key={s.title}
                  className="flex flex-col gap-4 rounded-2xl border border-border bg-card/40 p-6 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-4 sm:w-64 sm:shrink-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-primary">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <h3 className="font-semibold text-foreground">{s.title}</h3>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">{s.desc}</p>
                    </div>
                  </div>
                  <div className="flex-1 overflow-x-auto rounded-lg border border-border/60 bg-black px-4 py-3 font-mono text-sm">
                    <span className="select-none text-primary">$ </span>
                    <span className="text-foreground/90">{s.cmd}</span>
                  </div>
                </li>
              )
            })}
          </ol>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            That&apos;s it — open{" "}
            <span className="font-mono text-primary">localhost:3000</span> and your
            server is live. 🎉
          </p>
        </div>
      </section>

      {/* Why self-host */}
      <section className="relative z-10 px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <div className="mb-12 text-center">
            <h2 className="font-serif text-3xl font-normal text-foreground sm:text-4xl">
              Why self-host?
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {perks.map((p) => {
              const Icon = p.icon
              return (
                <div
                  key={p.title}
                  className="rounded-2xl border border-border bg-card/40 p-6"
                >
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-foreground">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {p.desc}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 px-6 pb-28">
        <div className="mx-auto max-w-3xl rounded-3xl border border-border bg-card/40 p-10 text-center">
          <h2 className="font-serif text-3xl font-normal text-foreground sm:text-4xl">
            Ready to launch?
          </h2>
          <ul className="mx-auto mt-6 flex max-w-md flex-col gap-2.5 text-left">
            {[
              "No license fees, ever",
              "Runs on your own machine or VPS",
              "Production-ready in minutes",
            ].map((t) => (
              <li key={t} className="flex items-center gap-3 text-sm">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <Check className="h-3 w-3" />
                </span>
                <span className="text-foreground/85">{t}</span>
              </li>
            ))}
          </ul>
          <a
            href="https://github.com/meduware"
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-8 inline-flex items-center gap-1.5 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90"
          >
            Get the code
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </a>
        </div>
      </section>
    </main>
  )
}
