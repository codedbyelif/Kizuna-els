"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { BorderBeam } from "@/components/ui/border-beam";
import IconHolder from "@/components/ui/icon-holder";
import { useTranslation } from "@/hooks/useTranslation";
import { ShieldCheck, KeyRound, Gavel, Check } from "lucide-react";

type Showcase = {
  icon: JSX.Element;
  badge: string;
  title: string;
  description: string;
  bullets: string[];
  image: string;
  beamFrom: string;
  beamTo: string;
};

const showcases: Showcase[] = [
  {
    icon: <ShieldCheck />,
    badge: "Roles & Permissions",
    title: "Granular role management",
    description:
      "Create unlimited roles, paint them any color and dial in exactly what each member can do — from managing channels to banning users.",
    bullets: [
      "Per-role permission matrix",
      "Color-coded members",
      "Power-level hierarchy",
    ],
    image: "/dash-roles.png",
    beamFrom: "#e01b24",
    beamTo: "#4ade80",
  },
  {
    icon: <KeyRound />,
    badge: "Authentication",
    title: "Log in your way",
    description:
      "Password, OAuth (Google, GitHub, Apple) or fully anonymous — flip a switch and your server decides how people get in.",
    bullets: [
      "Password & anonymous sign-in",
      "Google · GitHub · Apple OAuth",
      "Open or invite-only registration",
    ],
    image: "/dash-technical.png",
    beamFrom: "#3b82f6",
    beamTo: "#4ade80",
  },
  {
    icon: <Gavel />,
    badge: "AutoMod",
    title: "Moderation on autopilot",
    description:
      "Define word filters, regex rules and spam prevention, then pick the action — delete, warn, timeout, kick or ban — automatically.",
    bullets: [
      "Custom word & regex filters",
      "Spam prevention",
      "Delete · Warn · Timeout · Kick · Ban",
    ],
    image: "/dash-automod.png",
    beamFrom: "#a855f7",
    beamTo: "#4ade80",
  },
];

function ShowcaseRow({ item, index }: { item: Showcase; index: number }) {
  const flipped = index % 2 === 1;

  return (
    <motion.div
      initial={{ opacity: 0, y: 60 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className={`flex flex-col gap-8 lg:gap-14 lg:items-center ${
        flipped ? "lg:flex-row-reverse" : "lg:flex-row"
      }`}
    >
      {/* Copy */}
      <div className="flex-1 lg:max-w-md">
        <span className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium uppercase tracking-widest text-primary">
          {item.badge}
        </span>
        <h3 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
          {item.title}
        </h3>
        <p className="mt-3 text-base leading-relaxed text-foreground/70">
          {item.description}
        </p>
        <ul className="mt-6 space-y-3">
          {item.bullets.map((b) => (
            <li key={b} className="flex items-center gap-3 text-sm">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                <Check className="h-3 w-3" />
              </span>
              <span className="text-foreground/85">{b}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Screenshot */}
      <motion.div
        whileHover={{ scale: 1.02, rotateX: 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 20 }}
        className="group relative flex-1 overflow-hidden rounded-xl border bg-muted/30 shadow-2xl shadow-black/10"
      >
        <BorderBeam
          size={260}
          duration={14}
          delay={index * 3}
          colorFrom={item.beamFrom}
          colorTo={item.beamTo}
        />
        <Image
          src={item.image}
          alt={item.title}
          width={1700}
          height={900}
          className="h-auto w-full select-none object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {/* subtle gradient sheen */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-background/10 via-transparent to-transparent" />
      </motion.div>
    </motion.div>
  );
}

export default function DashboardShowcase(): JSX.Element {
  const translation = useTranslation();

  return (
    <section
      id="dashboard"
      className="mx-auto w-full max-w-6xl px-5 pt-[120px]"
    >
      <div className="flex flex-col items-center text-center">
        <IconHolder icon={<ShieldCheck />} />
        <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          {translation("One dashboard to run it all")}
        </h2>
        <p className="mt-4 max-w-2xl text-lg text-foreground/70">
          {translation(
            "Roles, authentication, auto-moderation and more — manage your entire community from a single, self-hosted control panel.",
          )}
        </p>
      </div>

      <div className="mt-20 flex flex-col gap-28">
        {showcases.map((item, i) => (
          <ShowcaseRow key={item.badge} item={item} index={i} />
        ))}
      </div>
    </section>
  );
}
