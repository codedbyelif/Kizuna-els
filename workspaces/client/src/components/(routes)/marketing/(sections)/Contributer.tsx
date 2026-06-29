"use client";

import { BorderBeam } from "@/components/ui/border-beam";
import { Users, Linkedin, Github, Mail, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useTranslation } from "@/hooks/useTranslation";

const socials = [
  {
    label: "LinkedIn",
    icon: Linkedin,
    href: "https://www.linkedin.com/company/meduware",
  },
  { label: "GitHub", icon: Github, href: "https://github.com/meduware" },
  { label: "Email", icon: Mail, href: "mailto:contact@enesceylan.dev" },
];

export default function Contributor(): JSX.Element {
  const translation = useTranslation();

  return (
    <section
      id="contribute"
      className="my-24 flex w-full justify-center px-5"
    >
      <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-border/60 bg-card/40 px-6 py-14 text-center backdrop-blur-sm sm:px-12">
        <BorderBeam size={300} duration={12} colorFrom="#4ade80" colorTo="#22d3ee" />

        {/* glow behind the icon */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/20 blur-3xl"
        />

        <div className="relative flex flex-col items-center gap-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary shadow-lg shadow-primary/10">
            <Users className="h-7 w-7" />
          </div>

          <div className="space-y-3">
            <h3 className="text-4xl font-semibold tracking-tight sm:text-5xl">
              {translation("Join the community")}
            </h3>
            <p className="mx-auto max-w-md text-base leading-relaxed text-muted-foreground">
              {translation(
                "Spin up your own server, invite your people, and help shape what Kizuna becomes next.",
              )}
            </p>
          </div>

          <Link
            href="/channels"
            className="group inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 hover:shadow-primary/30"
          >
            {translation("Get Started")}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>

          {/* divider */}
          <div className="mt-2 flex w-full items-center gap-4 text-xs uppercase tracking-widest text-muted-foreground">
            <span className="h-px flex-1 bg-border/60" />
            {translation("Find us on")}
            <span className="h-px flex-1 bg-border/60" />
          </div>

          <div className="flex items-center gap-4">
            {socials.map(({ label, icon: Icon, href }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                title={label}
                className="flex h-14 w-14 items-center justify-center rounded-xl border border-border/60 bg-background/40 text-foreground/70 transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:bg-primary/10 hover:text-primary hover:shadow-lg hover:shadow-primary/10"
              >
                <Icon className="h-6 w-6" />
              </a>
            ))}
          </div>

          <a
            href="mailto:contact@enesceylan.dev"
            className="text-sm text-muted-foreground transition-colors hover:text-primary"
          >
            contact@enesceylan.dev
          </a>
        </div>
      </div>
    </section>
  );
}
