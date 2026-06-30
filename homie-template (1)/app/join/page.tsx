"use client"

import { useState } from "react"
import { Server, ArrowLeft, ArrowRight, Plug, Globe } from "lucide-react"
import Aurora from "@/components/Aurora"

const APP_URL = "http://localhost:8010/channels"

export default function JoinPage() {
  const [address, setAddress] = useState("localhost")
  const [port, setPort] = useState("8001")

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault()
    const a = address.trim()
    const p = port.trim()
    if (!a || !p) return
    // Hand the address off to the app, which adds it to its server list.
    window.location.href = `${APP_URL}?join=${encodeURIComponent(a)}:${encodeURIComponent(p)}`
  }

  return (
    <main className="relative min-h-screen overflow-hidden">
      {/* Aurora WebGL background */}
      <div className="pointer-events-none absolute inset-0 z-0">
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

      <section className="relative z-10 px-6 pt-16 pb-24">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
            <Plug className="h-8 w-8" />
          </div>
          <h1 className="font-serif text-4xl font-normal leading-tight text-balance text-foreground sm:text-5xl">
            Join a server
          </h1>
          <p className="mx-auto mt-4 max-w-sm text-base leading-relaxed text-muted-foreground">
            Enter the address and port of the Kizuna server you want to connect to.
          </p>

          {/* Connect form */}
          <form
            onSubmit={handleConnect}
            className="mt-10 rounded-2xl border border-border bg-card/40 p-6 text-left"
          >
            <label className="mb-2 block text-sm font-medium text-foreground">
              Server address
            </label>
            <div className="relative mb-4">
              <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="localhost"
                className="w-full rounded-lg border border-border bg-black px-9 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/50"
              />
            </div>

            <label className="mb-2 block text-sm font-medium text-foreground">
              Port
            </label>
            <div className="relative mb-6">
              <Server className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={port}
                onChange={(e) => setPort(e.target.value)}
                placeholder="8001"
                className="w-full rounded-lg border border-border bg-black px-9 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/50"
              />
            </div>

            <button
              type="submit"
              className="group flex w-full items-center justify-center gap-1.5 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90"
            >
              Connect
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </form>

          <p className="mt-6 text-sm text-muted-foreground">
            Don&apos;t have a server?{" "}
            <a href="/host" className="font-medium text-primary hover:underline">
              Host your own
            </a>
          </p>
        </div>
      </section>
    </main>
  )
}
