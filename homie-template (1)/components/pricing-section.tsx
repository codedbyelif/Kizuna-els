"use client"

import { Terminal } from "lucide-react"

/**
 * "Build the way you want" — replaces the old Featured Properties carousel
 * with a self-hosting config code block, matching Kizuna's identity.
 */

type Line = { segs: { t: string; c?: string }[] } | { comment: string } | "blank"

const codeLines: Line[] = [
  { comment: "// One config file. Your server, your rules." },
  "blank",
  { segs: [{ t: "const ", c: "kw" }, { t: "config" }, { t: " = {" }] },
  { segs: [{ t: "  projectName: " }, { t: '"Kizuna"', c: "str" }, { t: "," }] },
  { segs: [{ t: "  selfHosted: " }, { t: "true", c: "kw" }, { t: "," }] },
  { segs: [{ t: "  auth: { password: " }, { t: "true", c: "kw" }, { t: ", oauth: [" }, { t: '"google"', c: "str" }, { t: ", " }, { t: '"github"', c: "str" }, { t: "] }," }] },
  { segs: [{ t: "  encryption: " }, { t: "process.env.", c: "env" }, { t: "ENCRYPTION_SECRET", c: "env" }, { t: "," }] },
  { segs: [{ t: "  fileSharing: { maxFileSize: " }, { t: "70", c: "num" }, { t: ", types: [" }, { t: '"image"', c: "str" }, { t: ", " }, { t: '"pdf"', c: "str" }, { t: "] }," }] },
  { segs: [{ t: "  autoMod: { profanity: " }, { t: "true", c: "kw" }, { t: ", spam: " }, { t: "true", c: "kw" }, { t: " }," }] },
  { segs: [{ t: "}" }] },
  "blank",
  { segs: [{ t: "export default", c: "kw" }, { t: " createServer(config)" }] },
]

const cls: Record<string, string> = {
  kw: "text-primary font-semibold",
  str: "text-amber-400",
  env: "text-sky-400",
  num: "text-fuchsia-400",
}

export function PricingSection() {
  return (
    <section id="pricing" className="py-32 px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-14 flex flex-col items-center text-center">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
            <Terminal className="h-7 w-7" />
          </div>
          <h2 className="font-serif text-5xl font-normal md:text-6xl text-balance">
            Build the way you want
          </h2>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Take control of your chat platform and tailor it to your needs with
            one simple configuration file.
          </p>
        </div>

        {/* terminal */}
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-2xl border border-border bg-card/60 shadow-2xl shadow-black/30 backdrop-blur-sm">
          <div className="flex items-center gap-2 border-b border-border/60 px-5 py-4">
            <span className="h-3.5 w-3.5 rounded-full bg-red-500/90" />
            <span className="h-3.5 w-3.5 rounded-full bg-yellow-500/90" />
            <span className="h-3.5 w-3.5 rounded-full bg-green-500/90" />
            <span className="ml-3 text-sm text-muted-foreground">
              user@computer:~$ cat kizuna.config.js
            </span>
          </div>
          <pre className="overflow-x-auto px-7 py-7 text-base leading-loose md:text-lg">
            <code>
              {codeLines.map((line, i) => {
                if (line === "blank") return <div key={i}>{" "}</div>
                if ("comment" in line)
                  return (
                    <div key={i} className="italic text-emerald-500/60">
                      {line.comment}
                    </div>
                  )
                return (
                  <div key={i} className="text-card-foreground/90">
                    {line.segs.map((s, j) => (
                      <span key={j} className={s.c ? cls[s.c] : undefined}>
                        {s.t}
                      </span>
                    ))}
                  </div>
                )
              })}
            </code>
          </pre>
        </div>
      </div>
    </section>
  )
}
